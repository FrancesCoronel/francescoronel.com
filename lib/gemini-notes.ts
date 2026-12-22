// Gemini notes for the mentee portal. Google Meet saves "Notes by Gemini" as a
// Google Doc in Frances's Drive, named after the calendar event, which is the
// Cal.com booking title: "<booking title> - 2026/12/04 16:00 PST - Notes by Gemini".
// The portal finds the doc for each past call and shows its Summary and Next
// steps sections to that call's attendee. The transcript and details are left out.
// The doc itself is linked only when Frances already shared it with that
// attendee (or with anyone who has the link), so nobody lands on "Request access".
//
// Access is an OAuth refresh token for Frances's Google account limited to the
// drive.meet.readonly scope, which can read only files Google Meet created, not
// the rest of her Drive. Env: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
// GOOGLE_MEET_REFRESH_TOKEN. Without them the portal shows no notes.

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_FILES = "https://www.googleapis.com/drive/v3/files";

export interface GeminiNotes {
  summary: string[];
  nextSteps: string[];
  /** The Google Doc, set only when the viewer can already open it */
  url?: string;
}

interface DrivePermission {
  type?: string;
  emailAddress?: string;
}

/** Whether a doc's sharing lets this email open it without asking for access */
export function sharedWith(permissions: DrivePermission[] | undefined, email: string): boolean {
  const viewer = email.trim().toLowerCase();
  if (!viewer) return false;
  return (permissions ?? []).some(
    (p) => p.type === "anyone" || (p.type === "user" && p.emailAddress?.toLowerCase() === viewer)
  );
}

interface NotesConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

export function notesConfig(env: Record<string, string | undefined> = process.env): NotesConfig | null {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_MEET_REFRESH_TOKEN } = env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_MEET_REFRESH_TOKEN) return null;
  return { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, refreshToken: GOOGLE_MEET_REFRESH_TOKEN };
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function accessToken(config: NotesConfig): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token request answered ${res.status}`);
  const data = await res.json();
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cachedToken.value;
}

/** Drive query strings quote with single quotes and escape them with a backslash */
function quote(value: string): string {
  return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

/**
 * The Drive search for a call's notes doc: Frances's own Gemini docs created
 * around the call. The title is matched afterwards, since Drive's `contains`
 * matches word prefixes and booking titles hold characters like "<>".
 */
export function notesQuery(start: string, end: string): string {
  const after = new Date(Date.parse(start) - 60 * 60_000).toISOString();
  const before = new Date(Date.parse(end) + 12 * 60 * 60_000).toISOString();
  return [
    `name contains 'Notes by Gemini'`,
    `mimeType = 'application/vnd.google-apps.document'`,
    `'me' in owners`,
    `trashed = false`,
    `createdTime >= ${quote(after)}`,
    `createdTime <= ${quote(before)}`,
  ].join(" and ");
}

/** Markdown inline syntax to plain text: links keep their label, emphasis and escapes go */
function plain(line: string): string {
  return line
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\\([\\`*_{}[\]()<>#+\-.!|])/g, "$1")
    .replace(/\*+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The lines under a `### **Heading**` in the full notes, up to the next heading */
function section(markdown: string, heading: string): string[] {
  const lines = markdown.split("\n");
  const startAt = lines.findIndex((l) => /^#{2,3}\s/.test(l) && plain(l.replace(/^#+/, "")).toLowerCase() === heading);
  if (startAt < 0) return [];
  const out: string[] = [];
  for (const line of lines.slice(startAt + 1)) {
    if (/^#{1,3}\s/.test(line)) break;
    const text = plain(line.replace(/^\s*[-*]\s+/, ""));
    if (text) out.push(text);
  }
  return out;
}

/**
 * Summary and Next steps from a Gemini notes doc exported as Markdown. Gemini
 * puts a short "Quick notes" tab first, so this reads from the "Full notes"
 * part when there is one, and never from the transcript.
 */
export function parseGeminiNotes(markdown: string): GeminiNotes | null {
  const transcriptAt = markdown.search(/^#\s.*Transcript/m);
  let notes = transcriptAt >= 0 ? markdown.slice(0, transcriptAt) : markdown;
  const fullAt = notes.search(/^#\s.*Full notes/m);
  if (fullAt >= 0) notes = notes.slice(fullAt);

  const summary = section(notes, "summary").filter((l) => !/^you should review gemini/i.test(l));
  const nextSteps = section(notes, "next steps");
  if (!summary.length && !nextSteps.length) return null;
  return { summary, nextSteps };
}

/**
 * The Gemini notes for one call, or null when there are none or notes aren't
 * set up. With `viewer`, the result links the doc when it is shared with them.
 */
export async function fetchGeminiNotes(
  session: { calTitle: string; start: string; end: string },
  config = notesConfig(),
  viewer = ""
): Promise<GeminiNotes | null> {
  if (!config || !session.calTitle) return null;
  try {
    const token = await accessToken(config);
    const headers = { Authorization: `Bearer ${token}` };

    const search = new URL(DRIVE_FILES);
    search.searchParams.set("q", notesQuery(session.start, session.end));
    search.searchParams.set("fields", "files(id,name,permissions(type,emailAddress))");
    search.searchParams.set("orderBy", "createdTime");
    search.searchParams.set("pageSize", "20");
    const found = await fetch(search, { headers, cache: "no-store" });
    if (!found.ok) return null;
    const files: Array<{ id: string; name: string; permissions?: DrivePermission[] }> = (await found.json())?.files ?? [];
    const doc = files.find((f) => f.name.startsWith(`${session.calTitle} - `));
    if (!doc) return null;

    const exported = await fetch(
      `${DRIVE_FILES}/${encodeURIComponent(doc.id)}/export?mimeType=${encodeURIComponent("text/markdown")}`,
      { headers, cache: "no-store" }
    );
    if (!exported.ok) return null;
    const notes = parseGeminiNotes(await exported.text());
    if (notes && sharedWith(doc.permissions, viewer)) {
      notes.url = `https://docs.google.com/document/d/${encodeURIComponent(doc.id)}/edit`;
    }
    return notes;
  } catch {
    return null;
  }
}

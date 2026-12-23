// Gemini notes for the mentee portal. Google Meet saves "Notes by Gemini" as a
// Google Doc in Frances's Drive, named after the calendar event, which is the
// Cal.com booking title: "<booking title> - 2026/12/04 16:00 PST - Notes by Gemini".
// The portal finds the doc for each past call and shows its Summary and Next
// steps sections to that call's attendee. The transcript and details are left out.
// The doc itself is linked only when Frances already shared it with that
// attendee (or with anyone who has the link), so nobody lands on "Request access".
//
// Access is a Google Cloud service account that can open only what Frances
// shares with it, never the rest of her Drive. An Apps Script on her account
// ("Share mentoring notes with portal") shares each "Mentoring Call ... Notes by
// Gemini" doc with it, read-only, every hour; Meet saves each call's notes in a
// folder of its own, so there is no single folder to share. (Her account's Advanced Protection blocks
// unverified OAuth apps from Drive, so a refresh token isn't an option.)
// Env: GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_KEY (the key's PEM
// private_key; "\n" escapes are fine) and GOOGLE_NOTES_OWNER (Frances's Google
// email: only docs she owns count). Without them the portal shows no notes.

import { createSign } from "node:crypto";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";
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
  clientEmail: string;
  privateKey: string;
  owner: string;
}

export function notesConfig(env: Record<string, string | undefined> = process.env): NotesConfig | null {
  const { GOOGLE_SERVICE_ACCOUNT_KEY, GOOGLE_NOTES_OWNER } = env;
  if (!GOOGLE_SERVICE_ACCOUNT_KEY || !GOOGLE_NOTES_OWNER) return null;
  let email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "";
  let key = GOOGLE_SERVICE_ACCOUNT_KEY;
  // The whole key file pasted as is: take the key and email out of it
  if (key.trim().startsWith("{")) {
    try {
      const file = JSON.parse(key);
      key = file.private_key ?? "";
      email ||= file.client_email ?? "";
    } catch {
      return null;
    }
  }
  if (!email.trim() || !key) return null;
  return { clientEmail: email.trim(), privateKey: key.replace(/\\n/g, "\n"), owner: GOOGLE_NOTES_OWNER.trim() };
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

/** A signed JWT the service account trades for an access token (RFC 7523) */
export function serviceAccountAssertion(config: NotesConfig, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({ iss: config.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 })
  );
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(config.privateKey);
  return `${header}.${claims}.${base64url(signature)}`;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function accessToken(config: NotesConfig): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: serviceAccountAssertion(config),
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
 * The Drive search for a call's notes doc: Gemini docs Frances owns, created
 * around the call. The title is matched afterwards, since Drive's `contains`
 * matches word prefixes and booking titles hold characters like "<>".
 */
export function notesQuery(start: string, end: string, owner: string): string {
  const after = new Date(Date.parse(start) - 60 * 60_000).toISOString();
  const before = new Date(Date.parse(end) + 12 * 60 * 60_000).toISOString();
  return [
    `name contains 'Notes by Gemini'`,
    `mimeType = 'application/vnd.google-apps.document'`,
    `${quote(owner)} in owners`,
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
    search.searchParams.set("q", notesQuery(session.start, session.end, config.owner));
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

/**
 * The event invite form: its fields, choices and validation. Shared by the
 * form (components/ui/invite-form.tsx) and POST /api/invite, so both check
 * the same rules.
 */

export const ASK_TYPES = [
  { value: "talk", label: "Talk or keynote" },
  { value: "workshop", label: "Workshop" },
  { value: "panel", label: "Panel or fireside chat" },
  { value: "podcast", label: "Podcast" },
  { value: "judge", label: "Judge" },
  { value: "mentor", label: "Mentor" },
  { value: "other", label: "Other" },
] as const;

export const FORMATS = [
  { value: "in-person", label: "In person" },
  { value: "virtual", label: "Virtual" },
  { value: "hybrid", label: "Hybrid" },
] as const;

export const AUDIENCES = [
  { value: "conference", label: "Industry conference" },
  { value: "company", label: "Engineering team or company" },
  { value: "professional", label: "Professional community" },
  { value: "college", label: "College" },
  { value: "high-school", label: "High school" },
] as const;

export const TRAVEL_OPTIONS = [
  { value: "fee-and-travel", label: "Speaker fee and travel" },
  { value: "travel", label: "Travel only" },
  { value: "fee", label: "Speaker fee only" },
  { value: "none", label: "Neither" },
  { value: "not-sure", label: "Not sure yet" },
] as const;

type Values<T extends readonly { value: string }[]> = T[number]["value"];

export interface Invite {
  name: string;
  email: string;
  organization: string;
  eventName: string;
  askType: Values<typeof ASK_TYPES>;
  dates: string;
  format: Values<typeof FORMATS>;
  city: string;
  audience: Values<typeof AUDIENCES> | "";
  audienceSize: string;
  travel: Values<typeof TRAVEL_OPTIONS> | "";
  eventUrl: string;
  notes: string;
}

export type InviteField = keyof Invite;

export const MAX_LENGTHS: Record<InviteField, number> = {
  name: 100,
  email: 254,
  organization: 150,
  eventName: 150,
  askType: 20,
  dates: 100,
  format: 20,
  city: 100,
  audience: 20,
  audienceSize: 50,
  travel: 20,
  eventUrl: 500,
  notes: 3000,
};

export const LABELS: Record<InviteField, string> = {
  name: "Your name",
  email: "Email",
  organization: "Organization",
  eventName: "Event name",
  askType: "What would you like me to do?",
  dates: "Event date(s)",
  format: "Format",
  city: "City",
  audience: "Audience",
  audienceSize: "Expected audience size",
  travel: "Speaker fee and travel",
  eventUrl: "Event link",
  notes: "Anything else?",
};

export function labelFor<T extends readonly { value: string; label: string }[]>(options: T, value: string) {
  return options.find((o) => o.value === value)?.label ?? value;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function oneOf<T extends readonly { value: string }[]>(options: T, value: string): value is Values<T> {
  return options.some((o) => o.value === value);
}

export type InviteErrors = Partial<Record<InviteField, string>>;

/** Checks a submitted invite. Returns the cleaned invite, or an error message per field */
export function validateInvite(input: unknown): { ok: true; invite: Invite } | { ok: false; errors: InviteErrors } {
  const body = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: InviteErrors = {};
  const raw = Object.fromEntries(
    (Object.keys(MAX_LENGTHS) as InviteField[]).map((key) => [key, str(body[key])]),
  ) as Record<InviteField, string>;

  if (!raw.name) errors.name = "Please add your name.";
  if (!raw.email) errors.email = "Please add your email so I can reply.";
  else if (!EMAIL_RE.test(raw.email)) errors.email = "That email doesn't look right. Please check it.";
  if (!raw.organization) errors.organization = "Please add your organization.";
  if (!raw.eventName) errors.eventName = "Please add the event name.";
  if (!oneOf(ASK_TYPES, raw.askType)) errors.askType = "Please pick what you'd like me to do.";
  if (!raw.dates) errors.dates = "Please add the date or dates, even if they're rough.";
  if (!oneOf(FORMATS, raw.format)) errors.format = "Please pick a format.";
  if (raw.audience && !oneOf(AUDIENCES, raw.audience)) errors.audience = "Please pick an audience.";
  if (raw.travel && !oneOf(TRAVEL_OPTIONS, raw.travel)) errors.travel = "Please pick an option.";
  if (raw.eventUrl) {
    try {
      const url = new URL(raw.eventUrl.includes("://") ? raw.eventUrl : `https://${raw.eventUrl}`);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad protocol");
      raw.eventUrl = url.toString();
    } catch {
      errors.eventUrl = "That link doesn't look right. Please check it.";
    }
  }
  for (const [key, max] of Object.entries(MAX_LENGTHS) as [InviteField, number][]) {
    if (!errors[key] && raw[key].length > max) errors[key] = `Please keep this under ${max} characters.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, invite: raw as Invite };
}

/** First word of a name, capped, for the friendly greeting */
export function firstName(name: string) {
  return name.trim().replace(/\s[\s\S]*$/, "").slice(0, 40);
}

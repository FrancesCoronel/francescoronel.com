// The calls a mentee booked with Frances on cal.com, for the mentee portal
// (/mentoring/portal). Reads Cal.com's v2 bookings API with CAL_COM_API_KEY,
// filtered to the signed-in email. Cal.com's own filter is checked again here,
// so a filter the API ignored can never show someone else's booking.

const CAL_API = "https://api.cal.com/v2/bookings";
const CAL_API_VERSION = "2024-08-13";
const FALLBACK_TIME_ZONE = "America/Los_Angeles";

export type MenteeSessionStatus = "upcoming" | "pending" | "past" | "cancelled";

export interface MenteeSession {
  uid: string;
  /** Short name of the call, e.g. "30-Minute Mentoring Call" */
  title: string;
  /** Cal.com's full title, which Google Meet also uses to name the call's Gemini notes */
  calTitle: string;
  start: string;
  end: string;
  durationMinutes: number;
  status: MenteeSessionStatus;
  /** Video link, only for confirmed calls that haven't ended */
  meetingUrl: string | null;
  /** What they wrote when booking */
  reason: string | null;
  /** The mentee's own time zone from their booking, for showing times */
  timeZone: string;
  /** Cal.com event type, which tells prepaid calls from paid-on-booking ones */
  eventTypeId: number | null;
}

interface CalAttendee {
  email?: string;
  timeZone?: string;
}

interface CalBooking {
  uid?: string;
  title?: string;
  start?: string;
  end?: string;
  duration?: number;
  status?: string;
  meetingUrl?: string;
  eventTypeId?: number;
  eventType?: { id?: number };
  attendees?: CalAttendee[];
  hosts?: { username?: string }[];
  bookingFieldsResponses?: Record<string, unknown>;
}

/** "30-Minute Mentoring Call — Frances Coronel <> Ana" reads "30-Minute Mentoring Call" */
function shortTitle(title: string | undefined): string {
  const short = title?.split(/\s+[—–-]\s+|\s+between\s+/i)[0]?.trim();
  return short || "Call with Frances";
}

function validTimeZone(zone: string | undefined): string {
  if (!zone) return FALLBACK_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    return FALLBACK_TIME_ZONE;
  }
}

function statusOf(status: string | undefined, ended: boolean): MenteeSessionStatus | null {
  switch (status) {
    case "accepted":
      return ended ? "past" : "upcoming";
    case "pending":
      // A request Frances never confirmed before it started didn't happen
      return ended ? null : "pending";
    case "cancelled":
    case "rejected":
      return "cancelled";
    default:
      return null;
  }
}

/** Frances's Cal.com username. Her API key also sees calls she booked on other people's pages, which aren't mentoring */
export const CAL_HOST_USERNAME = "francescoronel";

/** Turns Cal.com bookings into the sessions `email` may see, newest first */
export function toMenteeSessions(bookings: CalBooking[], email: string, now = Date.now()): MenteeSession[] {
  const sessions: MenteeSession[] = [];
  for (const booking of bookings) {
    if (!booking.uid || !booking.start || !booking.end) continue;
    if (!booking.hosts?.some((host) => host.username === CAL_HOST_USERNAME)) continue;
    const attendee = booking.attendees?.find((a) => a.email?.trim().toLowerCase() === email);
    if (!attendee) continue;
    const start = Date.parse(booking.start);
    const end = Date.parse(booking.end);
    const status = statusOf(booking.status, end <= now);
    if (!status) continue;
    const reason = booking.bookingFieldsResponses?.reason ?? booking.bookingFieldsResponses?.notes;
    const meetingUrl =
      status === "upcoming" && booking.meetingUrl?.startsWith("https://") ? booking.meetingUrl : null;

    sessions.push({
      uid: booking.uid,
      title: shortTitle(booking.title),
      calTitle: booking.title ?? "",
      start: booking.start,
      end: booking.end,
      durationMinutes: booking.duration ?? Math.round((end - start) / 60_000),
      status,
      meetingUrl,
      timeZone: validTimeZone(attendee.timeZone),
      eventTypeId: booking.eventType?.id ?? booking.eventTypeId ?? null,
      reason: typeof reason === "string" && reason.trim() && reason.trim() !== "**" ? reason.trim() : null,
    });
  }
  return sessions.sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
}

/**
 * Every booking `email` made, newest first. Throws when Cal.com isn't
 * configured or doesn't answer, so the page can say so instead of showing an
 * empty list.
 */
export async function fetchMenteeSessions(
  email: string,
  apiKey = process.env.CAL_COM_API_KEY
): Promise<MenteeSession[]> {
  if (!apiKey) throw new Error("CAL_COM_API_KEY is not set");
  const url = new URL(CAL_API);
  url.searchParams.set("attendeeEmail", email);
  url.searchParams.set("sortStart", "desc");
  url.searchParams.set("take", "100");

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${apiKey}`, "cal-api-version": CAL_API_VERSION },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Cal.com bookings API answered ${res.status}`);
  const data = await res.json();
  return toMenteeSessions(Array.isArray(data?.data) ? data.data : [], email);
}

/** Links to cal.com's own pages for one booking */
export function bookingLinks(uid: string) {
  const base = `https://cal.com/booking/${encodeURIComponent(uid)}`;
  return {
    details: base,
    reschedule: `https://cal.com/reschedule/${encodeURIComponent(uid)}`,
    cancel: `${base}?cancel=true`,
  };
}

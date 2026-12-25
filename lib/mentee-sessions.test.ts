import { afterEach, describe, expect, it, vi } from "vitest";
import { bookingLinks, fetchMenteeSessions, toMenteeSessions } from "./mentee-sessions";

const NOW = Date.parse("2026-12-15T12:00:00Z");
const EMAIL = "ana@example.com";

function booking(overrides: Record<string, unknown> = {}) {
  return {
    uid: "uid-1",
    title: "30-Minute Mentoring Call — Frances Coronel <> Ana Test",
    start: "2026-12-20T18:00:00.000Z",
    end: "2026-12-20T18:30:00.000Z",
    duration: 30,
    status: "accepted",
    meetingUrl: "https://meet.google.com/abc-defg-hij",
    eventTypeId: 22726,
    hosts: [{ username: "francescoronel" }],
    attendees: [{ email: "Ana@Example.com", timeZone: "America/New_York" }],
    bookingFieldsResponses: { reason: "  Resume help  " },
    ...overrides,
  };
}

afterEach(() => vi.useRealTimers());

describe("toMenteeSessions", () => {
  it("maps a confirmed future booking to an upcoming session in the mentee's time zone", () => {
    const [s] = toMenteeSessions([booking()], EMAIL, NOW);
    expect(s).toEqual({
      uid: "uid-1",
      title: "30-Minute Mentoring Call",
      calTitle: "30-Minute Mentoring Call — Frances Coronel <> Ana Test",
      start: "2026-12-20T18:00:00.000Z",
      end: "2026-12-20T18:30:00.000Z",
      durationMinutes: 30,
      status: "upcoming",
      meetingUrl: "https://meet.google.com/abc-defg-hij",
      reason: "Resume help",
      timeZone: "America/New_York",
      eventTypeId: 22726,
    });
  });

  it("never returns a booking the email isn't an attendee of", () => {
    const other = booking({ attendees: [{ email: "eve@example.com" }] });
    expect(toMenteeSessions([other, booking({ attendees: undefined })], EMAIL, NOW)).toEqual([]);
  });

  it("skips calls Frances booked on someone else's Cal.com page", () => {
    expect(toMenteeSessions([booking({ hosts: [{ username: "someone-else" }] }), booking({ hosts: undefined })], EMAIL, NOW)).toEqual([]);
  });

  it("sorts statuses: past, pending, cancelled, and drops unconfirmed requests that already passed", () => {
    const sessions = toMenteeSessions(
      [
        booking({ uid: "past", start: "2026-11-01T18:00:00Z", end: "2026-11-01T18:30:00Z" }),
        booking({ uid: "pending", status: "pending" }),
        booking({ uid: "stale", status: "pending", start: "2026-11-02T18:00:00Z", end: "2026-11-02T18:30:00Z" }),
        booking({ uid: "cancelled", status: "cancelled", start: "2026-12-21T18:00:00Z" }),
        booking({ uid: "rejected", status: "rejected", start: "2026-10-21T18:00:00Z" }),
        booking({ uid: "weird", status: "something-new" }),
        booking({ uid: undefined }),
      ],
      EMAIL,
      NOW
    );
    expect(sessions.map((s) => [s.uid, s.status])).toEqual([
      ["cancelled", "cancelled"],
      ["pending", "pending"],
      ["past", "past"],
      ["rejected", "cancelled"],
    ]);
    // Only confirmed calls that haven't ended get the video link
    expect(sessions.filter((s) => s.meetingUrl).map((s) => s.uid)).toEqual([]);
  });

  it("falls back for missing titles, time zones, durations and placeholder reasons", () => {
    const [s] = toMenteeSessions(
      [
        booking({
          title: undefined,
          duration: undefined,
          meetingUrl: "integrations:google:meet",
          eventTypeId: undefined,
          attendees: [{ email: EMAIL, timeZone: "Not/AZone" }],
          bookingFieldsResponses: { reason: "**" },
        }),
      ],
      EMAIL,
      NOW
    );
    expect(s).toMatchObject({
      title: "Call with Frances",
      calTitle: "",
      durationMinutes: 30,
      meetingUrl: null,
      reason: null,
      timeZone: "America/Los_Angeles",
      eventTypeId: null,
    });
    const [chat] = toMenteeSessions(
      [booking({ title: "Chat between Frances Coronel and Ana", attendees: [{ email: EMAIL }], bookingFieldsResponses: { notes: "Hi" }, eventType: { id: 1172492 } })],
      EMAIL,
      NOW
    );
    expect(chat).toMatchObject({ title: "Chat", reason: "Hi", timeZone: "America/Los_Angeles", eventTypeId: 1172492 });
  });
});

describe("fetchMenteeSessions", () => {
  it("asks Cal.com for the email's bookings and filters the answer", async () => {
    vi.useFakeTimers({ now: NOW });
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ data: [booking()] }) }) as unknown as Response);
    vi.stubGlobal("fetch", fetchMock);
    const sessions = await fetchMenteeSessions(EMAIL, "cal-key");
    expect(sessions).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.searchParams.get("attendeeEmail")).toBe(EMAIL);
    expect(url.searchParams.get("status")).toBeNull();
    expect(init.headers).toMatchObject({ Authorization: "Bearer cal-key" });
  });

  it("throws without a key or when Cal.com fails, and copes with an odd body", async () => {
    await expect(fetchMenteeSessions(EMAIL, "")).rejects.toThrow("CAL_COM_API_KEY");
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 400 }) as Response));
    await expect(fetchMenteeSessions(EMAIL, "k")).rejects.toThrow("400");
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({}) }) as unknown as Response));
    await expect(fetchMenteeSessions(EMAIL, "k")).resolves.toEqual([]);
  });
});

describe("bookingLinks", () => {
  it("points at cal.com's own booking pages", () => {
    expect(bookingLinks("a/b")).toEqual({
      details: "https://cal.com/booking/a%2Fb",
      reschedule: "https://cal.com/reschedule/a%2Fb",
      cancel: "https://cal.com/booking/a%2Fb?cancel=true",
    });
  });
});

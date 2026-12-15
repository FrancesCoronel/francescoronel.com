import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, revalidate } from "./route";

const MENTORING_IDS = "22726,995648,1195730,995707,995711";

function page(data: unknown[], hasNextPage = false) {
  return { status: "success", data, pagination: { hasNextPage } };
}

function stubPages(...bodies: Array<{ body: unknown; ok?: boolean; status?: number }>) {
  const fetchMock = vi.fn();
  for (const { body, ok = true, status = 200 } of bodies) {
    fetchMock.mockResolvedValueOnce({ ok, status, json: async () => body });
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubBookings(data: unknown[]) {
  return stubPages({ body: page(data) });
}

// Shaped like a real Cal.com API v2 (2024-08-13) booking
function booking(overrides: Record<string, unknown>) {
  return {
    id: 1,
    title: "30-Minute Mentoring Call — Frances Coronel <> Ada Byron Lovelace",
    start: "2024-05-01T10:00:00.000Z",
    end: "2024-05-01T10:30:00.000Z",
    status: "accepted",
    eventTypeId: 22726,
    eventType: { id: 22726, slug: "mentoring" },
    attendees: [{ name: "Ada Byron Lovelace", email: "ada@example.com", absent: false }],
    bookingFieldsResponses: { name: "Ada Byron Lovelace", reason: "Something private about my job search" },
    ...overrides,
  };
}

function requestedUrl(fetchMock: ReturnType<typeof vi.fn>, call = 0) {
  return new URL(fetchMock.mock.calls[call][0] as string);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("GET /api/mentoring-sessions", () => {
  it("revalidates every five minutes", () => {
    expect(revalidate).toBe(300);
  });

  it("returns an error payload when the API key is missing", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "");
    const res = await GET();
    expect(await res.json()).toEqual({ sessions: [], error: "Cal.com API key not configured" });
  });

  it("asks Cal.com for past mentoring bookings with a status it accepts", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    const fetchMock = stubBookings([]);
    const res = await GET();
    expect(await res.json()).toEqual({ sessions: [] });

    const url = requestedUrl(fetchMock);
    expect(url.origin + url.pathname).toBe("https://api.cal.com/v2/bookings");
    // The 2024-08-13 API rejects any other status with a 400 (status=accepted broke the feed)
    expect(["upcoming", "recurring", "past", "cancelled", "unconfirmed"]).toContain(url.searchParams.get("status"));
    expect(url.searchParams.get("status")).toBe("past");
    expect(url.searchParams.get("eventTypeIds")).toBe(MENTORING_IDS);
    expect(Number(url.searchParams.get("take"))).toBeLessThanOrEqual(250);
    expect(url.searchParams.get("skip")).toBe("0");
    expect(fetchMock.mock.calls[0][1]).toEqual({
      headers: { Authorization: "Bearer cal-key", "cal-api-version": "2024-08-13" },
      next: { revalidate: 300 },
    });
  });

  it("follows pages until Cal.com says there are no more", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    const fetchMock = stubPages(
      { body: page([booking({ id: 1 })], true) },
      { body: page([booking({ id: 2, start: "2024-04-01T10:00:00.000Z", end: "2024-04-01T10:30:00.000Z" })]) },
    );
    const { sessions } = await (await GET()).json();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestedUrl(fetchMock, 1).searchParams.get("skip")).toBe("100");
    expect(sessions.map((s: { date: string }) => s.date)).toEqual(["2024-05-01", "2024-04-01"]);
  });

  it("handles a page with no data or pagination, and bookings with no event type", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    stubPages({ body: {} });
    expect(await (await GET()).json()).toEqual({ sessions: [] });

    stubBookings([booking({ eventTypeId: undefined, eventType: undefined })]);
    expect(await (await GET()).json()).toEqual({ sessions: [] });
  });

  it("stops paging after 20 pages", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    const fetchMock = vi.fn().mockImplementation(async () => ({ ok: true, status: 200, json: async () => page([], true) }));
    vi.stubGlobal("fetch", fetchMock);
    await GET();
    expect(fetchMock).toHaveBeenCalledTimes(20);
  });

  it("reports failures from the Cal.com API with its message", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    stubPages({
      body: { status: "error", error: { code: "BadRequestException", message: "Invalid status." } },
      ok: false,
      status: 400,
    });
    const res = await GET();
    expect(await res.json()).toEqual({ sessions: [], error: "Failed to fetch cal.com data" });
    expect(consoleError).toHaveBeenCalledWith("Cal.com fetch error:", new Error("Cal.com API error: 400 Invalid status."));
  });

  it("reports failures without a JSON body", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => { throw new Error("not json"); } }),
    );
    await GET();
    expect(consoleError).toHaveBeenCalledWith("Cal.com fetch error:", new Error("Cal.com API error: 503"));
  });

  it("filters, anonymizes and sorts accepted mentoring bookings", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    vi.stubEnv("NEXT_PUBLIC_CAL_EMAIL", "owner@example.com");
    stubBookings([
      booking({}),
      booking({ id: 2, status: "cancelled" }),
      booking({ id: 3, start: "" }),
      booking({ id: 4, eventTypeId: 12345, eventType: { id: 12345, slug: "chat" } }),
      booking({ id: 5, attendees: [{ name: "No Show", email: "ns@example.com", absent: true }] }),
      booking({
        id: 6,
        start: "2024-01-10T10:00:00.000Z",
        end: "2024-01-10T11:00:00.000Z",
        title: "1-Hour Mentoring Call — Frances Coronel <> Grace Brewster Hopper",
        eventTypeId: undefined,
        eventType: { id: 995707, slug: "mentoring-hour" },
        attendees: [
          { name: "Owner Person", email: "owner@example.com" },
          { name: "Grace Brewster Hopper", email: "grace@example.com" },
        ],
        payment: [
          { amount: 5000, currency: "usd", success: false },
          { amount: 6500, currency: "usd", success: true },
        ],
      }),
      booking({ id: 7, start: "2024-02-01T09:00:00.000Z", end: undefined, title: "Mock Interview", attendees: [] }),
    ]);

    const { sessions } = await (await GET()).json();
    expect(sessions).toEqual([
      {
        date: "2024-05-01",
        name: "Ada L.",
        type: "mentoring",
        eventTypeName: "30-Minute Mentoring Call",
        topic: null,
        source: "cal.com",
        durationMinutes: 30,
      },
      {
        date: "2024-02-01",
        name: "Anonymous",
        type: "interview",
        eventTypeName: "Mock Interview",
        topic: null,
        source: "cal.com",
      },
      {
        date: "2024-01-10",
        name: "Grace H.",
        type: "mentoring",
        eventTypeName: "1-Hour Mentoring Call",
        topic: null,
        source: "cal.com",
        cost: 65,
        durationMinutes: 60,
      },
    ]);
    // Mentees' full names and booking notes never leave the server
    const body = JSON.stringify(sessions);
    expect(body).not.toContain("Lovelace");
    expect(body).not.toContain("Hopper");
    expect(body).not.toContain("private");
  });

  it.each([
    ["60 Minute Call", "chat-long"],
    ["One hour deep dive", "chat-long"],
    ["45 min sync", "chat-long"],
    ["30 min sync", "chat-30"],
    ["15 min intro", "chat-15"],
    ["Hello", "chat-30"],
  ])("categorizes %s as %s and keeps single-word names", async (title, type) => {
    vi.stubEnv("CAL_COM_API_KEY", "cal-key");
    stubBookings([booking({ title, attendees: [{ name: "  Prince  ", email: "p@example.com" }] })]);
    const { sessions } = await (await GET()).json();
    expect(sessions[0]).toMatchObject({ type, name: "Prince" });
  });
});

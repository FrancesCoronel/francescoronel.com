import { afterEach, describe, expect, it, vi } from "vitest";
import { callsBought, fetchCallsBought, packageCredits, PACKAGE_LINKS, PREPAID_EVENT_TYPES } from "./mentoring-credits";
import type { MenteeSession } from "./mentee-sessions";

const EMAIL = "ana@example.com";
const THREE_HOURS = "plink_1QvPnbJOE15tvMHYLh2vRdgo";
const SIX_HOURS = "plink_1QvPpCJOE15tvMHYKP5LdkZ0";
const ONE_HALF = "plink_1MMFuWJOE15tvMHYbYoWn77I";

function checkout(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_1",
    status: "complete",
    payment_status: "paid",
    payment_link: THREE_HOURS,
    customer_details: { email: "Ana@Example.com " },
    line_items: { data: [{ quantity: 1 }] },
    ...overrides,
  };
}

function session(eventTypeId: number | null, status: MenteeSession["status"] = "past"): MenteeSession {
  return {
    uid: `${eventTypeId}-${status}-${Math.random()}`,
    title: "Call",
    calTitle: "Call",
    start: "2026-01-01T00:00:00Z",
    end: "2026-01-01T01:00:00Z",
    durationMinutes: 60,
    status,
    meetingUrl: null,
    reason: null,
    timeZone: "UTC",
    eventTypeId,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("package tables", () => {
  it("map every package link to a prepaid event type's call length", () => {
    const lengths = new Set(Object.values(PREPAID_EVENT_TYPES).map((t) => t.length));
    for (const pack of Object.values(PACKAGE_LINKS)) expect(lengths.has(pack.length)).toBe(true);
  });
});

describe("callsBought", () => {
  it("counts paid package checkouts for the email, by call length and quantity", () => {
    const bought = callsBought(
      [
        checkout(),
        checkout({ payment_link: SIX_HOURS, line_items: { data: [{ quantity: 2 }] } }),
        checkout({ payment_link: ONE_HALF, line_items: null }),
        checkout({ payment_link: ONE_HALF, line_items: { data: [{ quantity: null }] } }),
        checkout({ payment_status: "unpaid" }),
        checkout({ status: "expired" }),
        checkout({ payment_link: "plink_other" }),
        checkout({ payment_link: null }),
        checkout({ customer_details: { email: "eve@example.com" } }),
        checkout({ customer_details: null }),
      ],
      EMAIL
    );
    expect(Object.fromEntries(bought)).toEqual({ hour: 15, "half-hour": 2 });
  });
});

describe("packageCredits", () => {
  it("subtracts prepaid bookings that weren't cancelled, never going below zero", () => {
    const bought = new Map([
      ["hour", 3],
      ["half-hour", 1],
    ] as const);
    const credits = packageCredits(new Map(bought), [
      session(995711, "past"),
      session(995711, "upcoming"),
      session(995711, "cancelled"),
      session(995648, "past"),
      session(995648, "pending"),
      session(22726, "past"),
      session(null, "past"),
    ]);
    expect(credits).toEqual([
      { length: "hour", bought: 3, used: 2, left: 1, bookUrl: "https://cal.com/francescoronel/mentoring-hour-prepaid" },
      { length: "half-hour", bought: 1, used: 2, left: 0, bookUrl: "https://cal.com/francescoronel/mentoring-prepaid" },
    ]);
    expect(packageCredits(new Map(), [session(995711)])).toEqual([]);
  });
});

describe("fetchCallsBought", () => {
  it("returns null without a key", async () => {
    await expect(fetchCallsBought(EMAIL, "")).resolves.toBeNull();
  });

  it("reads every page of completed checkouts with line items", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [checkout({ id: "cs_a" })], has_more: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [checkout({ id: "cs_b" })], has_more: false }) });
    vi.stubGlobal("fetch", fetchMock);
    const bought = await fetchCallsBought(EMAIL, "rk_test");
    expect(bought?.get("hour")).toBe(6);
    const [first, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(first.hostname).toBe("api.stripe.com");
    expect(first.searchParams.get("status")).toBe("complete");
    expect(first.searchParams.getAll("expand[]")).toEqual(["data.line_items"]);
    expect(init.headers).toEqual({ Authorization: "Bearer rk_test" });
    expect((fetchMock.mock.calls[1] as [URL])[0].searchParams.get("starting_after")).toBe("cs_a");
  });

  it("stops on an empty or odd page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ has_more: true }) })));
    await expect(fetchCallsBought(EMAIL, "k")).resolves.toEqual(new Map());
  });

  it("returns null when Stripe refuses or the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 401 })));
    await expect(fetchCallsBought(EMAIL, "k")).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    await expect(fetchCallsBought(EMAIL, "k")).resolves.toBeNull();
  });
});

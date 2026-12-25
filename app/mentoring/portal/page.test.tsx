import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { generateKeyPairSync } from "node:crypto";
import { createPortalToken, portalKey } from "@/lib/portal-auth";

const cookieValue = vi.hoisted(() => ({ current: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieValue.current ? { value: cookieValue.current } : undefined) }),
}));

import MenteePortalPage, { metadata } from "./page";

const EMAIL = "ana@example.com";
const TEST_KEY = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({ type: "pkcs8", format: "pem" })
  .toString();
const TITLE = "1-Hour Mentoring Call — Frances Coronel <> Ana Test";
const GEMINI_DOC = "### Summary\n\nWe planned the job search.\n\n### Next steps\n\n- Ana: update the resume.\n";

function booking(uid: string, start: string, status = "accepted", eventTypeId = 995707) {
  const end = new Date(Date.parse(start) + 3600_000).toISOString();
  return {
    uid,
    title: TITLE,
    start,
    end,
    duration: 60,
    status,
    meetingUrl: "https://meet.google.com/abc",
    eventTypeId,
    hosts: [{ username: "francescoronel" }],
    attendees: [{ email: EMAIL, timeZone: "America/Chicago" }],
    bookingFieldsResponses: { reason: "Job search" },
  };
}

function stubApis(bookings: unknown[] | null, checkouts: unknown[] = []) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL) => {
      const u = String(url);
      if (new URL(u).hostname === "api.stripe.com") {
        return { ok: true, json: async () => ({ data: checkouts, has_more: false }) } as unknown as Response;
      }
      if (new URL(u).hostname === "api.cal.com") {
        return bookings ? ({ ok: true, json: async () => ({ data: bookings }) } as unknown as Response) : ({ ok: false, status: 500 } as Response);
      }
      if (u.includes("oauth2")) return { ok: true, json: async () => ({ access_token: "t", expires_in: 3600 }) } as unknown as Response;
      if (u.includes("/export")) return { ok: true, text: async () => GEMINI_DOC } as Response;
      return { ok: true, json: async () => ({ files: [{ id: "d1", name: `${TITLE} - 2026/01/05 10:00 PST - Notes by Gemini` }] }) } as unknown as Response;
    })
  );
}

async function render(status?: string) {
  const page = await MenteePortalPage({ searchParams: Promise.resolve(status ? { status } : {}) });
  return renderToStaticMarkup(page);
}

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re-key");
  vi.stubEnv("MENTEE_PORTAL_SECRET", "x".repeat(32));
  vi.stubEnv("CAL_COM_API_KEY", "cal-key");
  vi.stubEnv("STRIPE_READ_KEY", "");
  cookieValue.current = undefined;
});

describe("app/mentoring/portal/page", () => {
  it("exports noindex metadata", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("shows the sign-in form when signed out, with the status message", async () => {
    const html = await render("sent");
    expect(html).toContain('action="/api/portal/sign-in"');
    expect(html).toContain('type="email"');
    expect(html).toContain("a sign-in link is on its way");
    expect(await render("bogus")).not.toContain('role="status"');
    expect(await render("invalid")).toContain("more than 30 minutes old");
  });

  it("shows the sign-in form when the portal has no signing key", async () => {
    cookieValue.current = createPortalToken(EMAIL, "session", portalKey()!);
    vi.stubEnv("MENTEE_PORTAL_SECRET", "");
    expect(await render()).toContain('action="/api/portal/sign-in"');
  });

  it("treats a tampered or link-purpose cookie as signed out", async () => {
    cookieValue.current = createPortalToken(EMAIL, "link", portalKey()!);
    expect(await render()).toContain('action="/api/portal/sign-in"');
  });

  it("lists upcoming and past calls with Gemini notes for a signed-in mentee", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "notes@demo.iam.gserviceaccount.com");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY", TEST_KEY);
    vi.stubEnv("GOOGLE_NOTES_OWNER", "frances@example.com");
    cookieValue.current = createPortalToken(EMAIL, "session", portalKey()!);
    stubApis([
      booking("future", "2099-01-05T16:00:00Z"),
      booking("later", "2099-02-05T16:00:00Z", "pending"),
      booking("past", "2026-01-05T18:00:00Z"),
      booking("gone", "2026-02-05T18:00:00Z", "cancelled"),
    ]);
    const html = await render();
    expect(html).toContain(`Signed in as <strong class="break-all font-bold text-ink">${EMAIL}</strong>`);
    expect(html).toContain("Upcoming Calls 📅");
    expect(html).toContain("Join the call");
    expect(html).toContain("https://cal.com/reschedule/future");
    expect(html).toContain("Past Calls 🗂️");
    expect(html).toContain("We planned the job search.");
    expect(html).toContain("Ana: update the resume.");
    expect(html).toContain("Cancelled calls");
    expect(html).toContain('action="/api/portal/sign-out"');
    // 3 calls that weren't cancelled; no Stripe key, so no package panel
    expect(html).toMatch(/Calls booked<\/dt><dd[^>]*>3<\/dd><dd[^>]*>2 coming up/);
    expect(html).not.toContain("Prepaid");
    // Times show in the mentee's booking time zone
    expect(html).toContain("CST");
    expect(html).not.toContain("—");
  });

  it("shows prepaid calls left from Stripe package purchases", async () => {
    vi.stubEnv("STRIPE_READ_KEY", "rk_test");
    cookieValue.current = createPortalToken(EMAIL, "session", portalKey()!);
    stubApis(
      [
        booking("p1", "2026-01-05T18:00:00Z", "accepted", 995711),
        booking("p2", "2099-01-05T18:00:00Z", "accepted", 995711),
        booking("p3", "2026-02-05T18:00:00Z", "cancelled", 995711),
        booking("half", "2026-03-05T18:00:00Z", "accepted", 995648),
      ],
      [
        { status: "complete", payment_status: "paid", payment_link: "plink_1QvPnbJOE15tvMHYLh2vRdgo", customer_details: { email: "Ana@Example.com" } },
        { status: "complete", payment_status: "paid", payment_link: "plink_1MMFuWJOE15tvMHYbYoWn77I", customer_details: { email: EMAIL } },
      ]
    );
    const html = await render();
    expect(html).toContain("Prepaid 1-hour calls left");
    expect(html).toMatch(/>1 <span[^>]*>of 3<\/span>/);
    expect(html).toContain('href="https://cal.com/francescoronel/mentoring-hour-prepaid"');
    expect(html).toContain("Prepaid 30-minute calls left");
    expect(html).toContain("All used. Thank you!");
  });

  it("leaves out the counts when no call is coming up and Cal.com fails", async () => {
    cookieValue.current = createPortalToken(EMAIL, "session", portalKey()!);
    stubApis([booking("past", "2026-01-05T18:00:00Z")]);
    expect(await render()).toContain("None coming up");
    stubApis(null);
    expect(await render()).not.toContain("Calls booked");
  });

  it("shows empty states and a load error", async () => {
    cookieValue.current = createPortalToken(EMAIL, "session", portalKey()!);
    stubApis(null);
    const html = await render();
    expect(html).toContain("couldn&#x27;t load your calls");
    expect(html).toContain("Nothing booked right now.");
    expect(html).not.toContain("Cancelled calls");
  });
});

describe("demo mode", () => {
  async function renderDemo() {
    return renderToStaticMarkup(await MenteePortalPage({ searchParams: Promise.resolve({ demo: "1" }) }));
  }

  it("shows made-up calls, notes and credits without signing in or calling any API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const html = await renderDemo();
    expect(html).toContain("Demo with made-up data");
    expect(html).toContain("ana.mentee@example.com");
    expect(html).toContain("start a brag doc");
    expect(html).toContain("Open the full notes in Google Docs");
    expect(html).toContain("Prepaid 1-hour calls left");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("is ignored in production", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect(await renderDemo()).toContain('action="/api/portal/sign-in"');
  });
});

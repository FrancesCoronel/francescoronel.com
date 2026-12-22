import { beforeEach, describe, expect, it, vi } from "vitest";

// after() needs a live Next request; collect its callbacks and run them by hand
const { pending, captureMessage, captureException } = vi.hoisted(() => ({
  pending: [] as Array<() => Promise<void>>,
  captureMessage: vi.fn(),
  captureException: vi.fn(),
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => Promise<void>) => pending.push(task),
}));
vi.mock("@sentry/nextjs", () => ({ captureMessage, captureException }));

async function runBackground() {
  while (pending.length) await pending.shift()!();
}

beforeEach(() => {
  pending.length = 0;
  captureMessage.mockClear();
  captureException.mockClear();
});
import { createPortalToken, portalKey, verifyPortalToken } from "@/lib/portal-auth";
import { POST as signIn } from "./sign-in/route";
import { POST as startSession } from "./session/route";
import { POST as signOut } from "./sign-out/route";

let ip = 0;
function form(path: string, fields: Record<string, string>) {
  ip += 1;
  return new Request(`https://francescoronel.com${path}`, {
    method: "POST",
    headers: { "x-forwarded-for": `10.1.0.${ip}` },
    body: new URLSearchParams(fields),
  });
}

function configure() {
  vi.stubEnv("RESEND_API_KEY", "re-key");
  vi.stubEnv("RESEND_FROM", "Frances <hello@example.com>");
  vi.stubEnv("CAL_COM_API_KEY", "cal-key");
  vi.stubEnv("MENTEE_PORTAL_SECRET", "x".repeat(32));
}

function calAnswer(attendeeEmail: string | null) {
  const data = attendeeEmail
    ? [
        {
          uid: "u1",
          title: "Call",
          start: "2026-01-01T00:00:00Z",
          end: "2026-01-01T00:30:00Z",
          status: "accepted",
          hosts: [{ username: "francescoronel" }],
          attendees: [{ email: attendeeEmail }],
        },
      ]
    : [];
  return { ok: true, json: async () => ({ data }) } as unknown as Response;
}

function jsonRequest(path: string) {
  return new Request(`https://francescoronel.com${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.2.0.1" },
    body: "{}",
  });
}

describe("requests that aren't forms", () => {
  it("are treated as missing input", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn());
    expect((await signIn(jsonRequest("/api/portal/sign-in"))).headers.get("location")).toContain("status=invalid");
    expect((await startSession(jsonRequest("/api/portal/session"))).headers.get("location")).toContain("status=invalid");
  });
});

describe("POST /api/portal/sign-in", () => {
  it("emails a 30-minute sign-in link to someone who has booked", async () => {
    configure();
    const fetchMock = vi.fn(async (url: string | URL) =>
      new URL(url).hostname === "api.cal.com" ? calAnswer("ana@example.com") : ({ ok: true } as Response)
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await signIn(form("/api/portal/sign-in", { email: " Ana@Example.com " }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://francescoronel.com/mentoring/portal?status=sent");
    expect(fetchMock).not.toHaveBeenCalled();

    await runBackground();
    const [, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.to).toEqual(["ana@example.com"]);
    const link = new URL(body.text.match(/https:\/\/\S+/)[0]);
    expect(link.pathname).toBe("/mentoring/portal/sign-in");
    expect(verifyPortalToken(link.searchParams.get("token"), "link", portalKey()!)).toBe("ana@example.com");
  });

  it("answers the same but sends nothing when the email never booked", async () => {
    configure();
    const fetchMock = vi.fn(async () => calAnswer(null));
    vi.stubGlobal("fetch", fetchMock);
    const res = await signIn(form("/api/portal/sign-in", { email: "eve@example.com" }));
    expect(res.headers.get("location")).toContain("status=sent");
    await runBackground();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports bad input and missing config to the visitor", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn());
    expect((await signIn(form("/api/portal/sign-in", { email: "nope" }))).headers.get("location")).toContain("status=invalid");

    for (const name of ["RESEND_API_KEY", "MENTEE_PORTAL_SECRET"]) {
      configure();
      vi.stubEnv(name, "");
      expect((await signIn(form("/api/portal/sign-in", { email: "a@b.co" }))).headers.get("location")).toContain("status=error");
    }
    expect(pending).toHaveLength(0);
    expect(captureMessage).toHaveBeenCalledTimes(2);
  });

  it("answers sent even when Cal.com or Resend fail later, and tells Sentry", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 }) as Response));
    expect((await signIn(form("/api/portal/sign-in", { email: "a@b.co" }))).headers.get("location")).toContain("status=sent");
    await runBackground();
    expect(captureException).toHaveBeenCalledTimes(1);

    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) =>
        new URL(url).hostname === "api.cal.com" ? calAnswer("a@b.co") : ({ ok: false, status: 422 } as Response)
      )
    );
    expect((await signIn(form("/api/portal/sign-in", { email: "a@b.co" }))).headers.get("location")).toContain("status=sent");
    await runBackground();
    expect(captureMessage).toHaveBeenCalledWith("Mentee portal sign-in email failed (422)", "error");
  });

  it("rate limits one address to 3 requests per 10 minutes", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => calAnswer(null)));
    const req = () =>
      signIn(
        new Request("https://francescoronel.com/api/portal/sign-in", {
          method: "POST",
          headers: { "x-forwarded-for": "10.9.9.9" },
          body: new URLSearchParams({ email: "a@b.co" }),
        })
      );
    for (let i = 0; i < 3; i++) expect((await req()).headers.get("location")).toContain("status=sent");
    expect((await req()).headers.get("location")).toContain("status=limited");
  });
});

describe("POST /api/portal/session", () => {
  it("swaps a valid link token for a session cookie", async () => {
    configure();
    const token = createPortalToken("ana@example.com", "link", portalKey()!);
    const res = await startSession(form("/api/portal/session", { token }));
    expect(res.headers.get("location")).toBe("https://francescoronel.com/mentoring/portal");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^mentee_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    const value = decodeURIComponent(cookie.split(";")[0].split("=").slice(1).join("="));
    expect(verifyPortalToken(value, "session", portalKey()!)).toBe("ana@example.com");
  });

  it("refuses session tokens, bad tokens and missing config", async () => {
    configure();
    const session = createPortalToken("ana@example.com", "session", portalKey()!);
    for (const token of [session, "garbage", ""]) {
      const res = await startSession(form("/api/portal/session", { token }));
      expect(res.headers.get("location")).toContain("status=invalid");
      expect(res.headers.get("set-cookie")).toBeNull();
    }
    vi.stubEnv("MENTEE_PORTAL_SECRET", "");
    expect((await startSession(form("/api/portal/session", { token: "x" }))).headers.get("location")).toContain("status=error");
  });
});

describe("POST /api/portal/sign-out", () => {
  it("clears the cookie", async () => {
    const res = await signOut(form("/api/portal/sign-out", {}));
    expect(res.headers.get("location")).toContain("status=signed-out");
    expect(res.headers.get("set-cookie")).toMatch(/mentee_session=;.*Max-Age=0/i);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { confirmTokenKey, verifyConfirmToken } from "@/lib/newsletter-token";
import { MIN_FILL_MS, POST } from "./route";

const { captureMessage } = vi.hoisted(() => ({ captureMessage: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({ captureMessage }));

let emailCounter = 0;
/** A fresh address each time, since each one gets one link per 10 minutes */
function nextEmail(name = "reader") {
  emailCounter += 1;
  return `${name}${emailCounter}@example.com`;
}

let ipCounter = 0;
function nextIp() {
  ipCounter += 1;
  return `10.0.0.${ipCounter}`;
}

/** Adds a human fill time to object bodies that don't set one */
function subscribeRequest(rawBody: unknown, ip: string | null = nextIp()) {
  const body =
    rawBody && typeof rawBody === "object" && !("fillMs" in rawBody) ? { ...rawBody, fillMs: MIN_FILL_MS } : rawBody;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (ip) headers["x-forwarded-for"] = `${ip}, 192.168.0.1`;
  return new Request("https://francescoronel.com/api/newsletter", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function resendResponse(status: number, json: () => Promise<unknown> = async () => ({})) {
  return { status, ok: status >= 200 && status < 300, json } as unknown as Response;
}

let info: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
beforeEach(() => {
  info = vi.fn<(...args: unknown[]) => void>();
  vi.spyOn(console, "info").mockImplementation(info);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  captureMessage.mockClear();
});

function configure() {
  vi.stubEnv("RESEND_API_KEY", "re-key");
  vi.stubEnv("RESEND_FROM", "news@example.com");
}

const blocked = () => info.mock.calls.map(([line]) => JSON.parse(line as string));

describe("POST /api/newsletter", () => {
  it("rejects missing, non-string and malformed emails", async () => {
    for (const body of [{}, { email: 42 }, { email: "not-an-email" }, { email: "a@b" }, { email: "   " }, { email: `${"a".repeat(250)}@example.com` }]) {
      const res = await POST(subscribeRequest(body));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "Please enter a valid email address.", reason: "invalid" });
    }
  });

  it("treats a body that isn't JSON like a bot instead of crashing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const body of ["{oops", "null"]) {
      const res = await POST(
        new Request("https://francescoronel.com/api/newsletter", { method: "POST", headers: { "x-forwarded-for": nextIp() }, body }),
      );
      expect(res.status).toBe(200);
    }
    expect(fetchMock).not.toHaveBeenCalled();
    expect(blocked()).toEqual([
      { event: "newsletter_signup_blocked", reason: "too_fast" },
      { event: "newsletter_signup_blocked", reason: "too_fast" },
    ]);
  });

  it("gives bots a normal success without sending, and logs only the reason", async () => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const body of [
      { email: nextEmail(), website: "spam.example" },
      { email: nextEmail(), fillMs: MIN_FILL_MS - 1 },
      { email: nextEmail(), fillMs: undefined },
      { email: nextEmail(), fillMs: "soon" },
    ]) {
      const res = await POST(subscribeRequest(body));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ success: true, pending: true });
    }
    expect(fetchMock).not.toHaveBeenCalled();
    expect(blocked()).toEqual([
      { event: "newsletter_signup_blocked", reason: "honeypot" },
      { event: "newsletter_signup_blocked", reason: "too_fast" },
      { event: "newsletter_signup_blocked", reason: "too_fast" },
      { event: "newsletter_signup_blocked", reason: "too_fast" },
    ]);
    expect(JSON.stringify(info.mock.calls)).not.toContain("example.com");
  });

  it("sends one link per address per 10 minutes, and frees the address when a send fails", async () => {
    vi.useFakeTimers({ now: new Date("2024-02-01T00:00:00Z"), toFake: ["Date"] });
    configure();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(resendResponse(500))
      .mockResolvedValue(resendResponse(200));
    vi.stubGlobal("fetch", fetchMock);
    const email = nextEmail();

    // A failed send can be retried at once
    expect((await POST(subscribeRequest({ email }))).status).toBe(502);
    expect((await POST(subscribeRequest({ email }))).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Then the same address, in any case, is told a link is already on its way
    const repeat = await POST(subscribeRequest({ email: email.toUpperCase() }));
    expect(await repeat.json()).toEqual({ success: true, pending: true, alreadySent: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(blocked()).toEqual([{ event: "newsletter_signup_blocked", reason: "repeat_address" }]);

    vi.setSystemTime(new Date("2024-02-01T00:10:01Z"));
    await POST(subscribeRequest({ email: nextEmail() }));
    await POST(subscribeRequest({ email }));
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("sends once when the same address arrives twice at the same time", async () => {
    configure();
    let release!: (r: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((r) => (release = r)));
    vi.stubGlobal("fetch", fetchMock);
    const email = nextEmail();

    const first = POST(subscribeRequest({ email }));
    const second = await POST(subscribeRequest({ email }));
    expect(await second.json()).toMatchObject({ alreadySent: true });
    release(resendResponse(200));
    expect((await first).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns 500 when Resend is not configured", async () => {
    for (const [apiKey, from] of [["", "news@example.com"], ["re-key", ""]]) {
      vi.stubEnv("RESEND_API_KEY", apiKey);
      vi.stubEnv("RESEND_FROM", from);
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const res = await POST(subscribeRequest({ email: "a@example.com" }, null));
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: "Something went wrong. Please try again.", reason: "not_configured" });
      expect(fetchMock).not.toHaveBeenCalled();
    }
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("missing RESEND_API_KEY"), "error");
  });

  it("emails a signed confirmation link instead of creating the contact", async () => {
    vi.stubEnv("RESEND_API_KEY", "re-key");
    vi.stubEnv("RESEND_FROM", "Frances <news@example.com>");
    vi.stubEnv("NEWSLETTER_CONFIRM_SECRET", "");
    vi.stubEnv("SLACK_WEBHOOK_URL", "https://hooks.slack.test/abc");
    const fetchMock = vi.fn().mockResolvedValue(resendResponse(200, async () => ({ id: "email-1" })));
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(subscribeRequest({ email: "  new@example.com ", website: "", fillMs: MIN_FILL_MS }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, pending: true });

    // Only the confirmation email: no contact, no Slack ping yet
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ Authorization: "Bearer re-key", "Content-Type": "application/json" });
    const sent = JSON.parse(init.body);
    expect(sent.from).toBe("Frances <news@example.com>");
    expect(sent.to).toEqual(["new@example.com"]);
    expect(sent.subject).toBe("Confirm your subscription 📬");

    // The link points back at this deployment and carries a token for the address
    const link = sent.text.match(/https:\/\/\S+/)[0];
    const confirmUrl = new URL(link);
    expect(confirmUrl.origin + confirmUrl.pathname).toBe("https://francescoronel.com/newsletter/confirmed");
    const token = confirmUrl.searchParams.get("token")!;
    expect(verifyConfirmToken(token, confirmTokenKey()!)).toBe("new@example.com");
    expect(sent.html).toContain(link.replace(/&/g, "&amp;"));
  });

  it("builds the confirm link from the request's own origin", async () => {
    vi.stubEnv("RESEND_API_KEY", "re-key");
    vi.stubEnv("RESEND_FROM", "news@example.com");
    const fetchMock = vi.fn().mockResolvedValue(resendResponse(200));
    vi.stubGlobal("fetch", fetchMock);

    const req = new Request("https://preview-123.vercel.app/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": nextIp() },
      body: JSON.stringify({ email: "p@example.com", fillMs: MIN_FILL_MS }),
    });
    await POST(req);
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.text).toContain("https://preview-123.vercel.app/newsletter/confirmed?token=");
  });

  it("hides Resend's errors from the visitor and reports them to Sentry", async () => {
    configure();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(resendResponse(422, async () => ({ message: "Invalid `to` field" })))
        .mockResolvedValueOnce(resendResponse(400, async () => ({ message: { code: 1 } })))
        .mockResolvedValueOnce(resendResponse(502, async () => { throw new Error("not json"); }))
        .mockRejectedValueOnce(new Error("offline")),
    );

    for (let i = 0; i < 4; i++) {
      const res = await POST(subscribeRequest({ email: nextEmail() }));
      expect(res.status).toBe(502);
      expect(await res.json()).toEqual({ error: "Something went wrong. Please try again.", reason: "send_failed" });
    }
    expect(captureMessage.mock.calls).toEqual([
      ["Newsletter confirmation email failed (422): Invalid `to` field", "warning"],
      ["Newsletter confirmation email failed (400): unknown", "warning"],
      ["Newsletter confirmation email failed (502): unknown", "error"],
      ["Newsletter confirmation email failed (network): unknown", "error"],
    ]);
  });

  it("rate limits after three requests per IP per minute, then resets", async () => {
    vi.useFakeTimers({ now: new Date("2024-01-01T00:00:00Z"), toFake: ["Date"] });
    const ip = nextIp();
    for (let i = 0; i < 3; i++) {
      const res = await POST(subscribeRequest({}, ip));
      expect(res.status).toBe(400);
    }
    const limited = await POST(subscribeRequest({}, ip));
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: "Too many requests. Please try again later.", reason: "rate_limited" });
    expect(blocked()).toEqual([{ event: "newsletter_signup_blocked", reason: "rate_limited" }]);

    vi.setSystemTime(new Date("2024-01-01T00:01:01Z"));
    const afterWindow = await POST(subscribeRequest({}, ip));
    expect(afterWindow.status).toBe(400);
  });
});

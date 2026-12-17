import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { captureMessage } = vi.hoisted(() => ({ captureMessage: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({ captureMessage }));

import { MIN_FILL_MS } from "@/lib/contact";
import { POST } from "./route";

let ipCounter = 0;

const valid = { name: "Test Sender", email: "sender@example.com", topic: "hi", message: "Hello there" };

function contactRequest(body: unknown, ip = `10.2.0.${++ipCounter}`) {
  return new Request("https://francescoronel.com/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const filled = (extra: Record<string, unknown> = {}) => ({ ...valid, fillMs: MIN_FILL_MS + 1, ...extra });

function resend(status = 200, json: unknown = {}) {
  return { ok: status < 300, status, json: async () => json } as Response;
}

function sentEmails(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.map((c) => JSON.parse((c as unknown as [string, RequestInit])[1].body as string));
}

let info: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("RESEND_FROM", "Site <hi@example.com>");
  vi.stubEnv("INVITE_TO_EMAIL", "owner@example.com");
  info = vi.fn<(...args: unknown[]) => void>();
  vi.spyOn(console, "info").mockImplementation(info);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  captureMessage.mockReset();
  vi.restoreAllMocks();
});

describe("POST /api/contact", () => {
  it("emails Frances with reply-to the sender", async () => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(contactRequest(filled()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("https://api.resend.com/emails");
    const [email] = sentEmails(fetchMock);
    expect(email).toMatchObject({ to: ["owner@example.com"], reply_to: "sender@example.com", from: "Site <hi@example.com>" });
    expect(email.subject).toBe("💌 Just saying hi: message from Test Sender");
  });

  it("still sends a likely pitch, marked in the subject", async () => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(contactRequest(filled({ topic: "site", message: "Can I write a guest post for you?" })));
    expect(res.status).toBe(200);
    expect(sentEmails(fetchMock)[0].subject).toMatch(/^\[Likely pitch\] /);
  });

  it("doesn't flag an ordinary message that mentions an article", async () => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    await POST(contactRequest(filled({ topic: "site", message: "Your article on burnout helped me a lot." })));
    expect(sentEmails(fetchMock)[0].subject).not.toContain("[Likely pitch]");
  });

  it.each(["cofounder", "guest-post"])("refuses the blocked %s topic without sending", async (topic) => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(contactRequest(filled({ topic })));
    expect(res.status).toBe(422);
    expect((await res.json()).reason).toBe("blocked_topic");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("silently drops bots that fill the honeypot or post too fast, logging only the reason", async () => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    for (const body of [filled({ website: "spam.example" }), { ...valid, fillMs: 500 }, valid]) {
      const res = await POST(contactRequest(body));
      expect(res.status).toBe(200);
    }
    expect(fetchMock).not.toHaveBeenCalled();
    const logged = info.mock.calls.map((c) => c[0] as string);
    expect(logged).toEqual([
      JSON.stringify({ event: "contact_form_blocked", reason: "honeypot" }),
      JSON.stringify({ event: "contact_form_blocked", reason: "too_fast" }),
      JSON.stringify({ event: "contact_form_blocked", reason: "too_fast" }),
    ]);
    for (const line of logged) {
      expect(line).not.toContain("sender@example.com");
      expect(line).not.toContain("Test Sender");
      expect(line).not.toContain("Hello there");
    }
  });

  it("returns field errors for an invalid message", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const res = await POST(contactRequest(filled({ email: "sender@example" })));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      reason: "invalid",
      fields: { email: "That email doesn't look right. Please check it." },
    });
  });

  it("treats a broken body as a bot", async () => {
    vi.stubGlobal("fetch", vi.fn());
    expect((await POST(contactRequest("not json"))).status).toBe(200);
  });

  it("rate limits to 3 messages per address and logs it", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resend()));
    const ip = "10.9.9.10";
    for (let i = 0; i < 3; i++) expect((await POST(contactRequest(filled(), ip))).status).toBe(200);
    const res = await POST(contactRequest(filled(), ip));
    expect(res.status).toBe(429);
    expect((await res.json()).reason).toBe("rate_limited");
    expect(info).toHaveBeenCalledWith(JSON.stringify({ event: "contact_form_blocked", reason: "rate_limited" }));
  });

  it("doesn't count invalid messages or bot hits against the limit", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resend()));
    const ip = "10.9.9.11";
    for (let i = 0; i < 4; i++) {
      expect((await POST(contactRequest(filled({ email: "nope" }), ip))).status).toBe(400);
      expect((await POST(contactRequest(filled({ website: "x" }), ip))).status).toBe(200);
    }
    expect((await POST(contactRequest(filled(), ip))).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns 500 and reports to Sentry when env vars are missing", async () => {
    vi.stubEnv("INVITE_TO_EMAIL", "");
    vi.stubGlobal("fetch", vi.fn());
    const res = await POST(contactRequest(filled()));
    expect(res.status).toBe(500);
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("not configured"), "error");
  });

  it("returns 502 and reports to Sentry when Resend fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resend(422, { message: "bad from" })));
    const res = await POST(contactRequest(filled()));
    expect(res.status).toBe(502);
    expect((await res.json()).reason).toBe("send_failed");
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("(422): bad from"), "error");
  });

  it("returns 502 when Resend can't be reached or answers without JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect((await POST(contactRequest(filled()))).status).toBe(502);
    expect(captureMessage).toHaveBeenLastCalledWith(expect.stringContaining("(network): unknown"), "error");

    const bad = { ok: false, status: 500, json: async () => Promise.reject(new Error("html")) } as unknown as Response;
    vi.stubGlobal("fetch", vi.fn(async () => bad));
    expect((await POST(contactRequest(filled()))).status).toBe(502);
    expect(captureMessage).toHaveBeenLastCalledWith(expect.stringContaining("(500): unknown"), "error");
  });
});

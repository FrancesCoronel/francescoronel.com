import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { captureMessage } = vi.hoisted(() => ({ captureMessage: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({ captureMessage }));

import { MIN_FILL_MS, POST } from "./route";

let ipCounter = 0;

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  organization: "Cal Hacks",
  eventName: "Cal Hacks 12",
  askType: "judge",
  dates: "March 2027",
  format: "in-person",
};

function inviteRequest(body: unknown, ip = `10.1.0.${++ipCounter}`) {
  return new Request("https://francescoronel.com/api/invite", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const filled = (extra: Record<string, unknown> = {}) => ({ ...valid, fillMs: MIN_FILL_MS + 1, ...extra });

function resend(status = 200, json: unknown = {}) {
  return { ok: status < 300, status, json: async () => json } as Response;
}

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("RESEND_FROM", "Frances <hi@example.com>");
  vi.stubEnv("INVITE_TO_EMAIL", "frances@example.com");
  vi.stubEnv("SLACK_WEBHOOK_URL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  captureMessage.mockReset();
});

describe("POST /api/invite", () => {
  it("emails Frances (reply-to the organizer) and auto-replies to the organizer", async () => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(inviteRequest(filled({ ref: "home" })));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [toFrances, toOrganizer] = fetchMock.mock.calls.map((c) => JSON.parse((c as unknown as [string, RequestInit])[1].body as string));
    expect(toFrances).toMatchObject({ to: ["frances@example.com"], reply_to: "ada@example.com", from: "Frances <hi@example.com>" });
    expect(toFrances.text).toContain("Came from: home");
    expect(toOrganizer).toMatchObject({ to: ["ada@example.com"], reply_to: "hello@francescoronel.com" });
    expect(toOrganizer.subject).toBe("Got your invite 🙌🏽");
    expect(toOrganizer.text).not.toContain("Cal Hacks");
  });

  it("pings Slack when a webhook is set", async () => {
    vi.stubEnv("SLACK_WEBHOOK_URL", "https://hooks.slack.test/x");
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    await POST(inviteRequest(filled()));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect((fetchMock.mock.calls[2] as unknown as [string])[0]).toBe("https://hooks.slack.test/x");
  });

  it("silently drops bots that fill the honeypot or post too fast", async () => {
    const fetchMock = vi.fn(async () => resend());
    vi.stubGlobal("fetch", fetchMock);
    for (const body of [filled({ website: "spam.example" }), { ...valid, fillMs: 500 }, valid]) {
      const res = await POST(inviteRequest(body));
      expect(res.status).toBe(200);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns field errors for an invalid invite, or a broken body", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const res = await POST(inviteRequest(filled({ email: "nope" })));
    expect(res.status).toBe(400);
    expect((await res.json()).fields).toEqual({ email: "That email doesn't look right. Please check it." });
    expect((await POST(inviteRequest("not json"))).status).toBe(200);
  });

  it("rate limits to 3 invites per address", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resend()));
    const ip = "10.9.9.9";
    for (let i = 0; i < 3; i++) expect((await POST(inviteRequest(filled(), ip))).status).toBe(200);
    expect((await POST(inviteRequest(filled(), ip))).status).toBe(429);
  });

  it("returns 500 and reports to Sentry when env vars are missing", async () => {
    vi.stubEnv("INVITE_TO_EMAIL", "");
    vi.stubGlobal("fetch", vi.fn());
    const res = await POST(inviteRequest(filled()));
    expect(res.status).toBe(500);
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("not configured"), "error");
  });

  it("fails when the email to Frances fails, without auto-replying", async () => {
    const fetchMock = vi.fn(async () => resend(422, { message: "bad from" }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(inviteRequest(filled()));
    expect(res.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("bad from"), "error");
  });

  it("reports an unknown cause when Resend's error body isn't JSON", async () => {
    const bad = { ok: false, status: 500, json: async () => Promise.reject(new Error("html")) } as unknown as Response;
    vi.stubGlobal("fetch", vi.fn(async () => bad));
    expect((await POST(inviteRequest(filled()))).status).toBe(502);
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("(500): unknown"), "error");
  });

  it("escapes form text in the Slack ping and ignores Slack failures", async () => {
    vi.stubEnv("SLACK_WEBHOOK_URL", "https://hooks.slack.test/x");
    const fetchMock = vi.fn().mockResolvedValueOnce(resend()).mockResolvedValueOnce(resend()).mockRejectedValueOnce(new Error("down"));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(inviteRequest(filled({ eventName: "<!channel> & co" })));
    expect(res.status).toBe(200);
    const slack = JSON.parse((fetchMock.mock.calls[2] as unknown as [string, RequestInit])[1].body as string);
    expect(slack.text).toContain("*&lt;!channel&gt; &amp; co*");
  });

  it("still succeeds when only the auto-reply fails", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(resend()).mockResolvedValueOnce(resend(500));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(inviteRequest(filled()));
    expect(res.status).toBe(200);
    expect(captureMessage).toHaveBeenCalledWith(expect.stringContaining("auto-reply"), "warning");
  });
});

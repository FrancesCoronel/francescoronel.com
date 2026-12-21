import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  PORTAL_TTL_SECONDS,
  createPortalToken,
  normalizeEmail,
  portalKey,
  sessionCookieOptions,
  verifyPortalToken,
} from "./portal-auth";

const key = Buffer.from("test-key");
const NOW = Date.UTC(2026, 11, 15, 12);

describe("portalKey", () => {
  it("uses only a long enough MENTEE_PORTAL_SECRET, never RESEND_API_KEY", () => {
    const secret = "s".repeat(32);
    expect(portalKey({ MENTEE_PORTAL_SECRET: secret, RESEND_API_KEY: "r" })).toEqual(Buffer.from(secret));
    expect(portalKey({ MENTEE_PORTAL_SECRET: "s".repeat(31) })).toBeNull();
    expect(portalKey({ RESEND_API_KEY: "r" })).toBeNull();
    expect(portalKey({})).toBeNull();
  });
});

describe("normalizeEmail", () => {
  it("trims and lowercases real-looking addresses and rejects the rest", () => {
    expect(normalizeEmail("  Ana@Example.COM ")).toBe("ana@example.com");
    for (const bad of [undefined, null, 42, "", "ana", "ana@", "a b@example.com", `${"a".repeat(250)}@x.io`]) {
      expect(normalizeEmail(bad)).toBeNull();
    }
  });
});

describe("portal tokens", () => {
  it("round-trips the email for the same purpose", () => {
    const link = createPortalToken("ana@example.com", "link", key, NOW);
    expect(verifyPortalToken(link, "link", key, NOW)).toBe("ana@example.com");
    const session = createPortalToken("ana@example.com", "session", key, NOW);
    expect(verifyPortalToken(session, "session", key, NOW + 6 * 24 * 3600_000)).toBe("ana@example.com");
    expect(verifyPortalToken(session, "session", key, NOW + 8 * 24 * 3600_000)).toBeNull();
  });

  it("refuses a link token as a session and the other way round", () => {
    const link = createPortalToken("ana@example.com", "link", key, NOW);
    const session = createPortalToken("ana@example.com", "session", key, NOW);
    expect(verifyPortalToken(link, "session", key, NOW)).toBeNull();
    expect(verifyPortalToken(session, "link", key, NOW)).toBeNull();
  });

  it("expires links after 30 minutes", () => {
    const link = createPortalToken("ana@example.com", "link", key, NOW);
    expect(PORTAL_TTL_SECONDS.link).toBe(1800);
    expect(verifyPortalToken(link, "link", key, NOW + 1799_000)).toBe("ana@example.com");
    expect(verifyPortalToken(link, "link", key, NOW + 1800_000)).toBeNull();
  });

  it("rejects tampered, foreign-key and malformed tokens", () => {
    const token = createPortalToken("ana@example.com", "session", key, NOW);
    const [payload, signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ email: "eve@example.com", purpose: "session", exp: NOW / 1000 + 999 })
    ).toString("base64url");
    expect(verifyPortalToken(`${forged}.${signature}`, "session", key, NOW)).toBeNull();
    expect(verifyPortalToken(token, "session", Buffer.from("other"), NOW)).toBeNull();
    for (const bad of [undefined, null, "", "x", "a.b.c", `${payload}.`, `.${signature}`]) {
      expect(verifyPortalToken(bad, "session", key, NOW)).toBeNull();
    }
  });

  it("rejects a validly signed payload that isn't JSON or has no email", () => {
    const sign = (body: string) => {
      const payload = Buffer.from(body).toString("base64url");
      const sig = createHmac("sha256", key).update(payload).digest("base64url");
      return `${payload}.${sig}`;
    };
    expect(verifyPortalToken(sign("not json"), "session", key, NOW)).toBeNull();
    expect(verifyPortalToken(sign(JSON.stringify({ purpose: "session", exp: 9e12 })), "session", key, NOW)).toBeNull();
    expect(verifyPortalToken(sign(JSON.stringify({ email: "a@b.co", purpose: "session" })), "session", key, NOW)).toBeNull();
  });
});

describe("sessionCookieOptions", () => {
  it("is HttpOnly, lax and lasts 7 days unless told otherwise", () => {
    expect(sessionCookieOptions()).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", maxAge: 604800 });
    expect(sessionCookieOptions(0).maxAge).toBe(0);
  });
});

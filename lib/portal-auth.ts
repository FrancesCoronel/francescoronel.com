import { createHmac, timingSafeEqual } from "node:crypto";

// Sign-in for the mentee portal (/mentoring/portal). There are no accounts or
// passwords: a mentee asks for a link, the email holds a short-lived signed
// token, and pressing "Sign in" on the page it opens trades that for a
// longer-lived session token in an HttpOnly cookie. Both are stateless
// HMAC-SHA256 tokens like lib/newsletter-token.ts, so nothing is stored.
//
// Format: base64url(JSON {email, purpose, exp}) + "." + base64url(HMAC(payload))
// `purpose` keeps an emailed link from being used as a session cookie and the
// other way round.

export type PortalTokenPurpose = "link" | "session";

export const PORTAL_TTL_SECONDS: Record<PortalTokenPurpose, number> = {
  link: 30 * 60, // the emailed link works for 30 minutes
  session: 7 * 24 * 60 * 60, // a sign-in lasts 7 days
};

export const PORTAL_COOKIE = "mentee_session";

interface TokenPayload {
  email: string;
  purpose: PortalTokenPurpose;
  exp: number;
}

/** Shortest MENTEE_PORTAL_SECRET accepted, e.g. `openssl rand -hex 32` gives 64 */
export const MIN_SECRET_LENGTH = 32;

/**
 * The HMAC key: MENTEE_PORTAL_SECRET, used for nothing else, so a leak of
 * another key (Resend's, say) can't be used to sign in as a mentee. Rotating it
 * signs everyone out. Null, and the portal stays closed, when it's unset or
 * shorter than MIN_SECRET_LENGTH.
 */
export function portalKey(env: Record<string, string | undefined> = process.env): Buffer | null {
  const secret = env.MENTEE_PORTAL_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  return Buffer.from(secret);
}

/** Lowercased and trimmed, or null when it doesn't look like an email address */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function sign(payload: string, key: Buffer): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

/** Makes a token for `email` and `purpose`, valid for PORTAL_TTL_SECONDS[purpose] from `now` (ms) */
export function createPortalToken(
  email: string,
  purpose: PortalTokenPurpose,
  key: Buffer,
  now = Date.now()
): string {
  const body: TokenPayload = {
    email,
    purpose,
    exp: Math.floor(now / 1000) + PORTAL_TTL_SECONDS[purpose],
  };
  const payload = Buffer.from(JSON.stringify(body)).toString("base64url");
  return `${payload}.${sign(payload, key)}`;
}

/** The email a token is for, or null if it's malformed, tampered with, expired or for another purpose */
export function verifyPortalToken(
  token: string | undefined | null,
  purpose: PortalTokenPurpose,
  key: Buffer,
  now = Date.now()
): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [payload, signature] = parts;

  const expected = Buffer.from(sign(payload, key));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  let body: Partial<TokenPayload>;
  try {
    body = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (body?.purpose !== purpose) return null;
  if (typeof body.exp !== "number" || body.exp * 1000 <= now) return null;
  return normalizeEmail(body.email);
}

/** Cookie settings for the session token */
export function sessionCookieOptions(maxAge = PORTAL_TTL_SECONDS.session) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

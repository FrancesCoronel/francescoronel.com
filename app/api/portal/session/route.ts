import { NextResponse } from "next/server";
import {
  PORTAL_COOKIE,
  createPortalToken,
  portalKey,
  sessionCookieOptions,
  verifyPortalToken,
} from "@/lib/portal-auth";
import { portalRedirect } from "../redirect";

/**
 * Second step of the mentee portal sign-in: the "Sign in" button on
 * /mentoring/portal/sign-in posts the emailed token here, and a valid one is
 * swapped for a 30-day session cookie. No CSRF token is needed: this only acts
 * on a link token signed by this site, so a forged POST can at most sign
 * someone in to their own sessions.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const raw = form?.get("token");
  const key = portalKey();
  if (!key) return portalRedirect(request, "error");

  const email = verifyPortalToken(typeof raw === "string" ? raw : "", "link", key);
  if (!email) return portalRedirect(request, "invalid");

  const response = NextResponse.redirect(new URL("/mentoring/portal", new URL(request.url).origin), 303);
  response.cookies.set(PORTAL_COOKIE, createPortalToken(email, "session", key), sessionCookieOptions());
  return response;
}

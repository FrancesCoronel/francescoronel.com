import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { portalSignInEmail } from "@/lib/emails/portal-sign-in";
import { fetchMenteeSessions } from "@/lib/mentee-sessions";
import { createPortalToken, normalizeEmail, portalKey } from "@/lib/portal-auth";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { portalRedirect } from "../redirect";

// First step of the mentee portal sign-in: the form on /mentoring/portal posts
// an email here. When that address has booked a call on cal.com, it gets a
// link to /mentoring/portal/sign-in that works for 30 minutes. Every address
// gets the same "check your inbox" answer, at the same speed: the booking
// lookup and the email happen after the answer is sent, so neither the reply
// nor its timing shows who has booked. Addresses with no bookings get no
// email, so the form can't be used to send mail to strangers.

// Max 3 requests per IP per 10 minutes
const isRateLimited = createRateLimiter({ limit: 3, windowMs: 10 * 60_000 });

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) return portalRedirect(request, "limited");

  const form = await request.formData().catch(() => null);
  const email = normalizeEmail(form?.get("email"));
  if (!email) return portalRedirect(request, "invalid");

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const key = portalKey();
  if (!apiKey || !from || !key || !process.env.CAL_COM_API_KEY) {
    Sentry.captureMessage(
      "Mentee portal sign-in is not configured (RESEND_API_KEY, RESEND_FROM, CAL_COM_API_KEY or a 32+ character MENTEE_PORTAL_SECRET missing)",
      "error"
    );
    return portalRedirect(request, "error");
  }

  // The link opens a page with a "Sign in" button rather than signing in on
  // open, since mail scanners prefetch every link in an email. It uses this
  // request's origin so preview deployments sign in against themselves.
  const signInUrl = new URL("/mentoring/portal/sign-in", new URL(request.url).origin);
  signInUrl.searchParams.set("token", createPortalToken(email, "link", key));

  after(() => sendSignInLink(email, signInUrl.toString(), apiKey, from));
  return portalRedirect(request, "sent");
}

/** Emails the link when `email` has booked a call; reports failures to Sentry, never to the visitor */
async function sendSignInLink(email: string, link: string, apiKey: string, from: string) {
  try {
    if ((await fetchMenteeSessions(email)).length === 0) return;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email], ...portalSignInEmail(link) }),
    });
    if (!res.ok) Sentry.captureMessage(`Mentee portal sign-in email failed (${res.status})`, "error");
  } catch (error) {
    Sentry.captureException(error);
  }
}

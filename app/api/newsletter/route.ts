import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { newsletterConfirmEmail } from "@/lib/emails/newsletter-confirm";
import { confirmTokenKey, createConfirmToken } from "@/lib/newsletter-token";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

// Max 3 signups per IP per 60 seconds
const isRateLimited = createRateLimiter({ limit: 3, windowMs: 60_000 });
// One confirmation email per address per 10 minutes, so the form can't be
// used to flood someone else's inbox from many IPs, while someone whose first
// email went to spam can ask again soon. A failed send frees the address for a
// retry. Kept per server instance like the IP limit, so it's best-effort.
const RESEND_AFTER_MS = 10 * 60_000;
const lastSent = new Map<string, number>();

/** People take longer than this to find the form and type an address; bots don't */
export const MIN_FILL_MS = 2_000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL = 254;

const OK = { success: true, pending: true };
const GENERIC_ERROR = "Something went wrong. Please try again.";

/** One line per blocked signup with only the reason, so logs can count them */
function logBlocked(reason: "honeypot" | "too_fast" | "rate_limited" | "repeat_address") {
  console.info(JSON.stringify({ event: "newsletter_signup_blocked", reason }));
}

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    logBlocked("rate_limited");
    return NextResponse.json(
      { error: "Too many requests. Please try again later.", reason: "rate_limited" },
      { status: 429 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const fields = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  // Bots get a normal success so they don't learn what tripped them
  if (typeof fields.website === "string" && fields.website.trim()) {
    logBlocked("honeypot");
    return NextResponse.json(OK);
  }
  // A missing or non-numeric fill time counts as too fast, as on the contact
  // and invite forms, so a script posting just an email doesn't skip the check
  const fillMs = Number(fields.fillMs);
  if (!Number.isFinite(fillMs) || fillMs < MIN_FILL_MS) {
    logBlocked("too_fast");
    return NextResponse.json(OK);
  }

  const email = typeof fields.email === "string" ? fields.email.trim() : "";
  if (!email || email.length > MAX_EMAIL || !EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address.", reason: "invalid" },
      { status: 400 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const key = confirmTokenKey();
  if (!apiKey || !from || !key) {
    Sentry.captureMessage("Newsletter signup is missing RESEND_API_KEY or RESEND_FROM", "error");
    return NextResponse.json({ error: GENERIC_ERROR, reason: "not_configured" }, { status: 500 });
  }

  // The address had a link in the last 10 minutes: say so without sending
  // another, so the person knows to check spam rather than wait
  const address = email.toLowerCase();
  const now = Date.now();
  const sentAt = lastSent.get(address);
  if (sentAt !== undefined && now - sentAt < RESEND_AFTER_MS) {
    logBlocked("repeat_address");
    return NextResponse.json({ ...OK, alreadySent: true });
  }
  // Reserve the address before sending, so parallel requests send once.
  // Old entries go first to keep the map small on a long-lived instance.
  for (const [old, at] of lastSent) if (now - at >= RESEND_AFTER_MS) lastSent.delete(old);
  lastSent.set(address, now);

  // Double opt-in: nothing is stored yet. The link in this email opens
  // /newsletter/confirmed, where a click on "Yes, subscribe me" POSTs the token
  // to app/api/newsletter/confirm/route.ts, which creates the contact. Opening
  // the link alone changes nothing, so mail scanners that prefetch it can't
  // subscribe anyone. The link uses this request's origin so preview
  // deployments confirm against themselves.
  const confirmUrl = new URL("/newsletter/confirmed", new URL(request.url).origin);
  confirmUrl.searchParams.set("token", createConfirmToken(email, key));

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      ...newsletterConfirmEmail(confirmUrl.toString()),
    }),
  }).catch(() => null);

  if (res?.ok) return NextResponse.json(OK);

  // Free the address so the person can try again straight away
  lastSent.delete(address);

  // Resend's message goes to Sentry, never to the visitor
  const data = res ? await res.json().catch(() => null) : null;
  const detail = typeof data?.message === "string" ? data.message : "unknown";
  // Outages and network failures are errors; a 4xx (a rejected address, Resend's
  // own rate limit) is a warning, so visitors can't trip the error alerts
  const level = !res || res.status >= 500 ? "error" : "warning";
  Sentry.captureMessage(`Newsletter confirmation email failed (${res?.status ?? "network"}): ${detail}`, level);
  return NextResponse.json({ error: GENERIC_ERROR, reason: "send_failed" }, { status: 502 });
}

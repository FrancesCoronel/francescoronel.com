import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { isBlockedTopic, isLikelyPitch, MIN_FILL_MS, validateContact } from "@/lib/contact";
import { contactNotificationEmail } from "@/lib/emails/contact";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

// Messages from the form on /contact (components/ui/contact-form.tsx), emailed
// to Frances through Resend with reply-to the sender. Needs RESEND_API_KEY,
// RESEND_FROM and INVITE_TO_EMAIL, the same as POST /api/invite.

// Max 3 messages per IP per 10 minutes
const isRateLimited = createRateLimiter({ limit: 3, windowMs: 10 * 60_000 });

export type SpamReason = "honeypot" | "too_fast" | "rate_limited";

/**
 * One log line per blocked hit, so Vercel's logs can count them. Only the
 * reason: never a name, address or message text.
 */
function logBlocked(reason: SpamReason) {
  console.info(JSON.stringify({ event: "contact_form_blocked", reason }));
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  // Spam traps: a hidden field only bots fill, and a form sent faster than a
  // person could type it. Bots get a normal success so they don't adapt.
  // Measured in the browser so a skewed device clock can't drop a real message,
  // and the form waits out the minimum before sending, so people never land here.
  if (typeof body?.website === "string" && body.website !== "") {
    logBlocked("honeypot");
    return NextResponse.json({ success: true });
  }
  const fillMs = Number(body?.fillMs);
  if (!Number.isFinite(fillMs) || fillMs < MIN_FILL_MS) {
    logBlocked("too_fast");
    return NextResponse.json({ success: true });
  }

  const result = validateContact(body);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Please fix the fields below.", fields: result.errors, reason: "invalid" },
      { status: 400 },
    );
  }
  const contact = result.contact;

  // The form turns Send off for these, so only a scripted post gets here
  if (isBlockedTopic(contact.topic)) {
    return NextResponse.json(
      { error: "I don't take these requests, so this message wasn't sent.", reason: "blocked_topic" },
      { status: 422 },
    );
  }

  // Counted only for messages that would send, so typos and bot hits don't use it up
  if (isRateLimited(clientIp(request))) {
    logBlocked("rate_limited");
    return NextResponse.json(
      { error: "You've sent a few messages in a row. Please wait a few minutes and try again.", reason: "rate_limited" },
      { status: 429 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const to = process.env.INVITE_TO_EMAIL;
  if (!apiKey || !from || !to) {
    Sentry.captureMessage("Contact form is not configured (RESEND_API_KEY, RESEND_FROM or INVITE_TO_EMAIL missing)", "error");
    return NextResponse.json({ error: "The contact form isn't set up yet.", reason: "not_configured" }, { status: 500 });
  }

  // Likely pitches still go through, marked in the subject for a Gmail filter
  const likelyPitch = isLikelyPitch(contact.message);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: contact.email,
      ...contactNotificationEmail(contact, { likelyPitch, receivedAt: new Date() }),
    }),
  }).catch(() => null);

  if (!res?.ok) {
    const data = res ? await res.json().catch(() => ({})) : {};
    Sentry.captureMessage(
      `Contact email to Frances failed (${res?.status ?? "network"}): ${data?.message ?? "unknown"}`,
      "error",
    );
    return NextResponse.json({ error: "Your message didn't send.", reason: "send_failed" }, { status: 502 });
  }

  return NextResponse.json({ success: true });
}

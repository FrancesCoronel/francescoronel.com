import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { inviteAutoReplyEmail, inviteNotificationEmail } from "@/lib/emails/invite";
import { validateInvite } from "@/lib/invite";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

// Event invites from the form on /speaking#invite-form (components/ui/invite-form.tsx).
// Emails Frances the details (reply-to the organizer) and the organizer a short
// auto-reply, both through Resend. Needs RESEND_API_KEY, RESEND_FROM and
// INVITE_TO_EMAIL; SLACK_WEBHOOK_URL is optional.

const REPLY_TO = "hello@francescoronel.com";

/** Real people take longer than this to fill the form; bots post at once */
export const MIN_FILL_MS = 3_000;

// Max 3 invites per IP per 10 minutes
const isRateLimited = createRateLimiter({ limit: 3, windowMs: 10 * 60_000 });

/** Slack reads <...> as links and mentions, so form text can't ping @channel */
function slackEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function sendEmail(apiKey: string, payload: Record<string, unknown>) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "You've sent a few invites in a row. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  // Spam traps: a hidden field only bots fill, and a form sent faster than a
  // person could type it. Bots get a normal success so they don't adapt.
  // Measured in the browser so a skewed device clock can't drop a real invite.
  const fillMs = Number(body?.fillMs);
  const tooFast = !Number.isFinite(fillMs) || fillMs < MIN_FILL_MS;
  if ((typeof body?.website === "string" && body.website !== "") || tooFast) {
    return NextResponse.json({ success: true });
  }

  const result = validateInvite(body);
  if (!result.ok) {
    return NextResponse.json({ error: "Please fix the fields below.", fields: result.errors }, { status: 400 });
  }
  const invite = result.invite;

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const to = process.env.INVITE_TO_EMAIL;
  if (!apiKey || !from || !to) {
    Sentry.captureMessage("Invite form is not configured (RESEND_API_KEY, RESEND_FROM or INVITE_TO_EMAIL missing)", "error");
    return NextResponse.json({ error: "Invites aren't set up yet." }, { status: 500 });
  }

  const ref = typeof body?.ref === "string" ? body.ref.slice(0, 50) : "";
  const notification = await sendEmail(apiKey, {
    from,
    to: [to],
    reply_to: invite.email,
    ...inviteNotificationEmail(invite, { ref, receivedAt: new Date() }),
  });
  if (!notification.ok) {
    const data = await notification.json().catch(() => ({}));
    Sentry.captureMessage(`Invite email to Frances failed (${notification.status}): ${data?.message ?? "unknown"}`, "error");
    return NextResponse.json({ error: "Your invite didn't send." }, { status: 502 });
  }

  // The invite reached Frances, so a failed auto-reply is logged, not shown
  const autoReply = await sendEmail(apiKey, {
    from,
    to: [invite.email],
    reply_to: REPLY_TO,
    ...inviteAutoReplyEmail(invite),
  });
  if (!autoReply.ok) {
    Sentry.captureMessage(`Invite auto-reply failed (${autoReply.status})`, "warning");
  }

  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (webhookUrl) {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `🎟️ New ${invite.askType} invite: *${slackEscape(invite.eventName)}* from ${slackEscape(invite.name)} (${slackEscape(invite.organization)})`,
      }),
    }).catch(() => {});
  }

  return NextResponse.json({ success: true });
}

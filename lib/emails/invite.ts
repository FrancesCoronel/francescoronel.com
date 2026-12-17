// Emails sent by POST /api/invite (see app/api/invite): the invite details to
// Frances, and a short auto-reply to the organizer. Inline styles with the
// design system's token values, as in newsletter-confirm.ts.

import { ASK_TYPES, AUDIENCES, FORMATS, LABELS, TRAVEL_OPTIONS, firstName, labelFor, type Invite, type InviteField } from "@/lib/invite";

const color = {
  navy600: "#415c63",
  navy900: "#253137",
  horchata50: "#f9f5f3",
  horchata200: "#e8e1de",
  horchata700: "#9e2b25",
  white: "#ffffff",
};

const FONT_STACK = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(label: string, heading: string, bodyHtml: string) {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${heading}</title></head>
  <body style="margin:0;padding:0;background-color:${color.horchata50};font-family:${FONT_STACK};color:${color.navy900};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${color.horchata50};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td style="padding:32px 28px;background-color:${color.white};border:1px solid ${color.horchata200};border-radius:16px;">
                <p style="margin:0;font-size:14px;line-height:20px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${color.horchata700};">${label}</p>
                <h1 style="margin:4px 0 20px;font-size:26px;line-height:34px;font-weight:700;color:${color.navy900};">${heading}</h1>
                ${bodyHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** Each field as a label and a readable value, in form order, skipping blanks */
function inviteRows(invite: Invite): [string, string][] {
  const display: Record<InviteField, string> = {
    ...invite,
    askType: labelFor(ASK_TYPES, invite.askType),
    format: labelFor(FORMATS, invite.format),
    audience: invite.audience ? labelFor(AUDIENCES, invite.audience) : "",
    travel: invite.travel ? labelFor(TRAVEL_OPTIONS, invite.travel) : "",
  };
  return (Object.keys(LABELS) as InviteField[])
    .filter((key) => display[key])
    .map((key) => [LABELS[key], display[key]]);
}

/** The invite, for Frances. Reply-to is the organizer, so Reply goes straight to them */
export function inviteNotificationEmail(invite: Invite, meta: { ref?: string; receivedAt: Date }) {
  const ask = labelFor(ASK_TYPES, invite.askType);
  const where = invite.city || labelFor(FORMATS, invite.format);
  const covers = invite.travel ? `, ${labelFor(TRAVEL_OPTIONS, invite.travel)}` : "";
  const subject = `🎟️ ${ask} invite: ${invite.eventName} (${invite.dates}, ${where}${covers})`.slice(0, 200);
  const rows = inviteRows(invite);
  const metaRows: [string, string][] = [
    ["Came from", meta.ref || "direct"],
    ["Received", meta.receivedAt.toISOString()],
  ];

  const text = [
    `New invite from ${invite.name} (${invite.email})`,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    ...metaRows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Reply to this email to answer them directly.",
  ].join("\n");

  const tableRows = [...rows, ...metaRows]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px 8px 0;vertical-align:top;font-size:14px;line-height:20px;font-weight:700;color:${color.navy600};white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:8px 0;font-size:16px;line-height:24px;color:${color.navy900};white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = layout(
    "New invite",
    escapeHtml(`${ask} at ${invite.eventName}`),
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tableRows}</table>
     <p style="margin:20px 0 0;font-size:16px;line-height:24px;color:${color.navy600};">Reply to this email to answer ${escapeHtml(firstName(invite.name))} directly.</p>`,
  );

  return { subject, text, html };
}

/** A greeting name only when it reads as a name: letters, apostrophes and hyphens */
const NAME_RE = /^[\p{L}\p{M}'’-]{1,40}$/u;

/**
 * The organizer's auto-reply. It goes to whatever address was typed in, so it
 * holds only fixed text and, when it looks like a name, their first name. No
 * event name, links or other typed text, so the form can't be used to send
 * strangers a message through this domain.
 */
export function inviteAutoReplyEmail(invite: Pick<Invite, "name">) {
  const first = firstName(invite.name);
  const greeting = NAME_RE.test(first) ? `Hi ${first},` : "Hi there,";
  const subject = "Got your invite 🙌🏽";
  const lines = [
    greeting,
    "Thank you for the invite. I read every invite myself, and I'll get back to you within a week.",
    "If anything changes or you want to add details, just reply to this email.",
    "Talk soon,\nFrances 👋🏽",
  ];
  const text = lines.join("\n\n");
  const html = layout(
    "Invite received",
    "Thank you for the invite.",
    lines
      .map(
        (line) =>
          `<p style="margin:0 0 16px;font-size:18px;line-height:28px;color:${color.navy900};">${escapeHtml(line).replace(/\n/g, "<br />")}</p>`,
      )
      .join(""),
  );
  return { subject, text, html };
}

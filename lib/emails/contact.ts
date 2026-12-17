// The email POST /api/contact sends Frances (see app/api/contact). Inline
// styles with the design system's token values, as in invite.ts.

import { findTopic, type ContactMessage } from "@/lib/contact";
import { escapeHtml } from "@/lib/emails/invite";
import { firstName } from "@/lib/invite";

const color = {
  navy600: "#415c63",
  navy900: "#253137",
  horchata50: "#f9f5f3",
  horchata200: "#e8e1de",
  horchata700: "#9e2b25",
  white: "#ffffff",
};

const FONT_STACK = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;

/** Starts the subject of messages that read like a pitch, for a Gmail filter */
export const PITCH_SUBJECT_PREFIX = "[Likely pitch]";

/** The message, for Frances. Reply-to is the sender, so Reply goes straight to them */
export function contactNotificationEmail(contact: ContactMessage, meta: { likelyPitch: boolean; receivedAt: Date }) {
  const topic = findTopic(contact.topic)?.label ?? contact.topic;
  const prefix = meta.likelyPitch ? `${PITCH_SUBJECT_PREFIX} ` : "";
  const subject = `${prefix}💌 ${topic}: message from ${contact.name.replace(/\s+/g, " ").trim()}`.slice(0, 200);

  const rows: [string, string][] = [
    ["From", `${contact.name} (${contact.email})`],
    ["About", topic],
    ["Received", meta.receivedAt.toISOString()],
  ];
  if (meta.likelyPitch) rows.push(["Flag", "Reads like a guest post, sponsorship or link pitch"]);

  const text = [
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    contact.message,
    "",
    "Reply to this email to answer them directly.",
  ].join("\n");

  const tableRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;vertical-align:top;font-size:14px;line-height:20px;font-weight:700;color:${color.navy600};white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:6px 0;font-size:16px;line-height:24px;color:${color.navy900};">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(topic)}</title></head>
  <body style="margin:0;padding:0;background-color:${color.horchata50};font-family:${FONT_STACK};color:${color.navy900};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${color.horchata50};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td style="padding:32px 28px;background-color:${color.white};border:1px solid ${color.horchata200};border-radius:16px;">
                <p style="margin:0;font-size:14px;line-height:20px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${color.horchata700};">${meta.likelyPitch ? "Likely pitch" : "New message"}</p>
                <h1 style="margin:4px 0 20px;font-size:26px;line-height:34px;font-weight:700;color:${color.navy900};">${escapeHtml(topic)}</h1>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tableRows}</table>
                <p style="margin:20px 0 0;font-size:16px;line-height:24px;color:${color.navy900};white-space:pre-wrap;">${escapeHtml(contact.message)}</p>
                <p style="margin:20px 0 0;font-size:16px;line-height:24px;color:${color.navy600};">Reply to this email to answer ${escapeHtml(firstName(contact.name))} directly.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

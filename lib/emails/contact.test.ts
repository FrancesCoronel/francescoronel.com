import { describe, expect, it } from "vitest";
import { contactNotificationEmail, PITCH_SUBJECT_PREFIX } from "./contact";

const contact = { name: "Test Sender", email: "sender@example.com", topic: "press" as const, message: "Hi <b>there</b>\nSecond line" };
const receivedAt = new Date("2026-12-01T10:00:00Z");

describe("contactNotificationEmail", () => {
  it("names the topic and sender, and escapes the message in HTML", () => {
    const email = contactNotificationEmail(contact, { likelyPitch: false, receivedAt });
    expect(email.subject).toBe("💌 Press: message from Test Sender");
    expect(email.text).toContain("From: Test Sender (sender@example.com)");
    expect(email.text).toContain("About: Press");
    expect(email.text).toContain("Hi <b>there</b>\nSecond line");
    expect(email.html).toContain("Hi &lt;b&gt;there&lt;/b&gt;");
    expect(email.html).not.toContain("<b>there</b>");
    expect(email.text).not.toContain("Flag:");
  });

  it("starts a likely pitch's subject with the filter prefix", () => {
    const email = contactNotificationEmail(contact, { likelyPitch: true, receivedAt });
    expect(PITCH_SUBJECT_PREFIX).toBe("[Likely pitch]");
    expect(email.subject.startsWith("[Likely pitch] ")).toBe(true);
    expect(email.text).toContain("Flag:");
    expect(email.html).toContain("Likely pitch");
  });

  it("keeps the subject on one line whatever is typed in the name", () => {
    const email = contactNotificationEmail({ ...contact, name: " Test\r\nBcc:  Sender\t" }, { likelyPitch: true, receivedAt });
    expect(email.subject).toBe("[Likely pitch] 💌 Press: message from Test Bcc: Sender");
  });

  it("falls back to the raw topic when it isn't one of the known ones", () => {
    const email = contactNotificationEmail({ ...contact, topic: "other" as never }, { likelyPitch: false, receivedAt });
    expect(email.subject).toBe("💌 other: message from Test Sender");
  });
});

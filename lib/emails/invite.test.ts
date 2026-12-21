import { describe, expect, it } from "vitest";
import { validateInvite } from "@/lib/invite";
import { escapeHtml, inviteAutoReplyEmail, inviteNotificationEmail } from "./invite";

const validInvite = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  organization: "Cal Hacks",
  eventName: "Cal Hacks 12",
  askType: "judge",
  dates: "March 14 to 15, 2027",
  format: "in-person",
  city: "Berkeley",
  audience: "college",
  audienceSize: "1,000",
  travel: "not-sure",
  eventUrl: "calhacks.io",
  notes: "We'd love you on the AI track.",
};

const invite = (() => {
  const r = validateInvite(validInvite);
  if (!r.ok) throw new Error("fixture invalid");
  return r.invite;
})();

describe("inviteNotificationEmail", () => {
  it("summarizes the ask in the subject and lists every filled field", () => {
    const email = inviteNotificationEmail(invite, { ref: "home", receivedAt: new Date("2026-12-01T10:00:00Z") });
    expect(email.subject).toBe("🎟️ Judge invite: Cal Hacks 12 (March 14 to 15, 2027, Berkeley, Not sure yet)");
    expect(email.text).toContain("Audience: College");
    expect(email.text).toContain("Speaker fee and travel: Not sure yet");
    expect(email.text).toContain("Came from: home");
    expect(email.html).toContain("We&#39;d love you on the AI track.");
  });

  it("falls back to the format without a city, and skips blank fields", () => {
    const email = inviteNotificationEmail({ ...invite, city: "", format: "virtual", notes: "", travel: "" }, { receivedAt: new Date() });
    expect(email.subject).toContain(", Virtual)");
    expect(email.text).not.toContain("Anything else?");
    expect(email.text).toContain("Came from: direct");
  });

  it("escapes anything that looks like HTML", () => {
    const email = inviteNotificationEmail({ ...invite, notes: '<script>alert("x")</script>' }, { receivedAt: new Date() });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });
});

describe("inviteAutoReplyEmail", () => {
  it("greets by first name and echoes nothing else the organizer typed", () => {
    const email = inviteAutoReplyEmail({ name: "Ada Lovelace" });
    expect(email.subject).toBe("Got your invite 🙌🏽");
    expect(email.text.startsWith("Hi Ada,")).toBe(true);
    expect(email.text).toContain("within a week");
    expect(inviteAutoReplyEmail({ name: "José-María O’Neil" }).text.startsWith("Hi José-María,")).toBe(true);
  });

  it.each(["scam.example.com", "https://example.com", "Win$$$", "@everyone"])(
    "says hi there when the name doesn't read as a name: %s",
    (name) => {
      const email = inviteAutoReplyEmail({ name });
      expect(email.text.startsWith("Hi there,")).toBe(true);
      expect(email.text).not.toContain(name);
      expect(email.html).not.toContain(name);
    },
  );

  it("escapes the name in HTML", () => {
    expect(inviteAutoReplyEmail({ name: "<b>Ada</b>" }).html).not.toContain("<b>Ada");
    expect(escapeHtml(`'"<>&`)).toBe("&#39;&quot;&lt;&gt;&amp;");
  });
});

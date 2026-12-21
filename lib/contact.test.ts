import { describe, expect, it } from "vitest";
import { TOPICS, findTopic, isBlockedTopic, isLikelyPitch, validateContact } from "./contact";

const valid = { name: "Test Sender", email: "sender@example.com", topic: "hi", message: "Hello there" };

describe("TOPICS", () => {
  it("lists the topics in the order the form shows them", () => {
    expect(TOPICS.map((t) => t.label)).toEqual([
      "Speaking, panel or podcast",
      "Coaching or a booked session",
      "Press",
      "A job or role",
      "Something on my site",
      "Just saying hi",
      "Cofounder, project or referral",
      "Guest post, link or sponsorship",
    ]);
  });

  it("blocks only cofounder and guest post topics", () => {
    expect(TOPICS.filter((t) => isBlockedTopic(t.value)).map((t) => t.value)).toEqual(["cofounder", "guest-post"]);
    expect(isBlockedTopic("nope")).toBe(false);
  });

  it("points speaking at the invite form and coaching at the Work With Me page", () => {
    expect(findTopic("speaking")?.note?.link?.href).toBe("/speaking?ref=contact#invite");
    expect(findTopic("coaching")?.note?.link?.href).toBe("/mentoring");
  });

  it("uses no em dashes in any note", () => {
    for (const t of TOPICS) {
      const note = "note" in t && t.note ? JSON.stringify(t.note) : "";
      expect(`${t.label}${note}`).not.toContain("\u2014");
    }
  });
});

describe("validateContact", () => {
  it("accepts and trims a valid message", () => {
    expect(validateContact({ ...valid, name: "  Test Sender " })).toEqual({ ok: true, contact: valid });
  });

  it("returns an error per missing or bad field", () => {
    const result = validateContact({ email: "not-an-email", topic: "made-up" });
    expect(result).toEqual({
      ok: false,
      errors: {
        name: "Please add your name.",
        email: "That email doesn't look right. Please check it.",
        topic: "Please pick what this is about.",
        message: "Please write a message.",
      },
    });
    expect(validateContact(null).ok).toBe(false);
  });

  it("catches emails the browser would let through with noValidate", () => {
    for (const email of ["sender@example", "sender example.com", "sender@@example.com"]) {
      expect(validateContact({ ...valid, email }).ok).toBe(false);
    }
  });

  it("caps field lengths", () => {
    const result = validateContact({ ...valid, message: "a".repeat(5001) });
    expect(result).toEqual({ ok: false, errors: { message: "Please keep this under 5000 characters." } });
  });

  it("treats a blocked topic as valid input", () => {
    expect(validateContact({ ...valid, topic: "guest-post" }).ok).toBe(true);
  });
});

describe("isLikelyPitch", () => {
  it.each([
    "I'd love to write a guest post for your blog.",
    "Do you accept guest-posts?",
    "We'd like to send a guest contribution on cloud costs.",
    "Is there a price for a sponsored post?",
    "We offer a link insertion in an existing page.",
    "Interested in a link exchange?",
    "Only dofollow links please.",
    "Is it do-follow?",
    "I have an article I'd like to contribute.",
    "Could we publish an article on your site?",
    "I have a few article ideas for you.",
    "Can my article be featured on your blog?",
    "Some suggestions for an article on testing.",
  ])("flags %j", (text) => {
    expect(isLikelyPitch(text)).toBe(true);
  });

  it.each([
    "I loved your article on burnout. Thank you for writing it.",
    "Your article about interviewing helped me land a job.",
    "Read the article twice and shared it with my team.",
    "Would you speak at our meetup in March?",
    "Hi! Just saying thanks.",
  ])("leaves an ordinary message alone: %j", (text) => {
    expect(isLikelyPitch(text)).toBe(false);
  });
});

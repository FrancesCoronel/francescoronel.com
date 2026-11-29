import { describe, expect, it } from "vitest";
import { firstName, labelFor, ASK_TYPES, validateInvite } from "./invite";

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

describe("validateInvite", () => {
  it("accepts a full invite, trims it and normalizes the link", () => {
    const result = validateInvite({ ...validInvite, name: "  Ada Lovelace  ", extra: "ignored" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.invite.name).toBe("Ada Lovelace");
    expect(result.invite.eventUrl).toBe("https://calhacks.io/");
    expect(result.invite).not.toHaveProperty("extra");
  });

  it("accepts an invite with only the required fields", () => {
    const { city, audience, audienceSize, travel, eventUrl, notes, ...required } = validInvite;
    void [city, audience, audienceSize, travel, eventUrl, notes];
    expect(validateInvite(required).ok).toBe(true);
  });

  it("names every missing required field", () => {
    const result = validateInvite(null);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      ["askType", "dates", "email", "eventName", "format", "name", "organization"].sort(),
    );
  });

  it("rejects bad emails, unknown choices, bad links and long text", () => {
    const result = validateInvite({
      ...validInvite,
      email: "ada@",
      askType: "dance",
      format: "space",
      audience: "toddlers",
      travel: "maybe",
      eventUrl: "javascript:alert(1)",
      notes: "x".repeat(3001),
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      ["askType", "audience", "email", "eventUrl", "format", "notes", "travel"].sort(),
    );
    expect(result.errors.notes).toBe("Please keep this under 3000 characters.");
  });

  it("keeps http links and rejects other protocols", () => {
    const http = validateInvite({ ...validInvite, eventUrl: "http://calhacks.io/2027" });
    expect(http.ok && http.invite.eventUrl).toBe("http://calhacks.io/2027");
    const ftp = validateInvite({ ...validInvite, eventUrl: "ftp://calhacks.io" });
    expect(!ftp.ok && ftp.errors.eventUrl).toBe("That link doesn't look right. Please check it.");
  });

  it("ignores non-string values", () => {
    const result = validateInvite({ ...validInvite, name: 42 });
    expect(result.ok).toBe(false);
  });
});

describe("helpers", () => {
  it("takes a capped first name", () => {
    expect(firstName("  Ada  Lovelace ")).toBe("Ada");
    expect(firstName("x".repeat(60))).toHaveLength(40);
  });

  it("labels a choice, or echoes an unknown one", () => {
    expect(labelFor(ASK_TYPES, "panel")).toBe("Panel or fireside chat");
    expect(labelFor(ASK_TYPES, "nope")).toBe("nope");
  });
});

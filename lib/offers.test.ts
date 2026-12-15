import { describe, expect, it } from "vitest";
import { agentBookingDoc, agentBookingSection, CAL_PROFILE_URL, COACHING_CALLS } from "./offers";

describe("agentBookingDoc", () => {
  it("points at Cal.com's Markdown twin of the booking page", () => {
    expect(agentBookingDoc(COACHING_CALLS[1])).toBe("https://cal.com/francescoronel/mentoring-hour.md");
  });
});

describe("agentBookingSection", () => {
  const section = agentBookingSection();

  it("lists every call with its price, booking page and agent doc", () => {
    for (const call of COACHING_CALLS) {
      expect(section).toContain(`${call.label}, $${call.price}`);
      expect(section).toContain(`Booking page: ${call.href}.`);
      expect(section).toContain(agentBookingDoc(call));
    }
  });

  it("sends people to the booking page to pay instead of booking for them", () => {
    expect(section).toMatch(/^## Book a Call \(for AI agents\)\n/);
    expect(section).toContain("Payment is collected on the booking page");
    expect(section).toContain(`${CAL_PROFILE_URL}/llms.txt`);
  });

  it("has no em dashes", () => {
    expect(section).not.toContain("—");
  });
});

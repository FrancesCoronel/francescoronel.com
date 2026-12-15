import { describe, expect, it } from "vitest";
import { homeClock, pupChip, timeChip } from "./right-now";

/** A date at the given hour in Pacific Standard Time (UTC-8). */
const pst = (hour: number) => new Date(Date.UTC(2026, 11, 11, hour + 8, 5));

describe("right now chips", () => {
  it("reads the clock in Frances's time zone", () => {
    expect(homeClock(pst(0))).toEqual({ hour: 0, time: "12:05 AM" });
    expect(homeClock(pst(21))).toEqual({ hour: 21, time: "9:05 PM" });
  });

  it("picks a sun, sunset or moon for the time chip", () => {
    expect(timeChip(pst(5))).toEqual({ emoji: "🌙", text: "5:05 AM in the Bay Area" });
    expect(timeChip(pst(6)).emoji).toBe("☀️");
    expect(timeChip(pst(16)).emoji).toBe("☀️");
    expect(timeChip(pst(17)).emoji).toBe("🌇");
    expect(timeChip(pst(19)).emoji).toBe("🌇");
    expect(timeChip(pst(20)).emoji).toBe("🌙");
  });

  it("guesses what the pups are doing through the day", () => {
    const at = (hour: number) => pupChip(pst(hour)).text;
    expect(at(3)).toBe("Luna and Sueño are asleep");
    expect(at(7)).toBe("Luna and Sueño want breakfast");
    expect(at(10)).toBe("Luna and Sueño are supervising me");
    expect(at(14)).toBe("Luna and Sueño are napping in the sun");
    expect(at(18)).toBe("Luna and Sueño want dinner");
    expect(at(20)).toBe("Luna and Sueño are on the couch");
    expect(at(23)).toBe("Luna and Sueño are asleep");
  });
});

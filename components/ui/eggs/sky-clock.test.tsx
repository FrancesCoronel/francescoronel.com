// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { SkyClock, skyPosition } from "./sky-clock";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

const tap = () => fireEvent.click(screen.getByRole("button", { name: "Show the sky" }));
const sky = () => screen.queryByTestId("sky-clock");

describe("skyPosition", () => {
  it("rises on the left, peaks midway and sets on the right at 8 PM", () => {
    expect(skyPosition(6)).toMatchObject({ emoji: "☀️", left: 0, top: 100 });
    expect(skyPosition(13).left).toBeCloseTo(50); // halfway from 6 AM to 8 PM
    expect(skyPosition(13).top).toBeCloseTo(0);
    expect(skyPosition(19.99).left).toBeGreaterThan(99);
    expect(skyPosition(19).emoji).toBe("☀️");
  });

  it("uses the moon at night, highest at midnight", () => {
    expect(skyPosition(20)).toMatchObject({ emoji: "🌙", left: 0, tone: "night" });
    expect(skyPosition(9).tone).toBe("morning");
    expect(skyPosition(18).tone).toBe("sunset");
    expect(skyPosition(1).left).toBeCloseTo(50);
    expect(skyPosition(1).top).toBeCloseTo(0);
    expect(skyPosition(3).emoji).toBe("🌙");
  });
});

describe("SkyClock", () => {
  it("shows only the chip until it is pressed", () => {
    render(<SkyClock>1:52 PM</SkyClock>);
    expect(sky()).toBeNull();
    expect(screen.getByRole("button")).toHaveTextContent("1:52 PM");
  });

  it("shows the sun in Frances's sky with her time and the visitor's, tracked once", () => {
    vi.setSystemTime(new Date("2026-12-12T21:52:00Z")); // 1:52 PM in the Bay Area
    render(<SkyClock visitorTimeZone="America/New_York">time</SkyClock>);
    tap();
    expect(sky()).toHaveTextContent("☀️");
    expect(screen.getByRole("status")).toHaveTextContent("Winter midday in Concord, CA");
    expect(screen.getByRole("status")).toHaveTextContent("1:52 PM for me, 4:52 PM for you.");
    act(() => vi.advanceTimersByTime(4000));
    tap(); // a second tap doesn't keep it up longer
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "sky_clock", trigger: "time_chip" });
    act(() => vi.advanceTimersByTime(500));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(sky()).toBeNull();
  });

  it("shows the moon at night and says when the visitor shares Frances's time", () => {
    vi.setSystemTime(new Date("2026-12-13T07:30:00Z")); // 11:30 PM in the Bay Area
    render(<SkyClock visitorTimeZone="America/Los_Angeles">time</SkyClock>);
    tap();
    expect(sky()).toHaveTextContent("🌙");
    expect(screen.getByRole("status")).toHaveTextContent("11:30 PM for me, same time for you.");
  });
});

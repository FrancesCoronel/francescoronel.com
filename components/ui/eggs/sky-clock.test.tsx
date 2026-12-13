// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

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
  it("rises on the left, peaks at noon and sets on the right", () => {
    expect(skyPosition(6)).toMatchObject({ emoji: "☀️", left: 0, top: 100 });
    const noon = skyPosition(12);
    expect(noon.left).toBeCloseTo(50);
    expect(noon.top).toBeCloseTo(0);
    expect(skyPosition(17.99).left).toBeGreaterThan(99);
  });

  it("uses the moon at night, highest at midnight", () => {
    expect(skyPosition(18)).toMatchObject({ emoji: "🌙", left: 0 });
    expect(skyPosition(0).left).toBeCloseTo(50);
    expect(skyPosition(0).top).toBeCloseTo(0);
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
    expect(screen.getByRole("status")).toHaveTextContent("1:52 PM for me 4:52 PM for you");
    tap();
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "sky_clock", trigger: "time_chip" });
    act(() => vi.advanceTimersByTime(4500));
    expect(sky()).toBeNull();
  });

  it("shows the moon at night and says when the visitor shares Frances's time", () => {
    vi.setSystemTime(new Date("2026-12-13T07:30:00Z")); // 11:30 PM in the Bay Area
    render(<SkyClock visitorTimeZone="America/Los_Angeles">time</SkyClock>);
    tap();
    expect(sky()).toHaveTextContent("🌙");
    expect(screen.getByRole("status")).toHaveTextContent("11:30 PM for me Same time for you 🤝🏽");
  });
});

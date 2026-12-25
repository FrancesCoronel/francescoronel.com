// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { AlpacaTrot } from "./alpaca-trot";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

describe("AlpacaTrot", () => {
  it("shows only the mic button until it is pressed", () => {
    render(<AlpacaTrot />);
    expect(screen.getByRole("button", { name: "Call the alpaca" })).toHaveTextContent("🎤");
    expect(screen.queryByTestId("alpaca-trot")).toBeNull();
  });

  it("sends a decorative alpaca across with a polite message, then clears it", () => {
    render(<AlpacaTrot />);
    const button = screen.getByRole("button", { name: "Call the alpaca" });
    fireEvent.click(button);
    const overlay = screen.getByTestId("alpaca-trot");
    expect(overlay).toHaveClass("pointer-events-none");
    expect(overlay.querySelector("[aria-hidden='true']")).toHaveTextContent("🦙🎤");
    expect(screen.getByRole("status")).toHaveTextContent("Mic check. Uno, dos");
    fireEvent.click(button);
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "alpaca", trigger: "speaking_mic" });
    act(() => vi.advanceTimersByTime(4000));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(screen.queryByTestId("alpaca-trot")).toBeNull();
  });

  it("can wrap a picture with its own trigger", () => {
    render(
      <AlpacaTrot trigger="speaking_image" className="picture">
        <img alt="Mic" src="/mic.png" />
      </AlpacaTrot>
    );
    const button = screen.getByRole("button", { name: "Call the alpaca" });
    expect(button).toHaveClass("picture");
    fireEvent.click(button);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "alpaca", trigger: "speaking_image" });
  });
});

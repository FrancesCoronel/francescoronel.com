// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { ScubaBubbles } from "./scuba-bubbles";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

describe("ScubaBubbles", () => {
  it("shows only the mask button until it is pressed", () => {
    render(<ScubaBubbles />);
    expect(screen.getByRole("button", { name: "Blow bubbles" })).toHaveTextContent("🤿");
    expect(screen.queryByTestId("scuba-bubbles")).toBeNull();
  });

  it("sends up decorative bubbles with a polite message, then clears them", () => {
    render(<ScubaBubbles />);
    const button = screen.getByRole("button", { name: "Blow bubbles" });
    fireEvent.click(button);
    const overlay = screen.getByTestId("scuba-bubbles");
    expect(overlay).toHaveClass("pointer-events-none");
    expect(overlay.querySelector("[aria-hidden='true']")?.children).toHaveLength(18);
    expect(screen.getByRole("status")).toHaveTextContent("Blub blub");
    fireEvent.click(button);
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "scuba", trigger: "now_mask" });
    act(() => vi.advanceTimersByTime(3600));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(screen.queryByTestId("scuba-bubbles")).toBeNull();
  });

  it("can wrap a chip with its own label and trigger", () => {
    render(
      <ScubaBubbles label="Diving. Blow bubbles" trigger="now_chip" className="chip">
        Diving
      </ScubaBubbles>
    );
    const button = screen.getByRole("button", { name: "Diving. Blow bubbles" });
    expect(button).toHaveClass("chip");
    expect(button).toHaveTextContent("Diving");
    fireEvent.click(button);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "scuba", trigger: "now_chip" });
  });
});

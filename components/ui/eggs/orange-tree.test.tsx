// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { OrangeTree } from "./orange-tree";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

const tap = () => fireEvent.click(screen.getByRole("button", { name: "Grow an orange" }));
const tree = () => screen.queryByTestId("orange-tree");
const oranges = () => tree()?.querySelector("[aria-hidden='true']")?.children.length;

describe("OrangeTree", () => {
  it("shows only the orange button until it is pressed", () => {
    render(<OrangeTree />);
    expect(tree()).toBeNull();
  });

  it("grows one orange per tap, tracked once while the tree is showing", () => {
    render(<OrangeTree />);
    tap();
    expect(oranges()).toBe(1);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 5 oranges");
    tap();
    expect(oranges()).toBe(2);
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "orange_tree", trigger: "now_orange" });
  });

  it("hides after a pause and keeps the oranges for the next tap", () => {
    render(<OrangeTree />);
    tap();
    tap();
    act(() => vi.advanceTimersByTime(3500));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(tree()).toBeNull();
    tap();
    expect(oranges()).toBe(3);
    expect(trackEvent).toHaveBeenCalledTimes(2);
  });

  it("calls harvest time at five oranges, then starts a fresh tree", () => {
    render(<OrangeTree />);
    for (let i = 0; i < 5; i++) tap();
    expect(oranges()).toBe(5);
    expect(screen.getByRole("status")).toHaveTextContent("Harvest time");
    tap();
    expect(oranges()).toBe(1);
    for (let i = 0; i < 4; i++) tap();
    act(() => vi.advanceTimersByTime(3500));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    tap();
    expect(oranges()).toBe(1);
  });

  it("can wrap a chip with its own label and trigger", () => {
    render(
      <OrangeTree label="Oranges. Grow an orange" trigger="now_chip" className="chip">
        Oranges
      </OrangeTree>
    );
    const button = screen.getByRole("button", { name: "Oranges. Grow an orange" });
    expect(button).toHaveClass("chip");
    expect(button).toHaveTextContent("Oranges");
    fireEvent.click(button);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "orange_tree", trigger: "now_chip" });
  });
});

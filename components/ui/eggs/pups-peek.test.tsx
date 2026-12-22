// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { PupsPeek } from "./pups-peek";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

const tap = () => fireEvent.click(screen.getByRole("button", { name: /Supervised by Luna & Sueño/ }));
const peek = () => screen.queryByTestId("pups-peek");
// next/image calls onLoad after a decode promise, so let that settle.
const load = async () => {
  await act(async () => {
    fireEvent.load(peek()!.querySelector("img")!);
  });
};

describe("PupsPeek", () => {
  it("shows only the credit, with no sticker loaded, until it is pressed", () => {
    render(<PupsPeek />);
    expect(peek()).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });

  it("brings the pups up with a status line, tracked once while they show", () => {
    render(<PupsPeek />);
    tap();
    expect(screen.getByRole("status")).toHaveTextContent("Luna and Sueño say hi!");
    expect(peek()?.querySelector("img")).toHaveAttribute("aria-hidden", "true");
    tap();
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "pups_peek", trigger: "footer_pups" });
  });

  it("waits for the sticker before peeking and starting the timer", async () => {
    render(<PupsPeek />);
    tap();
    expect(peek()?.className).toContain("waiting");
    act(() => vi.advanceTimersByTime(4000));
    expect(peek()).not.toBeNull();
    await load();
    expect(peek()?.className).not.toContain("waiting");
  });

  it("still shows if the sticker fails to load", async () => {
    render(<PupsPeek />);
    tap();
    await act(async () => {
      fireEvent.error(peek()!.querySelector("img")!);
    });
    expect(peek()?.className).not.toContain("waiting");
  });

  it("ducks back down after a pause once shown and can be called again", async () => {
    render(<PupsPeek />);
    tap();
    await load();
    act(() => vi.advanceTimersByTime(4000));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(peek()).toBeNull();
    tap();
    expect(peek()).not.toBeNull();
    expect(trackEvent).toHaveBeenCalledTimes(2);
  });
});

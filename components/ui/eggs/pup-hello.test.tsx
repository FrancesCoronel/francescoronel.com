// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { PupHello } from "./pup-hello";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

const tap = () => fireEvent.click(screen.getByRole("button", { name: "Say hi to Luna and Sueño" }));
const pups = () => screen.queryByTestId("pup-hello");
// next/image calls onLoad after a decode promise, so let that settle.
const load = async () => {
  await act(async () => {
    fireEvent.load(pups()!.querySelector("img")!);
  });
};

describe("PupHello", () => {
  it("shows only the chip, with no sticker loaded, until it is pressed", () => {
    render(<PupHello>pups</PupHello>);
    expect(pups()).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });

  it("waits for the sticker before rising and starting the timer", async () => {
    render(<PupHello>pups</PupHello>);
    tap();
    expect(pups()?.className).toContain("waiting");
    act(() => vi.advanceTimersByTime(4000));
    expect(pups()).not.toBeNull();
    await load();
    expect(pups()?.className).not.toContain("waiting");
  });

  it("still shows if the sticker fails to load", async () => {
    render(<PupHello>pups</PupHello>);
    tap();
    await act(async () => {
      fireEvent.error(pups()!.querySelector("img")!);
    });
    expect(pups()?.className).not.toContain("waiting");
  });

  it("brings Luna and Sueño in to say hi, then counts boops, tracked once", () => {
    render(<PupHello>pups</PupHello>);
    tap();
    expect(pups()?.querySelector("img")).toHaveAttribute("src", expect.stringContaining("pups-sitting.webp"));
    expect(screen.getByRole("status")).toHaveTextContent("Luna and Sueño say hi");
    tap();
    expect(screen.getByRole("status")).toHaveTextContent("1 boop");
    tap();
    expect(screen.getByRole("status")).toHaveTextContent("2 boops");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "pup_hello", trigger: "pups_chip" });
  });

  it("hides after a pause and starts fresh", async () => {
    render(<PupHello label="Pups. Say hi" trigger="t" className="chip">pups</PupHello>);
    const button = screen.getByRole("button", { name: "Pups. Say hi" });
    expect(button).toHaveClass("chip");
    fireEvent.click(button);
    await load();
    act(() => vi.advanceTimersByTime(3500));
    fireEvent.click(button); // a boop doesn't keep them around longer
    act(() => vi.advanceTimersByTime(500));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(pups()).toBeNull();
    fireEvent.click(button);
    expect(screen.getByRole("status")).toHaveTextContent("say hi");
    expect(trackEvent).toHaveBeenLastCalledWith("easter_egg", { name: "pup_hello", trigger: "t" });
  });
});

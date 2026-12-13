// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { PupsSploot } from "./pups-sploot";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

const tap = () => fireEvent.click(screen.getByRole("button", { name: "Ask the pups to look for the page" }));
const sploot = () => screen.queryByTestId("pups-sploot");
// next/image calls onLoad after a decode promise, so let that settle.
const load = async () => {
  await act(async () => {
    fireEvent.load(sploot()!.querySelector("img")!);
  });
};

describe("PupsSploot", () => {
  it("shows only its children, with no sticker loaded, until pressed", () => {
    render(<PupsSploot>🤔</PupsSploot>);
    expect(screen.getByRole("button")).toHaveTextContent("🤔");
    expect(sploot()).toBeNull();
  });

  it("slides the pups in with a status line, tracked once while they show", () => {
    render(<PupsSploot>🤔</PupsSploot>);
    tap();
    expect(screen.getByRole("status")).toHaveTextContent("Luna and Sueño looked everywhere");
    expect(sploot()?.querySelector("img")).toHaveAttribute("aria-hidden", "true");
    tap();
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "pups_sploot", trigger: "not_found_memoji" });
  });

  it("waits for the sticker before sliding in and starting the timer", async () => {
    render(<PupsSploot>🤔</PupsSploot>);
    tap();
    expect(sploot()?.className).toContain("waiting");
    act(() => vi.advanceTimersByTime(4500));
    expect(sploot()).not.toBeNull();
    await load();
    expect(sploot()?.className).not.toContain("waiting");
  });

  it("still shows if the sticker fails to load", async () => {
    render(<PupsSploot>🤔</PupsSploot>);
    tap();
    await act(async () => {
      fireEvent.error(sploot()!.querySelector("img")!);
    });
    expect(sploot()?.className).not.toContain("waiting");
  });

  it("hides after a pause once shown and can be called again", async () => {
    render(<PupsSploot>🤔</PupsSploot>);
    tap();
    await load();
    act(() => vi.advanceTimersByTime(4500));
    expect(sploot()).toBeNull();
    tap();
    expect(sploot()).not.toBeNull();
    expect(trackEvent).toHaveBeenCalledTimes(2);
  });
});

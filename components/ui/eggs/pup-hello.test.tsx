// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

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

describe("PupHello", () => {
  it("shows only the chip until it is pressed", () => {
    render(<PupHello>pups</PupHello>);
    expect(pups()).toBeNull();
  });

  it("brings Luna and Sueño in to say hi, then counts boops, tracked once", () => {
    render(<PupHello>pups</PupHello>);
    tap();
    expect(pups()).toHaveTextContent("Luna");
    expect(pups()).toHaveTextContent("Sueño");
    expect(screen.getByRole("status")).toHaveTextContent("Luna and Sueño say hi 🐾");
    tap();
    expect(screen.getByRole("status")).toHaveTextContent("1 boop 🐾");
    tap();
    expect(screen.getByRole("status")).toHaveTextContent("2 boops 🐾");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "pup_hello", trigger: "pups_chip" });
  });

  it("hides after a pause and starts fresh", () => {
    render(<PupHello label="Pups. Say hi" trigger="t" className="chip">pups</PupHello>);
    const button = screen.getByRole("button", { name: "Pups. Say hi" });
    expect(button).toHaveClass("chip");
    fireEvent.click(button);
    act(() => vi.advanceTimersByTime(3500));
    fireEvent.click(button); // a boop doesn't keep them around longer
    act(() => vi.advanceTimersByTime(500));
    expect(pups()).toBeNull();
    fireEvent.click(button);
    expect(screen.getByRole("status")).toHaveTextContent("say hi");
    expect(trackEvent).toHaveBeenLastCalledWith("easter_egg", { name: "pup_hello", trigger: "t" });
  });
});

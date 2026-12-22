// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { EmojiCard, codePoints } from "./emoji-card";

afterEach(() => {
  cleanup();
  trackEvent.mockClear();
});

const button = () => screen.getByRole("button", { name: "Microphone emoji details" });

describe("EmojiCard", () => {
  it("lists every code point of an emoji", () => {
    expect(codePoints("🎤")).toBe("U+1F3A4");
    expect(codePoints("👩🏽‍💻")).toBe("U+1F469 U+1F3FD U+200D U+1F4BB");
    expect(codePoints("©")).toBe("U+00A9");
  });

  it("shows only the emoji until it is pressed", () => {
    render(<EmojiCard emoji="🎤" name="Microphone" />);
    expect(button()).toHaveTextContent("🎤");
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("opens a card with the Unicode name and code points, and closes on a second press", () => {
    render(<EmojiCard emoji="🎤" name="Microphone" />);
    fireEvent.click(button());
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Microphone");
    expect(screen.getByRole("status")).toHaveTextContent("U+1F3A4");
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "emoji_card", trigger: "hero_emoji" });
    fireEvent.click(button());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it("closes with Escape or when focus moves away, and ignores other keys", () => {
    render(<EmojiCard emoji="🎤" name="Microphone" />);
    fireEvent.click(button());
    fireEvent.keyDown(window, { key: "a" });
    expect(screen.getByRole("status")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.click(button());
    fireEvent.blur(button());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("animates out, then closes by itself after a few seconds", () => {
    vi.useFakeTimers();
    render(<EmojiCard emoji="🎤" name="Microphone" />);
    const card = () => screen.queryByText("U+1F3A4", { selector: ".font-mono" });
    fireEvent.blur(button()); // nothing to close yet
    fireEvent.click(button());
    fireEvent.click(button());
    expect(card()).not.toBeNull();
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(card()).toBeNull();
    expect(button()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button());
    act(() => vi.advanceTimersByTime(6000));
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(card()).toBeNull();
    vi.useRealTimers();
  });
});

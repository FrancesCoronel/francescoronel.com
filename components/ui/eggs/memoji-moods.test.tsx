// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

vi.mock("next/image", () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  ),
}));

import { MemojiMoods } from "./memoji-moods";

afterEach(() => {
  cleanup();
  trackEvent.mockClear();
});

const src = () => screen.getByRole("button").querySelector("img")?.getAttribute("src");

describe("MemojiMoods", () => {
  it("starts on the laptop memoji with nothing announced", () => {
    render(<MemojiMoods className="h-48 w-48" />);
    expect(src()).toBe("/images/assets/memoji-laptop.png");
    expect(screen.getByRole("button").querySelector("img")).toHaveClass("h-48");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("moves to the next mood on each press and loops back to the start", () => {
    render(<MemojiMoods />);
    const button = screen.getByRole("button", { name: "Change Frances's mood" });
    fireEvent.click(button);
    expect(src()).toBe("/images/assets/memoji-lightbulb.png");
    expect(screen.getByRole("status")).toHaveTextContent("Inspired 💡");
    for (let i = 0; i < 7; i++) fireEvent.click(button);
    expect(src()).toBe("/images/assets/memoji-laptop.png");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "memoji_moods", trigger: "now_memoji" });
  });
});

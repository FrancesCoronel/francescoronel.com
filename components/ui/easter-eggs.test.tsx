// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./eggs/use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

// Load the egg right away instead of through a lazy chunk, but still run the loader.
vi.mock("next/dynamic", async () => {
  const { PeruConfetti } = await import("./peru-confetti");
  return {
    default: (loader: () => Promise<unknown>) => {
      void loader();
      return PeruConfetti;
    },
  };
});

import { EggButton } from "./egg-button";
import { EasterEggs } from "./easter-eggs";

function stubMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
}

function press(...keys: string[]) {
  for (const key of keys) fireEvent.keyDown(window, { key });
}

const confetti = () => screen.queryByTestId("peru-confetti");

beforeEach(() => {
  stubMotion(false);
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

describe("EasterEggs", () => {
  it("greets curious people in the console once", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    render(<EasterEggs />);
    cleanup();
    render(<EasterEggs />);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toContain("/llms.txt");
    log.mockRestore();
  });

  it("renders only an empty status line until the egg is found", () => {
    render(<EasterEggs />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByTestId("peru-confetti")).toBeNull();
  });

  it("drops red and white confetti with the Konami code and clears it after a few seconds", () => {
    render(<EasterEggs />);
    press("ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a");
    const shower = screen.getByTestId("peru-confetti");
    expect(screen.getByRole("status")).toHaveTextContent("¡Arriba Perú!");
    expect(shower.querySelectorAll(".confetti-red")).toHaveLength(18);
    expect(shower.querySelectorAll(".confetti-white")).toHaveLength(18);
    expect(shower.querySelector("[aria-hidden='true']")).toContainElement(shower.querySelector(".confetti-red") as HTMLElement);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "peru", trigger: "konami" });
    act(() => vi.advanceTimersByTime(3800));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(confetti()).toBeNull();
  });

  it("starts when someone types peru, and tracks it once while it is showing", () => {
    render(<EasterEggs />);
    press("p", "e", "r", "ú");
    expect(confetti()).toBeInTheDocument();
    press("p", "e", "r", "u");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "peru", trigger: "typed_name" });
  });

  it("ignores typing in form fields and shortcuts with modifier keys", () => {
    render(
      <>
        <EasterEggs />
        <input aria-label="Search" />
        <div contentEditable data-testid="editable" />
      </>,
    );
    const input = screen.getByLabelText("Search");
    for (const key of "peru") fireEvent.keyDown(input, { key });
    for (const key of "peru") fireEvent.keyDown(screen.getByTestId("editable"), { key });
    for (const key of "peru") fireEvent.keyDown(window, { key, metaKey: true });
    press("Enter");
    expect(confetti()).toBeNull();
  });

  it("starts from a button, and shows for a shorter time with reduced motion", () => {
    stubMotion(true);
    render(
      <>
        <EasterEggs />
        <EggButton egg="peru" trigger="hero_flag" label="Celebrate Peru">
          🇵🇪
        </EggButton>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Celebrate Peru" }));
    expect(confetti()).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "peru", trigger: "hero_flag" });
    act(() => vi.advanceTimersByTime(3000));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(confetti()).toBeNull();
  });
});

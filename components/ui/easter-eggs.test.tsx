// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

// Load the parade right away instead of through a lazy chunk, but still run the loader.
vi.mock("next/dynamic", async () => {
  const { CorgiParade } = await import("./corgi-parade");
  return {
    default: (loader: () => Promise<unknown>) => {
      void loader();
      return CorgiParade;
    },
  };
});

import { CORGI_EVENT, EasterEggs } from "./easter-eggs";

function stubMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
}

function press(...keys: string[]) {
  for (const key of keys) fireEvent.keyDown(window, { key });
}

const parade = () => screen.queryByTestId("corgi-parade");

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

  it("renders nothing until an egg is found", () => {
    render(<EasterEggs />);
    expect(parade()).toBeNull();
  });

  it("starts the corgi parade with the Konami code and ends it after the walk", () => {
    render(<EasterEggs />);
    press("ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a");
    expect(parade()).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Luna and Sueño say hi");
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "corgi_parade", trigger: "konami" });
    act(() => vi.advanceTimersByTime(7000));
    expect(parade()).toBeNull();
  });

  it("starts when someone types a corgi's name, and tracks it once per parade", () => {
    render(<EasterEggs />);
    press("l", "u", "n", "a");
    expect(parade()).toBeInTheDocument();
    press("s", "u", "e", "ñ", "o");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "corgi_parade", trigger: "typed_name" });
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
    for (const key of "luna") fireEvent.keyDown(input, { key });
    for (const key of "luna") fireEvent.keyDown(screen.getByTestId("editable"), { key });
    for (const key of "luna") fireEvent.keyDown(window, { key, metaKey: true });
    expect(parade()).toBeNull();
  });

  it("starts from the footer paw button event and closes with Escape", () => {
    render(<EasterEggs />);
    act(() => {
      window.dispatchEvent(new Event(CORGI_EVENT));
    });
    expect(parade()).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "corgi_parade", trigger: "paw_button" });
    press("Enter");
    expect(parade()).toBeInTheDocument();
    press("Escape");
    expect(parade()).toBeNull();
  });

  it("keeps the corgis still for a shorter time with reduced motion", () => {
    stubMotion(true);
    render(<EasterEggs />);
    press("l", "u", "n", "a");
    act(() => vi.advanceTimersByTime(4000));
    expect(parade()).toBeNull();
  });
});

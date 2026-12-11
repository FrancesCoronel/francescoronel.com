// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

// Load each egg right away instead of through a lazy chunk, but still run the loaders.
vi.mock("next/dynamic", async () => {
  const { CorgiHello } = await import("./corgi-hello");
  const { Shower } = await import("./shower");
  return {
    default: (loader: () => Promise<unknown>) => {
      void loader();
      return String(loader).includes("corgi-hello") ? CorgiHello : Shower;
    },
  };
});

import { triggerEgg } from "@/lib/eggs";
import { EggButton } from "./egg-button";
import { EasterEggs } from "./easter-eggs";

function stubMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
}

function press(...keys: string[]) {
  for (const key of keys) fireEvent.keyDown(window, { key });
}

const corgis = () => screen.queryByTestId("corgi-hello");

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
    const { container } = render(<EasterEggs />);
    expect(container).toBeEmptyDOMElement();
  });

  it("brings the corgis up with the Konami code and sends them home after a few seconds", () => {
    render(<EasterEggs />);
    press("ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a");
    expect(corgis()).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Luna and Sueño say hi");
    expect(screen.getByRole("status")).toHaveTextContent("Art by @alyssamariag");
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "corgis", trigger: "konami" });
    act(() => vi.advanceTimersByTime(5000));
    expect(corgis()).toBeNull();
  });

  it("starts when someone types a corgi's name, and tracks it once per visit from the pups", () => {
    render(<EasterEggs />);
    press("l", "u", "n", "a");
    expect(corgis()).toBeInTheDocument();
    press("s", "u", "e", "ñ", "o");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "corgis", trigger: "typed_name" });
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
    expect(corgis()).toBeNull();
  });

  it("starts from a button anywhere on the page and closes with Escape", () => {
    render(
      <>
        <EasterEggs />
        <EggButton egg="corgis" trigger="paw_button">
          Supervised by Luna and Sueño
        </EggButton>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Supervised by Luna and Sueño" }));
    expect(corgis()).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "corgis", trigger: "paw_button" });
    press("Enter");
    expect(corgis()).toBeInTheDocument();
    press("Escape");
    expect(corgis()).toBeNull();
  });

  it("keeps the corgis up for a shorter time with reduced motion", () => {
    stubMotion(true);
    render(<EasterEggs />);
    press("l", "u", "n", "a");
    act(() => vi.advanceTimersByTime(4000));
    expect(corgis()).toBeNull();
  });

  it("showers red and white confetti for Peru", () => {
    render(<EasterEggs />);
    press("p", "e", "r", "ú");
    const shower = screen.getByTestId("peru-shower");
    expect(screen.getByRole("status")).toHaveTextContent("¡Arriba Perú! 🇵🇪");
    expect(shower.querySelectorAll(".shower-red")).toHaveLength(18);
    expect(shower.querySelectorAll(".shower-white")).toHaveLength(18);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "peru", trigger: "typed_name" });
    act(() => vi.advanceTimersByTime(3800));
    expect(screen.queryByTestId("peru-shower")).toBeNull();
  });

  it("showers emoji when asked, with only the message under reduced motion timing", () => {
    stubMotion(true);
    render(<EasterEggs />);
    act(() => triggerEgg("emoji", "hero_wave"));
    const shower = screen.getByTestId("emoji-shower");
    expect(screen.getByRole("status")).toHaveTextContent("Emoji are my love language");
    expect(shower.querySelectorAll(".shower-emoji")).toHaveLength(36);
    expect(shower.querySelector(".shower-emoji")).toHaveTextContent("👋🏽");
    expect(shower.querySelector("[aria-hidden='true']")).toContainElement(shower.querySelector(".shower-emoji") as HTMLElement);
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "emoji", trigger: "hero_wave" });
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByTestId("emoji-shower")).toBeNull();
  });
});

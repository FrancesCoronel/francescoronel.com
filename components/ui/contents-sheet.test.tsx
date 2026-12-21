// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Heading } from "@/lib/extract-headings";
import { ContentsSheet } from "./contents-sheet";

const headings: Heading[] = [
  { id: "intro", text: "Intro 🚀", level: 2 },
  { id: "details", text: "Details", level: 3 },
  { id: "wrap-up", text: "Wrap up", level: 2 },
];

let tops: Record<string, number>;
/** Whether the viewport is wide enough for the desktop rail. */
let wide: boolean;

beforeEach(() => {
  tops = { intro: 1000, details: 2000, "wrap-up": 3000 };
  document.body.innerHTML =
    '<h2 id="intro">Intro</h2><h3 id="details">Details</h3><h2 id="wrap-up">Wrap up</h2>';
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement
  ) {
    return { top: tops[this.id] ?? 5000 } as DOMRect;
  });
  vi.stubGlobal("innerHeight", 1000);
  wide = false;
  vi.stubGlobal("matchMedia", () => ({
    matches: wide,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  });
  // jsdom has no modal dialog support
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.style.overflow = "";
  window.scrollY = 0;
});

function scrollTo(y: number) {
  act(() => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true, writable: true });
    fireEvent.scroll(window);
  });
}

describe("ContentsSheet", () => {
  it("renders nothing without headings", () => {
    const { container } = render(<ContentsSheet headings={[]} initiallyVisible />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing where the desktop rail shows", () => {
    wide = true;
    const { container } = render(<ContentsSheet headings={headings} initiallyVisible />);
    expect(container).toBeEmptyDOMElement();
  });

  it("closes the sheet and unlocks scroll if the window widens to the rail", () => {
    let onChange = () => {};
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return wide;
      },
      addEventListener: (_: string, cb: () => void) => (onChange = cb),
      removeEventListener: vi.fn(),
    }));
    const { container } = render(<ContentsSheet headings={headings} initiallyVisible />);
    fireEvent.click(screen.getByRole("button", { name: "Contents" }));
    expect(document.documentElement.style.overflow).toBe("hidden");
    wide = true;
    act(() => onChange());
    expect(document.documentElement.style.overflow).toBe("");
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the button only after the reader scrolls down", () => {
    render(<ContentsSheet headings={headings} />);
    expect(screen.queryByRole("button", { name: /Contents/ })).not.toBeInTheDocument();
    scrollTo(800);
    expect(screen.getByRole("button", { name: "Contents" })).toBeInTheDocument();
  });

  it("hides the button once the post body has scrolled away", () => {
    document.body.insertAdjacentHTML("beforeend", '<span data-post-end id="end"></span>');
    tops.end = 1500;
    render(<ContentsSheet headings={headings} />);
    scrollTo(800);
    expect(screen.getByRole("button", { name: "Contents" })).toBeInTheDocument();
    tops.end = 200;
    scrollTo(5000);
    expect(screen.queryByRole("button", { name: /Contents/ })).not.toBeInTheDocument();
  });

  it("names the current section on the button, without its emoji", () => {
    tops = { intro: 100, details: 2000, "wrap-up": 3000 };
    render(<ContentsSheet headings={headings} initiallyVisible />);
    const button = screen.getByRole("button", { name: "Contents, now reading: Intro" });
    expect(button).toHaveTextContent("Intro1/3");
    expect(button).toHaveAttribute("data-track", "Open contents sheet");
  });

  it("opens the sheet, locks page scroll, and closes on a section tap", () => {
    render(<ContentsSheet headings={headings} initiallyVisible />);
    fireEvent.click(screen.getByRole("button", { name: "Contents" }));
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");
    // The floating button hides while the sheet is open
    expect(screen.queryByRole("button", { name: "Contents" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Wrap up" }));
    expect(dialog.open).toBe(false);
    expect(screen.getByRole("button", { name: /Contents/ })).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Contents/ })).toBeInTheDocument();
  });

  it("closes from the close button and from a backdrop tap", () => {
    render(<ContentsSheet headings={headings} initiallyVisible />);
    const dialog = document.querySelector("dialog")!;

    fireEvent.click(screen.getByRole("button", { name: "Contents" }));
    fireEvent.click(screen.getByRole("button", { name: "Close contents", hidden: true }));
    expect(dialog.open).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Contents" }));
    fireEvent.click(dialog);
    expect(dialog.open).toBe(false);
  });
});

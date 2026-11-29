// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Heading } from "@/lib/extract-headings";
import { TableOfContents, tocLabel } from "./table-of-contents";

const headings: Heading[] = [
  { id: "intro", text: "Intro 🚀", level: 2 },
  { id: "details", text: "Details", level: 3 },
  { id: "missing", text: "Missing", level: 2 },
];

/** Viewport top offset of each heading element, by id. */
let tops: Record<string, number>;

beforeEach(() => {
  tops = { intro: 1000, details: 2000 };
  document.body.innerHTML = '<h2 id="intro">Intro 🚀</h2><h3 id="details">Details</h3>';
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement
  ) {
    return { top: tops[this.id] ?? 0 } as DOMRect;
  });
  vi.stubGlobal("innerHeight", 1000);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 0; // already ran, so nothing is pending

  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

function scrollTo(next: Record<string, number>) {
  tops = { ...tops, ...next };
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

const current = () =>
  screen.queryAllByRole("link").filter((a) => a.getAttribute("aria-current") === "location");
const counter = () => screen.queryByText(/of 3$/);

describe("tocLabel", () => {
  it("drops trailing emoji, including variation selectors and skin tones", () => {
    expect(tocLabel("Things I built 🛠️")).toBe("Things I built");
    expect(tocLabel("Mentoring 👩🏽‍🏫")).toBe("Mentoring");
    expect(tocLabel("Plain heading")).toBe("Plain heading");
  });

  it("keeps the text when the heading is only emoji", () => {
    expect(tocLabel("🎉")).toBe("🎉");
  });
});

describe("TableOfContents", () => {
  it("renders nothing without headings", () => {
    const { container } = render(<TableOfContents headings={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders an ordered list of links without trailing emoji", () => {
    render(<TableOfContents headings={headings} />);
    expect(screen.getByRole("navigation", { name: "Table of contents" })).toBeInTheDocument();
    expect(screen.getByRole("list").tagName).toBe("OL");
    expect(screen.getByRole("link", { name: "Intro" })).toHaveAttribute("href", "#intro");
    expect(screen.getAllByTestId("toc-dot")).toHaveLength(3);
    // no connecting line after the last item
    expect(screen.getAllByTestId("toc-line")).toHaveLength(2);
  });

  it("marks nothing current before the first heading", () => {
    render(<TableOfContents headings={headings} />);
    expect(current()).toHaveLength(0);
    expect(counter()).toBeNull();
  });

  it("tracks the last heading above the line and fills in passed sections", () => {
    render(<TableOfContents headings={headings} />);

    scrollTo({ intro: 100 });
    expect(current().map((a) => a.textContent)).toEqual(["Intro"]);
    expect(counter()).toHaveTextContent("Section 1 of 3");

    scrollTo({ intro: -500, details: 300 });
    expect(current().map((a) => a.textContent)).toEqual(["Details"]);
    expect(counter()).toHaveTextContent("Section 2 of 3");
    const [introDot, detailsDot] = screen.getAllByTestId("toc-dot");
    expect(introDot).toHaveClass("bg-brand");
    expect(introDot).not.toHaveClass("ring-4");
    expect(detailsDot).toHaveClass("ring-4");
    expect(screen.getAllByTestId("toc-line")[0]).toHaveClass("bg-brand");
    expect(screen.getAllByTestId("toc-line")[1]).toHaveClass("bg-line");

    // scrolling back above the first heading clears it again
    scrollTo({ intro: 900, details: 1800 });
    expect(current()).toHaveLength(0);
  });

  it("batches scroll events into one update per animation frame", () => {
    const pending: FrameRequestCallback[] = [];
    const raf = vi.fn((cb: FrameRequestCallback) => pending.push(cb));
    vi.stubGlobal("requestAnimationFrame", raf);
    render(<TableOfContents headings={headings} />);

    tops = { intro: 100, details: 2000 };
    act(() => {
      window.dispatchEvent(new Event("scroll"));
      window.dispatchEvent(new Event("scroll"));
    });
    expect(raf).toHaveBeenCalledTimes(1);
    expect(current()).toHaveLength(0);

    act(() => pending.shift()!(0));
    expect(current().map((a) => a.textContent)).toEqual(["Intro"]);
  });

  it("smooth-scrolls to a heading on click and marks it current", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<TableOfContents headings={headings} />);
    fireEvent.click(screen.getByRole("link", { name: "Details" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    expect(current().map((a) => a.textContent)).toEqual(["Details"]);

    // a heading that is not on the page still becomes current
    fireEvent.click(screen.getByRole("link", { name: "Missing" }));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(current().map((a) => a.textContent)).toEqual(["Missing"]);
  });

  it("stops listening to scroll on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<TableOfContents headings={headings} />);
    unmount();
    expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
  });

  it("does not listen to scroll when no heading elements exist", () => {
    document.body.innerHTML = "";
    const add = vi.spyOn(window, "addEventListener");
    render(<TableOfContents headings={headings} />);
    expect(add).not.toHaveBeenCalledWith("scroll", expect.any(Function), expect.anything());
  });
});

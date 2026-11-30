// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { SectionJumpNav } from "./section-jump-nav";

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

const place = (id: string, top: number) => {
  const el = document.createElement("section");
  el.id = id;
  el.getBoundingClientRect = () => ({ top }) as DOMRect;
  document.body.appendChild(el);
};

describe("SectionJumpNav", () => {
  const links = [
    { id: "bio", label: "Bio" },
    { id: "experience", label: "Experience" },
  ];

  it("links to each section", () => {
    render(<SectionJumpNav links={links} />);
    expect(screen.getByRole("link", { name: "Bio" })).toHaveAttribute("href", "#bio");
    expect(screen.getByRole("navigation", { name: "On this page" })).toBeInTheDocument();
  });

  it("marks the section that has scrolled past the reading line", () => {
    place("bio", -500);
    place("experience", 100);
    render(<SectionJumpNav links={links} />);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.getByRole("link", { name: "Experience" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "Bio" })).not.toHaveAttribute("aria-current");
  });

  it("slides the active pill into view without moving focus", () => {
    place("bio", -500);
    place("experience", 100);
    const scrollBy = vi.fn();
    const rect = (left: number, right: number) => ({ left, right, top: 0, bottom: 0 }) as DOMRect;
    const listProto = HTMLUListElement.prototype as HTMLUListElement & { scrollBy: typeof scrollBy };
    const origScrollBy = listProto.scrollBy;
    const origUlRect = HTMLUListElement.prototype.getBoundingClientRect;
    const origARect = HTMLAnchorElement.prototype.getBoundingClientRect;
    listProto.scrollBy = scrollBy;
    Object.defineProperty(HTMLUListElement.prototype, "scrollWidth", { configurable: true, get: () => 600 });
    Object.defineProperty(HTMLUListElement.prototype, "clientWidth", { configurable: true, get: () => 390 });
    HTMLUListElement.prototype.getBoundingClientRect = () => rect(0, 390);
    HTMLAnchorElement.prototype.getBoundingClientRect = function (this: HTMLAnchorElement) {
      return this.getAttribute("href") === "#experience" ? rect(400, 500) : rect(24, 84);
    };
    const before = document.activeElement;
    try {
      render(<SectionJumpNav links={links} />);
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 134 }));
      expect(document.activeElement).toBe(before);
    } finally {
      listProto.scrollBy = origScrollBy;
      HTMLUListElement.prototype.getBoundingClientRect = origUlRect;
      HTMLAnchorElement.prototype.getBoundingClientRect = origARect;
      delete (HTMLUListElement.prototype as unknown as Record<string, unknown>).scrollWidth;
      delete (HTMLUListElement.prototype as unknown as Record<string, unknown>).clientWidth;
    }
  });

  describe("row scrolling", () => {
    const rect = (left: number, right: number) => ({ left, right, top: 0, bottom: 0 }) as DOMRect;
    const proto = HTMLUListElement.prototype as HTMLUListElement & Record<string, unknown>;
    let pillLeft = 0;
    let scrollLeft = 0;
    const scrollBy = vi.fn();
    const scrollTo = vi.fn();
    const origUl = HTMLUListElement.prototype.getBoundingClientRect;
    const origA = HTMLAnchorElement.prototype.getBoundingClientRect;

    const setup = (reduce: boolean) => {
      scrollBy.mockClear();
      scrollTo.mockClear();
      proto.scrollBy = scrollBy;
      proto.scrollTo = scrollTo;
      Object.defineProperty(proto, "scrollWidth", { configurable: true, get: () => 600 });
      Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => 390 });
      Object.defineProperty(proto, "scrollLeft", { configurable: true, get: () => scrollLeft });
      HTMLUListElement.prototype.getBoundingClientRect = () => rect(0, 390);
      HTMLAnchorElement.prototype.getBoundingClientRect = () => rect(pillLeft, pillLeft + 60);
      window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
    };

    afterEach(() => {
      for (const key of ["scrollBy", "scrollTo", "scrollWidth", "clientWidth", "scrollLeft"]) delete proto[key];
      HTMLUListElement.prototype.getBoundingClientRect = origUl;
      HTMLAnchorElement.prototype.getBoundingClientRect = origA;
    });

    it("slides back to the start above the first section, instantly with reduced motion", () => {
      setup(true);
      scrollLeft = 200;
      place("bio", 500);
      place("experience", 900);
      render(<SectionJumpNav links={links} />);
      expect(scrollTo).toHaveBeenCalledWith({ left: 0, behavior: "auto" });
    });

    it("leaves the row alone at the start when it is already there", () => {
      setup(false);
      scrollLeft = 0;
      place("bio", 500);
      render(<SectionJumpNav links={links} />);
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("scrolls left when the active pill is off the left edge", () => {
      setup(false);
      pillLeft = -100;
      place("bio", -500);
      render(<SectionJumpNav links={links} />);
      expect(scrollBy).toHaveBeenCalledWith({ left: -124, behavior: "smooth" });
    });

    it("does nothing when the active pill is already in view", () => {
      setup(false);
      pillLeft = 100;
      place("bio", -500);
      render(<SectionJumpNav links={links} />);
      expect(scrollBy).not.toHaveBeenCalled();
    });
  });
});

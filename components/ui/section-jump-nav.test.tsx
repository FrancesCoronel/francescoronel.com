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
});

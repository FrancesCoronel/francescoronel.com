// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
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
});

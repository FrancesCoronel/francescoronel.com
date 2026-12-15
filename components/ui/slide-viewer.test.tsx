// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SlideViewer, slideFromHash, type ViewerSlide } from "./slide-viewer";

const slides: ViewerSlide[] = [
  { number: 1, image: "/images/talks/demo/01.webp", alt: "Slide 1: Hello" },
  { number: 2, image: "/images/talks/demo/02.webp", alt: "Slide 2: Agenda" },
  { number: 3, alt: "Slide 3", html: <h2>Thanks</h2> },
];

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/talks/demo");
});

const current = () => screen.getByRole("group").getAttribute("aria-label");

describe("slideFromHash", () => {
  it("reads #slide-N within the deck", () => {
    expect(slideFromHash("#slide-2", 3)).toBe(1);
    expect(slideFromHash("#slide-9", 3)).toBeNull();
    expect(slideFromHash("#intro", 3)).toBeNull();
  });
});

describe("SlideViewer", () => {
  it("moves with the buttons and keys, and keeps the slide in the URL", () => {
    render(<SlideViewer title="Demo" slides={slides} />);
    expect(current()).toBe("1 of 3");
    expect(screen.getByRole("button", { name: "Previous slide" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(current()).toBe("2 of 3");
    expect(location.hash).toBe("#slide-2");
    expect(screen.getByRole("img", { name: "Slide 2: Agenda" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(current()).toBe("3 of 3");
    expect(screen.getByRole("heading", { name: "Thanks" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next slide" })).toBeDisabled();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(current()).toBe("1 of 3");
    expect(location.hash).toBe("");
  });

  it("opens the slide named in the URL", () => {
    history.replaceState(null, "", "/talks/demo#slide-3");
    render(<SlideViewer title="Demo" slides={slides} />);
    expect(current()).toBe("3 of 3");
  });

  it("advances on a tap and moves back on a right swipe", () => {
    render(<SlideViewer title="Demo" slides={slides} />);
    const stage = document.querySelector("[data-track]")!;
    fireEvent.click(stage);
    expect(current()).toBe("2 of 3");
    fireEvent.pointerDown(stage, { clientX: 100 });
    fireEvent.pointerUp(stage, { clientX: 220 });
    fireEvent.click(stage);
    expect(current()).toBe("1 of 3");
  });

  it("ignores keys typed into a form field", () => {
    render(
      <>
        <input aria-label="Search" />
        <SlideViewer title="Demo" slides={slides} />
      </>,
    );
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "ArrowRight" });
    expect(current()).toBe("1 of 3");
  });
});

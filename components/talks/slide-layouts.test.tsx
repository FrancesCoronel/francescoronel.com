// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { OldNew, SlideCard, SlideCards, SlideCover, SlideQuote, SlideSection, SlideSplit, SlideStatement, Stat, SlideStats } from "./slide-layouts";

afterEach(cleanup);

describe("slide layouts", () => {
  it("cover shows the photo, title, subtitle and byline, with a smaller title when it's long", () => {
    render(<SlideCover image="/images/talks/demo/cover.webp" alt="A stage" title="A title that is longer than forty characters in all" subtitle="Sub" byline="By me" />);
    expect(screen.getByAltText("A stage")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /longer than forty/ })).toHaveClass("text-[4.5cqw]");
    expect(screen.getByText("Sub")).toBeInTheDocument();
    expect(screen.getByText("By me")).toBeInTheDocument();
  });

  it("split puts a photo next to its content", () => {
    render(
      <SlideSplit image="https://example.com/a.webp" alt="Hallway">
        <p>Hello</p>
      </SlideSplit>,
    );
    expect(screen.getByAltText("Hallway")).toHaveAttribute("src", "https://example.com/a.webp");
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("cover keeps a big title and skips the subtitle and byline it isn't given", () => {
    render(<SlideCover image="/images/talks/demo/cover.webp" alt="A stage" title="Short" />);
    expect(screen.getByRole("heading", { name: "Short" })).toHaveClass("text-[6cqw]");
    expect(screen.queryByText("By me")).toBeNull();
  });

  it("split with a photo but no alt marks the photo decorative", () => {
    const { container } = render(
      <SlideSplit image="https://example.com/b.webp">
        <p>Decor</p>
      </SlideSplit>,
    );
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("cards with no heading fall back to three columns", () => {
    const { container } = render(
      // @ts-expect-error: MDX can pass any string, so an unknown count must still lay out
      <SlideCards columns="9">
        <SlideCard title="Only" />
      </SlideCards>,
    );
    expect(container.querySelector(".grid-cols-3")).not.toBeNull();
    expect(container.querySelector("h2")).toBeNull();
  });

  it("cards show their label and intro", () => {
    render(
      <SlideCards label="Field note" intro="Before the cards" columns="2">
        <SlideCard title="One" />
      </SlideCards>,
    );
    expect(screen.getByText("Field note")).toBeInTheDocument();
    expect(screen.getByText("Before the cards")).toBeInTheDocument();
  });

  it("split without a photo shows only its content", () => {
    const { container } = render(
      <SlideSplit>
        <p>Text only</p>
      </SlideSplit>,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Text only")).toBeInTheDocument();
  });

  it("section, statement and quote show their text", () => {
    render(
      <>
        <SlideSection label="Shift 1 of 5" emoji="🎢" title="Rollercoaster" subtitle="Baseline" />
        <SlideStatement label="Label" sub="Smaller">
          Big
        </SlideStatement>
        <SlideQuote by="Someone">Quoted</SlideQuote>
      </>,
    );
    expect(screen.getByRole("heading", { name: "Rollercoaster" })).toBeInTheDocument();
    expect(screen.getByText("Big")).toBeInTheDocument();
    expect(screen.getByText("Quoted").closest("figure")).toHaveTextContent("Someone");
  });

  it("old vs new shows both defaults and the takeaway", () => {
    render(
      <OldNew old="Wait" next="Go">
        Takeaway
      </OldNew>,
    );
    expect(screen.getByText("Wait")).toBeInTheDocument();
    expect(screen.getByText("Go")).toBeInTheDocument();
    expect(screen.getByText("Takeaway")).toBeInTheDocument();
  });

  it("cards take a column count as a string and fall back to three", () => {
    const { container, rerender } = render(
      <SlideCards title="Cards" columns="5">
        <SlideCard emoji="🌱" title="Touch grass">
          Step away
        </SlideCard>
      </SlideCards>,
    );
    expect(container.querySelector(".grid-cols-5")).not.toBeNull();
    rerender(
      <SlideCards>
        <SlideCard title="Only" />
      </SlideCards>,
    );
    expect(container.querySelector(".grid-cols-3")).not.toBeNull();
  });

  it("stats show the value and label", () => {
    render(
      <SlideStats>
        <Stat value="80x" label="Actual growth" />
      </SlideStats>,
    );
    expect(screen.getByText("80x")).toBeInTheDocument();
    expect(screen.getByText("Actual growth")).toBeInTheDocument();
  });
});

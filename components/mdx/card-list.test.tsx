// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CardList } from "./card-list";

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

const list = (
  <ul>
    <li>First one</li>
    <li>
      Second <em>one</em>
    </li>
    <li>Third one</li>
  </ul>
);

describe("CardList", () => {
  afterEach(cleanup);
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    Element.prototype.scrollIntoView = vi.fn();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });

  it("renders each item as a numbered card with an id", () => {
    const { container } = render(<CardList label="insult">{list}</CardList>);
    const items = container.querySelectorAll("ol > li");
    expect(items).toHaveLength(3);
    expect(items[1].id).toBe("insult-2");
    expect(items[1].textContent).toContain("2");
    expect(items[1].querySelector("em")?.textContent).toBe("one");
  });

  it("copies an item's text", async () => {
    render(<CardList label="insult">{list}</CardList>);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy insult 2" }));
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("Second one");
    expect(screen.getByRole("button", { name: "Copied insult 2" })).toBeTruthy();
  });

  it("highlights a random item", () => {
    const { container } = render(<CardList label="insult">{list}</CardList>);
    fireEvent.click(screen.getByRole("button", { name: /Random insult/ }));
    expect(container.querySelectorAll("li.ring-2")).toHaveLength(1);
  });

  it("copies the page link when Web Share is missing", async () => {
    Object.assign(navigator, { share: undefined });
    render(<CardList>{list}</CardList>);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Share the list/ }));
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href.split("#")[0]);
    expect(screen.getByText("Link copied")).toBeTruthy();
  });

  it("renders children unchanged when there is no list", () => {
    render(<CardList><p>Just text</p></CardList>);
    expect(screen.getByText("Just text").tagName).toBe("P");
  });
});

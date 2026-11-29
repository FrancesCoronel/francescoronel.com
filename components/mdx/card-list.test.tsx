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

  it("clears the copied state after a moment", async () => {
    vi.useFakeTimers();
    try {
      render(<CardList label="insult">{list}</CardList>);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy insult 1" }));
      });
      expect(screen.getByRole("button", { name: "Copied insult 1" })).toBeTruthy();
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy insult 2" }));
      });
      await act(async () => {
        vi.advanceTimersByTime(1500);
      });
      expect(screen.getByRole("button", { name: "Copy insult 1" })).toBeTruthy();
      expect(screen.getByRole("button", { name: "Copy insult 2" })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the copy label when the clipboard refuses", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
    render(<CardList label="insult">{list}</CardList>);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy insult 3" }));
    });
    expect(screen.getByRole("button", { name: "Copy insult 3" })).toBeTruthy();
  });

  it("never picks the same random item twice in a row", () => {
    const spy = vi.spyOn(Math, "random").mockReturnValue(0);
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    try {
      const { container } = render(
        <CardList label="insult">
          <ol>
            <li>One</li>
            {"\n"}
            <li>Two</li>
          </ol>
        </CardList>,
      );
      const button = screen.getByRole("button", { name: /Random insult/ });
      fireEvent.click(button);
      expect(container.querySelector("li.ring-2")?.id).toBe("insult-1");
      fireEvent.click(button);
      expect(container.querySelector("li.ring-2")?.id).toBe("insult-2");
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "center" });
    } finally {
      spy.mockRestore();
    }
  });

  it("uses Web Share when the browser has it", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    render(<CardList>{list}</CardList>);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Share the list/ }));
    });
    expect(share).toHaveBeenCalledWith({ title: document.title, url: window.location.href.split("#")[0] });
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("does nothing when Web Share is cancelled", async () => {
    Object.assign(navigator, { share: vi.fn().mockRejectedValue(new Error("AbortError")) });
    render(<CardList>{list}</CardList>);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Share the list/ }));
    });
    expect(screen.getByText("Share the list")).toBeTruthy();
  });

  it("resets the share label after a moment, and keeps it when copying fails", async () => {
    vi.useFakeTimers();
    try {
      Object.assign(navigator, { share: undefined });
      render(<CardList>{list}</CardList>);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /Share the list/ }));
      });
      expect(screen.getByText("Link copied")).toBeTruthy();
      await act(async () => {
        vi.advanceTimersByTime(1500);
      });
      expect(screen.getByText("Share the list")).toBeTruthy();
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /Share the list/ }));
      });
      expect(screen.getByText("Share the list")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders children unchanged when there is no list", () => {
    render(<CardList><p>Just text</p></CardList>);
    expect(screen.getByText("Just text").tagName).toBe("P");
  });
});

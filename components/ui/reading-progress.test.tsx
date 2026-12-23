// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { EXIT_MS } from "./eggs/use-egg-dismiss";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { ReadingProgress } from "./reading-progress";

afterEach(() => {
  cleanup();
  trackEvent.mockClear();
  vi.useRealTimers();
});

function setPage(scrollY: number, scrollHeight: number, innerHeight = 1000) {
  Object.defineProperty(window, "scrollY", { value: scrollY, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: innerHeight, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: scrollHeight,
    configurable: true,
  });
}

describe("ReadingProgress", () => {
  it("starts at 0% when the page does not scroll", () => {
    setPage(0, 500);
    const { container } = render(<ReadingProgress />);
    const bar = container.firstChild as HTMLElement;
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(bar.style.width).toBe("0%");
  });

  it("tracks scroll position as a percentage of the scrollable height", () => {
    setPage(0, 3000);
    const { container } = render(<ReadingProgress />);
    const bar = container.firstChild as HTMLElement;
    setPage(1000, 3000);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(bar.style.width).toBe("50%");
  });

  it("removes its scroll listener on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<ReadingProgress />);
    unmount();
    expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
    remove.mockRestore();
  });

  it("waves a robot once when someone scrolls to the end, then hides it", () => {
    vi.useFakeTimers();
    setPage(0, 3000);
    render(<ReadingProgress />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    const scrollTo = (y: number) => {
      setPage(y, 3000);
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
    };
    scrollTo(2000);
    expect(screen.getByRole("status")).toHaveTextContent("You read the whole thing");
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "robot", trigger: "post_end" });
    act(() => vi.advanceTimersByTime(4000));
    act(() => vi.advanceTimersByTime(EXIT_MS)); // the exit animation
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    scrollTo(1000);
    scrollTo(2000);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it("does not wave on a page that opens already at the end", () => {
    setPage(2000, 3000);
    render(<ReadingProgress />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("waves as soon as the end of the post body is on screen", () => {
    setPage(0, 5000);
    const end = document.createElement("span");
    end.setAttribute("data-post-end", "");
    document.body.appendChild(end);
    let top = 3000;
    vi.spyOn(end, "getBoundingClientRect").mockImplementation(() => ({ top }) as DOMRect);
    render(<ReadingProgress />);
    setPage(1000, 5000);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    top = 900;
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.getByRole("status")).toHaveTextContent("You read the whole thing");
    end.remove();
  });
});

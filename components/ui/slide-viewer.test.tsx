// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openSlideSync } from "@/lib/slide-sync";
import { SlideViewer, slideFromHash, type ViewerSlide } from "./slide-viewer";

vi.mock("@/lib/slide-sync", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/slide-sync")>();
  return { ...actual, openSlideSync: vi.fn(() => ({ go: vi.fn(), close: vi.fn() })) };
});

const slides: ViewerSlide[] = [
  { number: 1, image: "/images/talks/demo/01.webp", alt: "Slide 1: Hello" },
  { number: 2, image: "/images/talks/demo/02.webp", alt: "Slide 2: Agenda" },
  { number: 3, alt: "Slide 3", html: <h2>Thanks</h2> },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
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
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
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

describe("SlideViewer full screen", () => {
  function mockFullscreen(fail = false) {
    let current: Element | null = null;
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => current });
    const change = (el: Element | null) => {
      current = el;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    HTMLElement.prototype.requestFullscreen = vi.fn(async function (this: HTMLElement) {
      if (fail) throw new Error("not allowed");
      change(this);
    });
    document.exitFullscreen = vi.fn(async () => change(null));
  }

  it("presents full screen, where Space, Home and End move too, and exits", async () => {
    mockFullscreen();
    render(<SlideViewer title="Demo" slides={slides} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Present full screen" })));
    expect(screen.getByRole("button", { name: "Exit full screen" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: " " });
    expect(current()).toBe("2 of 3");
    fireEvent.keyDown(window, { key: "End" });
    expect(current()).toBe("3 of 3");
    fireEvent.keyDown(window, { key: "Home" });
    expect(current()).toBe("1 of 3");

    await act(async () => fireEvent.keyDown(window, { key: "F" }));
    expect(screen.getByRole("button", { name: "Present full screen" })).toBeInTheDocument();
  });

  it("leaves Space, Home and End to the page when not full screen", () => {
    render(<SlideViewer title="Demo" slides={slides} />);
    for (const key of [" ", "End", "Home", "x"]) fireEvent.keyDown(window, { key });
    expect(current()).toBe("1 of 3");
  });

  it("stays inline when the browser refuses full screen", async () => {
    mockFullscreen(true);
    render(<SlideViewer title="Demo" slides={slides} />);
    await act(async () => fireEvent.keyDown(window, { key: "f" }));
    expect(screen.getByRole("button", { name: "Present full screen" })).toBeInTheDocument();
  });
});

describe("SlideViewer details", () => {
  it("skips shortcuts with modifier keys", () => {
    render(<SlideViewer title="Demo" slides={slides} />);
    fireEvent.keyDown(window, { key: "ArrowRight", metaKey: true });
    expect(current()).toBe("1 of 3");
  });

  it("jumps and scrolls to a slide linked on the page", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    render(<SlideViewer title="Demo" slides={slides} />);
    act(() => {
      history.replaceState(null, "", "#slide-2");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(current()).toBe("2 of 3");
    expect(scroll).toHaveBeenCalled();
    act(() => {
      history.replaceState(null, "", "#notes");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(current()).toBe("2 of 3");
  });

  it("shows pictures from hosts next/image can't optimize as plain images", () => {
    render(<SlideViewer title="Demo" slides={[{ number: 1, image: "https://example.com/1.png", alt: "Slide 1: Hi" }]} />);
    expect(screen.getByRole("img", { name: "Slide 1: Hi" })).toHaveAttribute("src", "https://example.com/1.png");
    expect(screen.getByRole("button", { name: "Next slide" })).toBeDisabled();
  });

  it("treats a short drag as a tap, and a lone pointer up as nothing", () => {
    render(<SlideViewer title="Demo" slides={slides} />);
    const stage = document.querySelector("[data-track]")!;
    fireEvent.pointerUp(stage, { clientX: 300 });
    fireEvent.pointerDown(stage, { clientX: 100 });
    fireEvent.pointerUp(stage, { clientX: 110 });
    fireEvent.click(stage);
    expect(current()).toBe("2 of 3");
    fireEvent.pointerDown(stage, { clientX: 300 });
    fireEvent.pointerUp(stage, { clientX: 100 });
    expect(current()).toBe("3 of 3");
  });
});

describe("SlideViewer presenter view", () => {
  const sync = () => vi.mocked(openSlideSync).mock.results.at(-1)!.value as { go: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> };

  it("has no presenter view without a slug", () => {
    vi.mocked(openSlideSync).mockClear();
    render(<SlideViewer title="Demo" slides={slides} />);
    fireEvent.keyDown(window, { key: "p" });
    expect(screen.queryByRole("button", { name: "Open presenter view" })).toBeNull();
    expect(openSlideSync).not.toHaveBeenCalled();
  });

  it("opens the presenter view on the current slide with the button or P", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<SlideViewer title="Demo" slides={slides} slug="demo" />);
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    fireEvent.click(screen.getByRole("button", { name: "Open presenter view" }));
    expect(open).toHaveBeenLastCalledWith("/talks/demo/presenter#slide-2", "presenter-demo", "popup,width=1280,height=800");
    fireEvent.keyDown(window, { key: "P" });
    expect(open).toHaveBeenCalledTimes(2);
  });

  it("tells the presenter view when it moves, and follows it", () => {
    render(<SlideViewer title="Demo" slides={slides} slug="demo" />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(sync().go).toHaveBeenLastCalledWith(1);
    act(() => {
      history.replaceState(null, "", "#slide-3");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(sync().go).toHaveBeenLastCalledWith(2);

    const follow = vi.mocked(openSlideSync).mock.calls.at(-1)![1];
    const where = vi.mocked(openSlideSync).mock.calls.at(-1)![2];
    act(() => follow(0));
    expect(current()).toBe("1 of 3");
    expect(location.hash).toBe("");
    expect(where()).toBe(0);
    expect(sync().go).toHaveBeenCalledTimes(2);
    cleanup();
    expect(sync().close).toHaveBeenCalled();
  });
});

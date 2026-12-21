// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openSlideSync } from "@/lib/slide-sync";
import { NOTE_SIZES, PresenterView, type PresenterSlide } from "./presenter-view";

vi.mock("@/lib/slide-sync", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/slide-sync")>();
  return { ...actual, openSlideSync: vi.fn(() => ({ go: vi.fn(), close: vi.fn() })) };
});

const slides: PresenterSlide[] = [
  { number: 1, image: "/images/talks/demo/01.webp", alt: "Slide 1: Hello", notes: "Welcome everyone" },
  { number: 2, image: "/images/talks/demo/02.webp", alt: "Slide 2: Agenda" },
  { number: 3, alt: "Slide 3", html: <h2>Thanks</h2>, notes: "Questions?" },
];

const counter = () => screen.getByText(/\/ 3$/).textContent;
const timer = () => screen.getByRole("timer").textContent;
const syncFor = () => vi.mocked(openSlideSync).mock.results.at(-1)!.value as { go: ReturnType<typeof vi.fn> };
const followFor = () => vi.mocked(openSlideSync).mock.calls.at(-1)![1];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  vi.setSystemTime(new Date("2026-12-16T17:00:00"));
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.mocked(openSlideSync).mockClear();
  history.replaceState(null, "", "/talks/demo/presenter");
});

describe("PresenterView", () => {
  it("shows the slide, the next one and the notes, and moves both windows", () => {
    render(<PresenterView slug="demo" title="Demo" slides={slides} />);
    expect(counter()).toBe("Slide 1 / 3");
    expect(screen.getByText("Welcome everyone")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go to next slide, Slide 2: Agenda" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "PageDown" });
    expect(counter()).toBe("Slide 2 / 3");
    expect(screen.getByText("No notes for this slide.")).toBeInTheDocument();
    expect(syncFor().go).toHaveBeenLastCalledWith(1);
    expect(location.hash).toBe("#slide-2");

    fireEvent.click(screen.getByRole("button", { name: "Go to next slide, Slide 3" }));
    expect(screen.getByText("End of the deck")).toBeInTheDocument();
    expect(screen.getByText("Questions?")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Home" });
    expect(counter()).toBe("Slide 1 / 3");
    fireEvent.keyDown(window, { key: "End" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(counter()).toBe("Slide 2 / 3");
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(counter()).toBe("Slide 2 / 3");
  });

  it("opens on the slide in the URL and follows the deck player", () => {
    history.replaceState(null, "", "/talks/demo/presenter#slide-3");
    render(<PresenterView slug="demo" title="Demo" slides={slides} />);
    expect(counter()).toBe("Slide 3 / 3");
    act(() => followFor()(0));
    expect(counter()).toBe("Slide 1 / 3");
    expect(openSlideSync).toHaveBeenCalledWith("demo", expect.any(Function), expect.any(Function));
    expect(vi.mocked(openSlideSync).mock.calls.at(-1)![2]()).toBe(0);
  });

  it("starts the timer on the first move, and pauses, resumes and resets it", () => {
    render(<PresenterView slug="demo" title="Demo" slides={slides} />);
    expect(timer()).toBe("0:00");
    fireEvent.keyDown(window, { key: " " });
    act(() => vi.advanceTimersByTime(65_000));
    expect(timer()).toBe("1:05");

    fireEvent.click(screen.getByRole("button", { name: "Pause timer" }));
    act(() => vi.advanceTimersByTime(30_000));
    expect(timer()).toBe("1:05");
    fireEvent.click(screen.getByRole("button", { name: "Start timer" }));
    act(() => vi.advanceTimersByTime(5_000));
    expect(timer()).toBe("1:10");

    fireEvent.click(screen.getByRole("button", { name: "Reset timer" }));
    expect(timer()).toBe("0:00");
    expect(screen.getByLabelText("Time of day").textContent).toMatch(/5:01/);
  });

  it("resizes the notes and remembers the size", () => {
    render(<PresenterView slug="demo" title="Demo" slides={slides} />);
    const notes = screen.getByText("Welcome everyone");
    for (let i = 0; i < NOTE_SIZES.length; i++) fireEvent.click(screen.getByRole("button", { name: "Bigger notes" }));
    expect(notes).toHaveClass("text-4xl");
    expect(screen.getByRole("button", { name: "Bigger notes" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Smaller notes" }));
    expect(notes).toHaveClass("text-3xl");
    fireEvent.click(screen.getByRole("button", { name: "Bigger notes" }));
    expect(localStorage.getItem("presenter-note-size")).toBe(String(NOTE_SIZES.length - 1));
    cleanup();

    localStorage.setItem("presenter-note-size", "0");
    render(<PresenterView slug="demo" title="Demo" slides={slides} />);
    expect(screen.getByText("Welcome everyone")).toHaveClass("text-base");
    expect(screen.getByRole("button", { name: "Smaller notes" })).toBeDisabled();
  });

  it("ignores modifier keys, form fields and other keys", () => {
    render(
      <>
        <input aria-label="Search" />
        <PresenterView slug="demo" title="Demo" slides={slides} />
      </>,
    );
    fireEvent.keyDown(window, { key: "ArrowRight", metaKey: true });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "x" });
    expect(counter()).toBe("Slide 1 / 3");
  });

  it("opens the slides window on the current slide", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<PresenterView slug="demo" title="Demo" slides={slides} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("button", { name: "Open the slides window" }));
    expect(open).toHaveBeenCalledWith("/talks/demo#slide-2", "slides-demo");
  });
});

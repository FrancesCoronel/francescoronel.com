// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RightNow } from "./right-now";

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("RightNow", () => {
  it("renders steady placeholders on the server", () => {
    const html = renderToStaticMarkup(<RightNow />);
    expect(html).toContain("Based in the Bay Area");
    expect(html).toContain("Corgi mom to Luna and Sueño");
    expect(html).toContain("Growing two navel orange trees");
  });

  it("shows Frances's local time and what the pups are doing, and refreshes each minute", () => {
    vi.setSystemTime(new Date("2026-12-11T18:59:30Z")); // 10:59 AM Pacific
    render(<RightNow className="mt-6" />);
    const list = screen.getByRole("list", { name: "Right now" });
    expect(list).toHaveClass("mt-6");
    expect(list).toHaveTextContent("10:59 AM in the Bay Area");
    expect(list).toHaveTextContent("Luna and Sueño are supervising me");
    expect(list).toHaveTextContent("Working toward PADI Divemaster");
    act(() => vi.advanceTimersByTime(60_000));
    expect(list).toHaveTextContent("11:00 AM in the Bay Area");
  });

  it("keeps only the clock chips when compact", () => {
    vi.setSystemTime(new Date("2026-07-28T19:00:00Z"));
    render(<RightNow compact />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText("Growing two navel orange trees")).toBeNull();
  });

  it("turns the Divemaster chip into the scuba bubbles button", () => {
    render(<RightNow />);
    const chip = screen.getByRole("button", { name: "Working toward PADI Divemaster. Blow bubbles" });
    fireEvent.click(chip);
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain("Blub blub");
  });

  it("turns the orange trees chip into the orange tree button", () => {
    render(<RightNow />);
    fireEvent.click(screen.getByRole("button", { name: "Growing two navel orange trees. Grow an orange" }));
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain("1 of 5 oranges");
  });

  it("turns the pups chip into a hello from Luna and Sueño", () => {
    vi.setSystemTime(new Date("2026-12-11T18:59:30Z")); // 10:59 AM Pacific
    render(<RightNow compact />);
    fireEvent.click(screen.getByRole("button", { name: "Luna and Sueño are supervising me. Say hi" }));
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain("Luna and Sueño say hi");
  });

  it("turns the time chip into the sky clock button, at any hour", () => {
    vi.setSystemTime(new Date("2026-12-12T21:52:00Z")); // 1:52 PM Pacific
    render(<RightNow compact />);
    fireEvent.click(screen.getByRole("button", { name: "1:52 PM in the Bay Area. Show the sky" }));
    expect(screen.getByTestId("sky-clock")).toHaveTextContent("☀️");
    cleanup();
    vi.setSystemTime(new Date("2026-12-13T02:00:00Z")); // 6:00 PM Pacific
    render(<RightNow compact />);
    expect(screen.getByRole("button", { name: "6:00 PM in the Bay Area. Show the sky" })).toHaveTextContent("🌇");
    cleanup();
    vi.setSystemTime(new Date("2026-12-13T07:00:00Z")); // 11:00 PM Pacific
    render(<RightNow compact />);
    expect(screen.getByRole("button", { name: "11:00 PM in the Bay Area. Show the sky" })).toHaveTextContent("🌙");
  });

  it("keeps the sky open when the clock ticks over to the next minute", () => {
    vi.setSystemTime(new Date("2026-12-12T21:52:00Z"));
    render(<RightNow compact />);
    act(() => vi.advanceTimersByTime(58_000));
    fireEvent.click(screen.getByRole("button", { name: "1:52 PM in the Bay Area. Show the sky" }));
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getByRole("button", { name: "1:53 PM in the Bay Area. Show the sky" })).toBeInTheDocument();
    expect(screen.getByTestId("sky-clock")).toBeInTheDocument();
  });
});

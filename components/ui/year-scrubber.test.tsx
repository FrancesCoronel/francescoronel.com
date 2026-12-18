// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { YearScrubber, countYears, postYear } from "./year-scrubber";

afterEach(cleanup);

describe("postYear and countYears", () => {
  it("reads the year from the date string and counts posts in listed order", () => {
    expect(postYear("2013-01-01")).toBe("2013");
    expect(
      countYears([{ date: "2026-03-01" }, { date: "2026-01-09" }, { date: "2019-12-31" }, { date: "2013-01-01" }])
    ).toEqual([
      { year: "2026", count: 2 },
      { year: "2019", count: 1 },
      { year: "2013", count: 1 },
    ]);
  });
});

describe("YearScrubber", () => {
  const years = [
    { year: "2026", count: 2 },
    { year: "2019", count: 1 },
  ];

  it("labels each year with its post count, marks the active one and tracks taps", async () => {
    const onJump = vi.fn();
    render(<YearScrubber years={years} activeYear="2019" onJump={onJump} />);
    expect(screen.getByRole("navigation", { name: "Jump to year" })).toBeInTheDocument();
    const y2019 = screen.getByRole("button", { name: "2019, 1 post" });
    expect(y2019).toHaveAttribute("aria-current", "true");
    expect(y2019).toHaveAttribute("data-track", "Jump to 2019");
    const y2026 = screen.getByRole("button", { name: "2026, 2 posts" });
    expect(y2026).not.toHaveAttribute("aria-current");
    await userEvent.setup().click(y2026);
    expect(onJump).toHaveBeenCalledWith("2026");
  });

  it("hides itself when there is only one year", () => {
    const { container } = render(<YearScrubber years={[years[0]]} activeYear="2026" onJump={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

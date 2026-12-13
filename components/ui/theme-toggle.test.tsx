// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeToggle } from "./theme-toggle";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ trackEvent }));

const theme = vi.hoisted(() => ({
  current: "light" as string | undefined,
  system: "light" as string | undefined,
  setTheme: vi.fn(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: theme.current, systemTheme: theme.system, setTheme: theme.setTheme }),
}));

afterEach(() => {
  cleanup();
  theme.setTheme.mockClear();
  trackEvent.mockClear();
  vi.useRealTimers();
});

describe("ThemeToggle", () => {
  it("renders a neutral placeholder before mounting", () => {
    const out = renderToStaticMarkup(<ThemeToggle />);
    expect(out).toContain('aria-label="Toggle theme"');
  });

  it("switches from light to dark", () => {
    // Daytime, so the late-night bedtime note doesn't fire on night-time CI runs
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 14, 0));
    theme.current = "light";
    theme.system = "light";
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(theme.setTheme).toHaveBeenCalledWith("dark");
    expect(trackEvent).toHaveBeenLastCalledWith("theme_change", { theme: "dark" });
  });

  it("switches from dark to light and shows the sun icon", () => {
    theme.current = "dark";
    theme.system = "dark";
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Switch to light mode" });
    expect(button.querySelector("path")?.getAttribute("d")).toMatch(/^M12 3v1/);
    fireEvent.click(button);
    expect(theme.setTheme).toHaveBeenCalledWith("light");
    expect(trackEvent).toHaveBeenLastCalledWith("theme_change", { theme: "light" });
  });

  it("shows the sun when the device is dark and nothing is saved", () => {
    theme.current = "dark";
    theme.system = "dark";
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
  });

  it("goes back to following the device when the choice matches it", () => {
    theme.current = "dark";
    theme.system = "light";
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(theme.setTheme).toHaveBeenCalledWith("system");
    expect(trackEvent).toHaveBeenLastCalledWith("theme_change", { theme: "light" });
  });

  it("sends night owls to bed when they switch to dark mode late, for a few seconds", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 23, 30));
    theme.current = "light";
    theme.system = "light";
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(screen.getByRole("status")).toHaveTextContent("Night owl? My corgi Luna's asleep, but stay as long as you like 🌙");
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "bedtime", trigger: "theme_toggle" });
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("also counts the small hours as late, but not the daytime or a switch to light", () => {
    vi.useFakeTimers();
    theme.current = "light";
    theme.system = "light";
    vi.setSystemTime(new Date(2026, 11, 12, 3, 0));
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(screen.getByRole("status")).toBeInTheDocument();
    cleanup();

    vi.setSystemTime(new Date(2026, 11, 12, 14, 0));
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(screen.queryByRole("status")).toBeNull();
    cleanup();

    vi.setSystemTime(new Date(2026, 11, 12, 23, 30));
    theme.current = "dark";
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the note at any hour with ?bedtime in the URL, for previews", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 14, 0));
    window.history.pushState({}, "", "/?bedtime");
    theme.current = "light";
    theme.system = "light";
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(screen.getByRole("status")).toBeInTheDocument();
    window.history.pushState({}, "", "/");
  });
});

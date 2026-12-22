// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

import { HolaGreeting } from "./hola-greeting";

afterEach(() => {
  cleanup();
  trackEvent.mockClear();
});

describe("HolaGreeting", () => {
  it("greets in English first", () => {
    render(<h1><HolaGreeting /></h1>);
    expect(screen.getByRole("heading")).toHaveTextContent("Hi, I'm Frances! 👋🏽");
  });

  it("flips to Spanish and back when the wave is pressed", () => {
    render(<h1><HolaGreeting /></h1>);
    fireEvent.click(screen.getByRole("button", { name: "Switch the greeting to Spanish" }));
    expect(screen.getByRole("heading")).toHaveTextContent("¡Hola, soy Frances! 👋🏽");
    expect(screen.getByText("¡Hola, soy")).toHaveAttribute("lang", "es");
    expect(trackEvent).toHaveBeenCalledWith("easter_egg", { name: "hola", trigger: "hero_wave" });
    fireEvent.click(screen.getByRole("button", { name: "Switch the greeting to English" }));
    expect(screen.getByRole("heading")).toHaveTextContent("Hi, I'm Frances! 👋🏽");
  });
});

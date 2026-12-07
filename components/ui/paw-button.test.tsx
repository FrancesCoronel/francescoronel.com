// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PawButton } from "./paw-button";
import { CORGI_EVENT } from "./easter-eggs";

afterEach(cleanup);

describe("PawButton", () => {
  it("credits the corgis and calls them over when pressed", () => {
    const onParade = vi.fn();
    window.addEventListener(CORGI_EVENT, onParade);
    render(<PawButton />);
    fireEvent.click(screen.getByRole("button", { name: "Supervised by Luna and Sueño" }));
    expect(onParade).toHaveBeenCalledTimes(1);
    window.removeEventListener(CORGI_EVENT, onParade);
  });
});

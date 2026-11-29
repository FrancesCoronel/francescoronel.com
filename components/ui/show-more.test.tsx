// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ShowMore } from "./show-more";

afterEach(cleanup);

describe("ShowMore", () => {
  it("keeps the content in the page but hidden until opened", () => {
    render(
      <ShowMore count={3} noun="roles">
        <p>Older role</p>
      </ShowMore>,
    );
    const button = screen.getByRole("button", { name: /Show 3 earlier roles/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Older role").closest("[hidden]")).not.toBeNull();

    fireEvent.click(button);
    expect(screen.getByRole("button", { name: /Show fewer roles/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Older role").closest("[hidden]")).toBeNull();
  });
});

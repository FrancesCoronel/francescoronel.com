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

  it("says more instead of earlier, and uses the singular for one item", () => {
    render(
      <ShowMore count={1} noun="programs" one="program" earlier={false}>
        <p>Bootcamp</p>
      </ShowMore>,
    );
    expect(screen.getByRole("button", { name: /Show 1 more program$/ })).toBeInTheDocument();
  });

  it("renders nothing when there is nothing to hide", () => {
    const { container } = render(
      <ShowMore count={0} noun="skills">
        <p>Nothing</p>
      </ShowMore>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

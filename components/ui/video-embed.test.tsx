// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { VideoEmbed } from "./video-embed";

const props = {
  youtubeId: "3Qyd9cIuULA",
  title: "My talk",
  poster: "/images/speaking/github-universe-2026.jpeg",
  posterAlt: "Frances on stage",
};

afterEach(cleanup);

describe("VideoEmbed", () => {
  it("shows only the poster until play is pressed", () => {
    const { container } = render(<VideoEmbed {...props} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByRole("button", { name: "Play video: My talk" })).toBeTruthy();
    expect(screen.getByAltText("Frances on stage")).toBeTruthy();
  });

  it("swaps in the YouTube player, autoplaying, on press", () => {
    const { container } = render(<VideoEmbed {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Play video: My talk" }));
    const frame = container.querySelector("iframe");
    expect(frame?.getAttribute("src")).toBe("https://www.youtube.com/embed/3Qyd9cIuULA?autoplay=1&rel=0");
    expect(frame?.getAttribute("title")).toBe("My talk");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

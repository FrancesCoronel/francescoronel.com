// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { getCachedLinkPreview } from "@/lib/link-previews";
import { LinkPreview } from "./link-preview";

vi.mock("@/lib/link-previews", () => ({ getCachedLinkPreview: vi.fn() }));

afterEach(cleanup);

const URL_ = "https://www.example.com/article";

function cached(value: ReturnType<typeof getCachedLinkPreview>) {
  vi.mocked(getCachedLinkPreview).mockReturnValue(value);
}

describe("LinkPreview", () => {
  it("renders a rich card from the cached preview", () => {
    cached({
      title: "Tom & Jerry <3",
      description: "A classic cartoon",
      image: "https://img.example.com/og.png",
      siteName: "Example News",
    });
    const { container } = render(<LinkPreview url={URL_} />);

    expect(getCachedLinkPreview).toHaveBeenCalledWith(URL_);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", URL_);
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Tom & Jerry <3")).toBeInTheDocument();
    expect(screen.getByText("A classic cartoon")).toBeInTheDocument();
    expect(screen.getByText("Example News")).toBeInTheDocument();
    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect(container.querySelector("img")).toHaveAttribute("src", "https://img.example.com/og.png");
  });

  it("omits the image and description when the preview has none", () => {
    cached({ title: "Only Title", description: "", image: null, siteName: "example.com" });
    const { container } = render(<LinkPreview url={URL_} />);
    expect(screen.getByText("Only Title")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });

  it("is a plain link when the page has no preview", () => {
    cached(null);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<LinkPreview url={URL_} />);
    const link = screen.getByRole("link");
    expect(link).toHaveTextContent(URL_);
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("is a plain link, with a warning, when the URL isn't cached yet", () => {
    cached(undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<LinkPreview url={URL_} />);
    expect(screen.getByRole("link")).toHaveTextContent(URL_);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("npm run links:refresh"));
    warn.mockRestore();
  });
});

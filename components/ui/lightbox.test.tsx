// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { trackEvent } from "@/lib/analytics";
import { Lightbox } from "./lightbox";
import { ZoomableImage } from "./zoomable-image";

/* eslint-disable @next/next/no-img-element */
function Gallery() {
  return (
    <Lightbox className="prose">
      <p>Intro text</p>
      <img src="https://example.com/one.png" alt="First photo" />
      <a href="/elsewhere">
        <img src="https://example.com/linked.png" alt="Linked photo" />
      </a>
      <img src="https://example.com/two.png" alt="Second photo" />
      <img src="https://example.com/three.png" alt="" />
    </Lightbox>
  );
}
/* eslint-enable @next/next/no-img-element */

function viewerImage() {
  return screen.getByRole("dialog", { name: "Image viewer" }).querySelector("img")!;
}

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

// The viewer loads on the first tap (next/dynamic). Open it once up front so
// every test below gets it right away, as a visitor does from their second tap on.
beforeAll(async () => {
  render(<Gallery />);
  fireEvent.click(screen.getByAltText("First photo"));
  await screen.findByRole("dialog", { name: "Image viewer" });
  cleanup();
});

afterEach(() => {
  cleanup();
  vi.mocked(trackEvent).mockClear();
  vi.unstubAllGlobals();
});

/** One finger from (x1, y1) to (x2, y2), then the click the browser sends after it */
function swipe(target: Element, [x1, y1]: [number, number], [x2, y2]: [number, number], { pointerType = "touch", pointerId = 1 } = {}) {
  fireEvent.pointerDown(target, { pointerType, pointerId, clientX: x1, clientY: y1 });
  fireEvent.pointerMove(target, { pointerType, pointerId, clientX: (x1 + x2) / 2, clientY: (y1 + y2) / 2 });
  fireEvent.pointerMove(target, { pointerType, pointerId, clientX: x2, clientY: y2 });
  fireEvent.pointerUp(target, { pointerType, pointerId, clientX: x2, clientY: y2 });
  fireEvent.click(target);
}

function reduceMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
}

describe("Lightbox", () => {
  it("wraps children in a container and marks only unlinked images as zoomable", () => {
    const { container } = render(<Gallery />);
    expect(container.firstElementChild).toHaveClass("prose");
    expect(screen.getByAltText("First photo").style.cursor).toBe("zoom-in");
    expect(screen.getByAltText("Linked photo").style.cursor).toBe("");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ignores clicks on text and linked images", async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    await user.click(screen.getByText("Intro text"));
    fireEvent.click(screen.getByAltText("Linked photo"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the clicked image with a counter and caption, and locks scroll", async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    await user.click(screen.getByAltText("Second photo"));

    expect(viewerImage()).toHaveAttribute("src", "https://example.com/two.png");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getAllByText("Second photo")).toHaveLength(1);
    expect(document.body.style.overflow).toBe("hidden");

    // Clicking the enlarged image itself keeps the viewer open
    await user.click(viewerImage());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("cycles through images with the buttons and arrow keys, wrapping at the ends", async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    await user.click(screen.getByAltText("First photo"));
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous image" }));
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    expect(viewerImage()).toHaveAttribute("alt", "");

    await user.click(screen.getByRole("button", { name: "Next image" }));
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("First photo");

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    await user.keyboard("a");
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
  });

  it("closes with Escape, the close button and the backdrop", async () => {
    const user = userEvent.setup();
    render(<Gallery />);

    await user.click(screen.getByAltText("First photo"));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");

    await user.click(screen.getByAltText("First photo"));
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByAltText("First photo"));
    await user.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("toggles between fitted and full size from the image or the button, and resets on navigation", async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    await user.click(screen.getByAltText("First photo"));

    const toggle = screen.getByRole("button", { name: "Full size" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(viewerImage()).toHaveClass("max-w-[90vw]", "cursor-zoom-in");

    // Tapping the image shows it at full size and hides the caption that would cover it
    await user.click(viewerImage());
    expect(viewerImage()).toHaveClass("max-w-none", "cursor-zoom-out");
    expect(screen.getByRole("button", { name: "Fit to screen" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("First photo");

    await user.click(screen.getByRole("button", { name: "Fit to screen" }));
    expect(viewerImage()).toHaveClass("max-w-[90vw]");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Moving to another image always starts fitted
    await user.click(screen.getByRole("button", { name: "Full size" }));
    await user.click(screen.getByRole("button", { name: "Next image" }));
    expect(viewerImage()).toHaveClass("max-w-[90vw]");
    await user.click(viewerImage());
    await user.click(screen.getByRole("button", { name: "Previous image" }));
    expect(viewerImage()).toHaveClass("max-w-[90vw]");
  });

  it("shows the full-size file of a ZoomableImage and opens only one viewer", async () => {
    const user = userEvent.setup();
    render(
      <Lightbox>
        <ZoomableImage src="https://example.com/full.png" alt="Screenshot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://example.com/thumb.png" alt="Screenshot" />
        </ZoomableImage>
      </Lightbox>
    );
    await user.click(screen.getByAltText("Screenshot"));

    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(viewerImage()).toHaveAttribute("src", "https://example.com/full.png");
  });

  it("prefers the srcset candidate the browser picked over the plain src", async () => {
    const user = userEvent.setup();
    render(
      <Lightbox>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://example.com/small.png" alt="Responsive" />
      </Lightbox>
    );
    const img = screen.getByAltText("Responsive");
    Object.defineProperty(img, "currentSrc", { value: "https://example.com/large.png" });
    await user.click(img);
    expect(viewerImage()).toHaveAttribute("src", "https://example.com/large.png");
  });

  it("hides navigation, counter and caption for a single image without alt text", async () => {
    const user = userEvent.setup();
    render(
      <Lightbox>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src="https://example.com/solo.png" data-testid="solo" />
      </Lightbox>
    );
    await user.click(screen.getByTestId("solo"));
    expect(viewerImage()).toHaveAttribute("src", "https://example.com/solo.png");
    expect(viewerImage()).toHaveAttribute("alt", "");
    expect(screen.queryByRole("button", { name: "Next image" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous image" })).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ \/ \d+/)).not.toBeInTheDocument();
  });

  it("opens one viewer, not two, for images wrapped in ZoomableImage (as MDX renders them)", async () => {
    const user = userEvent.setup();
    render(
      <Lightbox>
        {/* eslint-disable @next/next/no-img-element */}
        <ZoomableImage src="https://example.com/one.png" alt="First photo">
          <img src="https://example.com/one.png" alt="First photo" />
        </ZoomableImage>
        <ZoomableImage src="https://example.com/two.png" alt="Second photo">
          <img src="https://example.com/two.png" alt="Second photo" />
        </ZoomableImage>
        {/* eslint-enable @next/next/no-img-element */}
      </Lightbox>
    );

    await user.click(screen.getByAltText("Second photo"));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Keyboard: Enter or Space on the focusable wrapper opens the same carousel
    screen.getByRole("button", { name: "Zoom: First photo" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    screen.getByRole("button", { name: "Zoom: Second photo" }).focus();
    await user.keyboard(" ");
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
  });

  it("ignores Enter on links and on elements without an image", async () => {
    const user = userEvent.setup();
    render(
      <Lightbox>
        <a href="#x">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://example.com/linked.png" alt="Linked photo" />
        </a>
        <button type="button">Plain button</button>
      </Lightbox>
    );
    screen.getByRole("link").focus();
    await user.keyboard("{Enter}");
    screen.getByRole("button", { name: "Plain button" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  describe("swipes", () => {
    it("moves to the next photo on a swipe left and back on a swipe right, without zooming", async () => {
      const user = userEvent.setup();
      render(<Gallery />);
      await user.click(screen.getByAltText("First photo"));

      swipe(viewerImage(), [300, 200], [150, 210]);
      expect(screen.getByText("2 / 3")).toBeInTheDocument();
      expect(viewerImage()).toHaveClass("max-w-[90vw]");
      expect(trackEvent).toHaveBeenCalledWith("photo_swipe", { action: "next" });

      swipe(viewerImage(), [100, 200], [260, 190]);
      swipe(viewerImage(), [100, 200], [260, 190]);
      expect(screen.getByText("3 / 3")).toBeInTheDocument();
      expect(trackEvent).toHaveBeenLastCalledWith("photo_swipe", { action: "previous" });
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("closes on a swipe down, even from the backdrop", async () => {
      const user = userEvent.setup();
      render(<Gallery />);
      await user.click(screen.getByAltText("First photo"));
      swipe(viewerImage(), [200, 100], [205, 260]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trackEvent).toHaveBeenCalledWith("photo_swipe", { action: "close" });
    });

    it("follows the finger, then snaps back when the swipe is too short", async () => {
      const user = userEvent.setup();
      render(<Gallery />);
      await user.click(screen.getByAltText("First photo"));
      const img = viewerImage();

      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 1, clientX: 200, clientY: 200 });
      fireEvent.pointerMove(img, { pointerType: "touch", pointerId: 1, clientX: 170, clientY: 202 });
      expect(viewerImage().style.transform).toContain("translate3d(-30px, 0px, 0px)");
      fireEvent.pointerUp(img, { pointerType: "touch", pointerId: 1, clientX: 170, clientY: 202 });
      fireEvent.click(img);

      expect(screen.getByText("1 / 3")).toBeInTheDocument();
      expect(viewerImage().style.transition).toContain("transform");
      fireEvent.transitionEnd(viewerImage());
      expect(viewerImage().style.transform).toBe("");
      fireEvent.transitionEnd(viewerImage()); // a stray second one changes nothing
      expect(viewerImage().style.transform).toBe("");
      // The click after a swipe neither zooms nor closes
      expect(viewerImage()).toHaveClass("max-w-[90vw]");
      expect(trackEvent).not.toHaveBeenCalledWith("photo_swipe", expect.anything());

      // Pulling down dims the backdrop
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 200 });
      fireEvent.pointerMove(img, { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 260 });
      expect(screen.getByRole("dialog").style.backgroundColor).not.toBe("");
      fireEvent.pointerCancel(img, { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 400 });
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("keeps a tap a tap, ignores the mouse, a zoomed photo and a second finger", async () => {
      const user = userEvent.setup();
      render(<Gallery />);
      await user.click(screen.getByAltText("First photo"));

      swipe(viewerImage(), [300, 200], [100, 200], { pointerType: "mouse" });
      expect(screen.getByText("1 / 3")).toBeInTheDocument();
      // That mouse "swipe" ended in a plain click on the photo, which zooms it
      expect(viewerImage()).toHaveClass("max-w-none");

      // Zoomed photos pan with the finger instead (the browser cancels the pointer, no click follows)
      const zoomed = viewerImage();
      fireEvent.pointerDown(zoomed, { pointerType: "touch", pointerId: 9, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(zoomed, { pointerType: "touch", pointerId: 9, clientX: 100, clientY: 200 });
      fireEvent.pointerUp(zoomed, { pointerType: "touch", pointerId: 9, clientX: 100, clientY: 200 });
      expect(screen.getByText("1 / 3")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Fit to screen" }));

      // A second finger turns it into a pinch
      const img = viewerImage();
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(img, { pointerType: "touch", pointerId: 1, clientX: 250, clientY: 200 });
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 2, clientX: 100, clientY: 200 });
      fireEvent.pointerUp(img, { pointerType: "touch", pointerId: 1, clientX: 100, clientY: 200 });
      expect(screen.getByText("1 / 3")).toBeInTheDocument();
      // ...also before the first finger has moved
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 4, clientX: 300, clientY: 200 });
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 5, clientX: 100, clientY: 200 });
      expect(viewerImage().style.transform).toBe("");

      // A finger that barely moves is a tap: it zooms like a click
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 3, clientX: 200, clientY: 200 });
      fireEvent.pointerMove(img, { pointerType: "touch", pointerId: 3, clientX: 203, clientY: 202 });
      fireEvent.pointerUp(img, { pointerType: "touch", pointerId: 3, clientX: 203, clientY: 202 });
      fireEvent.click(img);
      expect(viewerImage()).toHaveClass("max-w-none");
    });

    it("with reduced motion, changes photos on release without moving them", async () => {
      reduceMotion(true);
      const user = userEvent.setup();
      render(<Gallery />);
      await user.click(screen.getByAltText("First photo"));
      const img = viewerImage();

      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(img, { pointerType: "touch", pointerId: 1, clientX: 150, clientY: 200 });
      expect(viewerImage().style.transform).toBe("");
      fireEvent.pointerUp(img, { pointerType: "touch", pointerId: 1, clientX: 150, clientY: 200 });
      expect(screen.getByText("2 / 3")).toBeInTheDocument();
      expect(viewerImage().style.transform).toBe("");
    });

    it("still zooms on the next tap when no click followed the swipe", async () => {
      const user = userEvent.setup();
      render(<Gallery />);
      await user.click(screen.getByAltText("First photo"));
      const img = viewerImage();
      fireEvent.pointerDown(img, { pointerType: "touch", pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(img, { pointerType: "touch", pointerId: 1, clientX: 100, clientY: 200 });
      fireEvent.pointerUp(img, { pointerType: "touch", pointerId: 1, clientX: 100, clientY: 200 });
      expect(screen.getByText("2 / 3")).toBeInTheDocument();

      fireEvent.pointerDown(viewerImage(), { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 200 });
      fireEvent.pointerUp(viewerImage(), { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 200 });
      fireEvent.click(viewerImage());
      expect(viewerImage()).toHaveClass("max-w-none");
    });

    it("doesn't move between photos when there's only one", async () => {
      const user = userEvent.setup();
      render(
        <Lightbox>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://example.com/solo.png" alt="Solo" />
        </Lightbox>
      );
      await user.click(screen.getByAltText("Solo"));
      swipe(viewerImage(), [300, 200], [100, 200]);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(trackEvent).not.toHaveBeenCalled();
    });
  });
});

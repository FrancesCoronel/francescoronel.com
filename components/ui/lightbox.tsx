"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { PhotoViewerImage } from "./photo-viewer";

// The viewer loads on the first tap on a photo, not with every post
const PhotoViewer = dynamic(() => import("./photo-viewer"), { ssr: false });

interface LightboxState {
  images: PhotoViewerImage[];
  index: number;
}

/**
 * The best source for the viewer: the full-size file a ZoomableImage wrapper names, else the
 * candidate the browser picked from srcset, else the plain src.
 */
function viewerSrc(el: HTMLImageElement): string {
  const wrapper = el.closest<HTMLElement>("[data-zoom-src]");
  return wrapper?.dataset.zoomSrc || el.currentSrc || el.src;
}

export function Lightbox({ children, className }: { children: React.ReactNode; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [lb, setLb] = useState<LightboxState | null>(null);

  // Collect all images and open at the clicked index
  const open = useCallback((clicked: HTMLImageElement) => {
    // Only called from the container's own click and keydown listeners, so the ref is set
    // and the clicked image is one of these
    const imgs = Array.from(containerRef.current!.querySelectorAll("img")).filter(
      (el) => !el.closest("a") // skip linked images that should navigate
    );
    const images = imgs.map((el) => ({ src: viewerSrc(el), alt: el.alt || "" }));
    setLb({ images, index: imgs.indexOf(clicked) });
  }, []);

  // Event delegation — one listener on the container
  useEffect(() => {
    const el = containerRef.current!;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const img = target.closest("img");
      if (!img || img.closest("a")) return;
      e.preventDefault();
      // MDX images are also wrapped in ZoomableImage, whose own single-image
      // viewer would open underneath this one. React listens at the root, so
      // stopping the native event here keeps it to one viewer.
      e.stopPropagation();
      open(img);
    };
    // Keyboard users reach images through ZoomableImage's focusable wrapper:
    // open the same carousel for them instead of the single-image viewer
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = e.target as HTMLElement;
      if (target.closest("a")) return;
      const img = target.querySelector("img");
      if (!img) return;
      e.preventDefault();
      e.stopPropagation();
      open(img);
    };
    el.addEventListener("click", handler);
    el.addEventListener("keydown", keyHandler);
    // Add cursor pointer to all non-linked images
    el.querySelectorAll("img").forEach((img) => {
      if (!img.closest("a")) img.style.cursor = "zoom-in";
    });
    return () => {
      el.removeEventListener("click", handler);
      el.removeEventListener("keydown", keyHandler);
    };
  }, [open]);

  const close = useCallback(() => setLb(null), []);

  return (
    <>
      <div ref={containerRef} className={className}>
        {children}
      </div>

      {lb && <PhotoViewer images={lb.images} index={lb.index} onClose={close} />}
    </>
  );
}

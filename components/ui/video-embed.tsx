"use client";

import Image from "next/image";
import { useState } from "react";

interface VideoEmbedProps {
  /** YouTube video id, e.g. "3Qyd9cIuULA" */
  youtubeId: string;
  /** Video title, read out for the button and the player */
  title: string;
  /** Local poster image, so nothing loads from YouTube until a visitor presses play */
  poster: string;
  posterAlt?: string;
  /** Passed to next/image */
  sizes?: string;
  className?: string;
}

/**
 * A YouTube video that shows a poster with a play button and swaps in the
 * player only when pressed, so the page doesn't pay for YouTube's ~1 MB of
 * scripts on load.
 */
export function VideoEmbed({ youtubeId, title, poster, posterAlt = "", sizes = "100vw", className = "" }: VideoEmbedProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-xl bg-navy-900 ${className}`}>
      {playing ? (
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-horchata-700 dark:focus-visible:ring-accent-light"
        >
          <Image src={poster} alt={posterAlt} fill sizes={sizes} className="object-cover" />
          <span className="absolute inset-0 bg-navy-950/25 transition-colors group-hover:bg-navy-950/10" aria-hidden="true" />
          <span
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-horchata-700 text-white shadow-lg transition-transform group-hover:scale-110 motion-reduce:transition-none dark:bg-accent-light dark:text-navy-950"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7" fill="currentColor">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

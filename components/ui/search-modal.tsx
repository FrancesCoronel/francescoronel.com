"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";

// The overlay's code loads on the first open, not with every page
const SearchOverlay = dynamic(() => import("./search-overlay"), { ssr: false });

export function SearchModal() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Track if we're in the browser
  useEffect(() => {
    setMounted(true);
  }, []);

  // Cmd+K / Ctrl+K to open
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer rounded-full p-2 text-navy-600 transition-colors hover:bg-horchata-100 hover:text-navy-700 dark:text-horchata-400 dark:hover:bg-navy-700 dark:hover:text-horchata-200"
        aria-label="Search (⌘K)"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </button>

      {/* Portal the overlay to document.body so it escapes the nav stacking context */}
      {mounted && open && createPortal(
        <SearchOverlay onClose={close} />,
        document.body
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";

/** Copies the code block it sits in, and says so for a moment. */
export function CopyCodeButton({ language }: { language?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const code = ref.current
      ?.closest("[data-code-block]")
      ?.querySelector("code");
    if (!code) return;
    // textContent keeps the newlines between lines exactly as written.
    // rehype-pretty-code puts a space in empty lines so they keep their
    // height; take it back out.
    const text = (code.textContent ?? "")
      .replace(/\n$/, "")
      .split("\n")
      .map((line) => (line === " " ? "" : line))
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    if (!copied) trackEvent("code_copy", { language: language ?? "plaintext" });
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={copy}
        aria-label="Copy code"
        className="code-block-copy"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {copied ? (
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V6a2 2 0 0 1 2-2h8" strokeLinecap="round" />
            </>
          )}
        </svg>
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
      <span className="sr-only" role="status">
        {copied ? "Code copied" : ""}
      </span>
    </>
  );
}

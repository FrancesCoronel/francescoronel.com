import type { ReactNode } from "react";

/**
 * The screen reader message for an Easter egg. Screen readers only announce
 * changes to a live region that was already on the page, so render this all
 * the time next to the egg's button and pass the message only while the egg
 * is showing. The visible bubble then stays `aria-hidden`, so the words aren't
 * read twice.
 */
export function EggStatus({ children }: { children?: ReactNode }) {
  return (
    <span role="status" className="sr-only">
      {children}
    </span>
  );
}

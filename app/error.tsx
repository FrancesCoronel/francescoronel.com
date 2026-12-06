"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    void reportError(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-horchata-600 dark:text-horchata-500">
        Something went wrong
      </p>
      <h1 className="mt-2 text-3xl font-bold text-navy-900 dark:text-horchata-100">
        That Didn&apos;t Load
      </h1>
      <p className="mt-3 max-w-sm text-navy-600 dark:text-white/60">
        Something broke on my end. Try again, and if it keeps happening, let me know.
      </p>
      <button
        onClick={reset}
        className="mt-6 rounded-xl bg-horchata-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-horchata-800 dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover"
      >
        Try again
      </button>
    </div>
  );
}

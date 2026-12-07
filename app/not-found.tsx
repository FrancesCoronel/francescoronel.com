import Link from "next/link";
import { TrackNotFound } from "@/components/ui/track-not-found";
import { Corgi } from "@/components/ui/corgi";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <TrackNotFound />
      <Corgi className="mb-4 h-24 w-auto" />
      <h1 className="text-6xl font-bold text-navy-900 dark:text-horchata-100">
        404
      </h1>
      <p className="mt-4 max-w-xl text-lg text-navy-600 dark:text-white/70">
        Luna sniffed everywhere and couldn&apos;t find this page. Maybe it
        moved, or the URL has a typo.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-horchata-700 px-6 py-3 text-sm font-medium text-white hover:bg-horchata-800 dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover"
      >
        Go Home
      </Link>
    </div>
  );
}

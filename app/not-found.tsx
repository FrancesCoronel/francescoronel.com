import Image from "next/image";
import Link from "next/link";
import { TrackNotFound } from "@/components/ui/track-not-found";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <TrackNotFound />
      <Image
        src="/images/eggs/pups-sploot.webp"
        alt="Luna and Sueño, Frances's two corgis, lying flat on the floor"
        width={640}
        height={355}
        sizes="224px"
        priority
        className="mt-6 mb-4 h-auto w-56"
      />
      <h1 className="text-6xl font-bold text-navy-900 dark:text-horchata-100">
        404
      </h1>
      <p className="mt-4 text-lg text-navy-600 dark:text-white/70">
        This page doesn&apos;t exist. Maybe it was moved or you typed the URL
        wrong?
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

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllTalks, getTalk } from "@/lib/talks";
import { buildMetadata } from "@/lib/metadata";
import { PresenterView } from "@/components/ui/presenter-view";
import { buildViewerSlides } from "../viewer-slides";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllTalks().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const talk = getTalk(slug);
  if (!talk) return {};
  return buildMetadata({
    title: `${talk.title} (presenter view)`,
    description: `Speaker notes, timer and next slide for "${talk.title}".`,
    path: `/talks/${slug}/presenter`,
    robots: { index: false, follow: false },
  });
}

/** The speaker's own screen for a deck: opened from the player's Presenter button (or P), kept out of search. */
export default async function PresenterPage({ params }: PageProps) {
  const { slug } = await params;
  const talk = getTalk(slug);
  if (!talk) notFound();

  const viewerSlides = await buildViewerSlides(talk);
  const slides = viewerSlides.map((s, i) => ({ ...s, ...(talk.slides[i].notes ? { notes: talk.slides[i].notes } : {}) }));

  return <PresenterView slug={slug} title={talk.title} slides={slides} />;
}

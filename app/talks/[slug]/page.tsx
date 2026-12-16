import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { getAllTalks, getTalk, slideTextParts, type Talk } from "@/lib/talks";
import { getPost } from "@/lib/content";
import { buildMetadata, siteConfig } from "@/lib/metadata";
import { canOptimize, formatDate } from "@/lib/utils";
import { sanitizeMdxContent } from "@/lib/sanitize-mdx";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { ButtonLink } from "@/components/ui/button";
import { SlideViewer, type ViewerSlide } from "@/components/ui/slide-viewer";
import { NewsletterCTA } from "@/components/sections/newsletter-cta";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { BreadcrumbJsonLd } from "@/components/layout/json-ld";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllTalks().map(({ slug }) => ({ slug }));
}

function describe(talk: Talk): string {
  if (talk.excerpt) return talk.excerpt;
  const where = [talk.event, formatDate(talk.date)].filter(Boolean).join(", ");
  return `Slides from Frances Coronel's talk "${talk.title}" (${where}).`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const talk = getTalk(slug);
  if (!talk) return {};
  return buildMetadata({
    title: `${talk.title} (slides)`,
    description: describe(talk),
    path: `/talks/${slug}`,
    ...(talk.cover ? { ogImage: talk.cover } : {}),
  });
}

/** First line of a slide's text, for its alt text. */
function slideAlt(text: string, number: number, title: string): string {
  const first = text.split("\n").map((l) => l.trim()).find(Boolean);
  return first ? `Slide ${number}: ${first.slice(0, 140)}` : `Slide ${number} of ${title}`;
}

async function renderHtmlSlide(mdx: string) {
  try {
    const { content } = await compileMDX({
      source: sanitizeMdxContent(mdx),
      components: mdxComponents,
      options: { mdxOptions: { remarkPlugins: [remarkGfm] } },
    });
    return content;
  } catch {
    return <p className="whitespace-pre-wrap">{mdx}</p>;
  }
}

/** One line of slide text, with its URLs as links. */
function Linked({ line }: { line: string }) {
  return (
    <>
      {slideTextParts(line).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            className="text-horchata-700 underline underline-offset-2 hover:text-horchata-800 dark:text-horchata-400"
          >
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

/** A slide's words: its first line (the slide title) in bold, then one line per paragraph or list item. */
function SlideText({ text }: { text: string }) {
  const [heading, ...rest] = text.split("\n");
  return (
    <div className="mt-2 space-y-1 text-sm text-ink">
      <p className="font-semibold">
        <Linked line={heading} />
      </p>
      {rest.map((line, i) => (
        <p key={i} className="break-words">
          <Linked line={line} />
        </p>
      ))}
    </div>
  );
}

/** Speaker notes: one paragraph per line, with links. */
function SlideNotes({ notes }: { notes: string }) {
  return (
    <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm text-ink-muted">
      {notes.split("\n").map((line, i) => (
        <p key={i} className="break-words">
          <Linked line={line} />
        </p>
      ))}
    </div>
  );
}

export default async function TalkPage({ params }: PageProps) {
  const { slug } = await params;
  const talk = getTalk(slug);
  if (!talk) notFound();

  const viewerSlides: ViewerSlide[] = await Promise.all(
    talk.slides.map(async (s) => ({
      number: s.number,
      alt: slideAlt(s.text, s.number, talk.title),
      ...(s.image ? { image: s.image } : {}),
      ...(s.mdx ? { html: await renderHtmlSlide(s.mdx) } : {}),
    })),
  );
  const post = talk.post ? getPost(talk.post) : null;
  const meta = [talk.event, talk.location, formatDate(talk.date)].filter(Boolean).join(" · ");

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteConfig.siteUrl },
          { name: "Slides", url: `${siteConfig.siteUrl}/talks` },
          { name: talk.title, url: `${siteConfig.siteUrl}/talks/${slug}` },
        ]}
      />
      <PageHeader
        label="Slides"
        heading={<>{talk.title} 🎞️</>}
        description={talk.excerpt || meta}
        actions={
          post || talk.video ? (
            <>
              {post && (
                <ButtonLink href={`/posts/${post.slug}`} size="lg">
                  Read the write-up
                </ButtonLink>
              )}
              {talk.video && (
                <ButtonLink href={talk.video} variant="secondary" size="lg">
                  Watch the talk
                </ButtonLink>
              )}
            </>
          ) : undefined
        }
      >
        {talk.excerpt && <p className="mt-4 text-sm text-ink-muted">{meta}</p>}
      </PageHeader>

      <section className="border-y border-horchata-200 bg-horchata-100 py-10 md:py-14 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-4 sm:px-6">
          <SlideViewer title={talk.title} slides={viewerSlides} />
          <p className="mt-3 hidden text-center text-sm text-ink-muted md:block">
            Use the arrow keys to move, or press F to present full screen.
          </p>
        </div>
      </section>

      <section className="bg-horchata-50 py-16 md:py-20 dark:bg-navy-900">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Deck" title="All Slides 🗂️" />
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {talk.slides.map((s) => (
              <li key={s.number} className="overflow-hidden rounded-2xl border border-line bg-surface-raised">
                <a href={`#slide-${s.number}`} className="block" aria-label={`Show slide ${s.number}`}>
                  {s.image ? (
                    <div className="relative aspect-video bg-white">
                      {canOptimize(s.image) ? (
                        <Image src={s.image} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-contain" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
                      )}
                    </div>
                  ) : (
                    <div className="flex aspect-video items-center justify-center bg-white p-4 text-center text-sm font-bold text-navy-900">
                      {s.text.split("\n")[0]}
                    </div>
                  )}
                </a>
                <div className="p-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-ink-muted">Slide {s.number}</p>
                  {s.text && <SlideText text={s.text} />}
                  {s.notes && <SlideNotes notes={s.notes} />}
                </div>
              </li>
            ))}
          </ol>
          {talk.originalUrl && (
            <p className="mt-10 text-sm text-ink-muted">
              Originally shared on{" "}
              <a href={talk.originalUrl} className="text-horchata-700 underline hover:text-horchata-800 dark:text-horchata-400">
                {new URL(talk.originalUrl).hostname.replace(/^www\./, "")}
              </a>
              .
            </p>
          )}
        </div>
      </section>

      <NewsletterCTA />
      <ConnectCTA variant="invite" />
    </>
  );
}

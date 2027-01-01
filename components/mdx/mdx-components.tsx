import Image from "next/image";
import Link from "next/link";
import { canOptimize } from "@/lib/utils";

function SafeTweet({ id }: { id: string }) {
  return (
    <a
      href={`https://twitter.com/i/status/${id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-horchata-600 hover:text-horchata-800 underline dark:text-accent-light dark:hover:text-horchata-200"
    >
      View on X/Twitter ↗
    </a>
  );
}
import { ZoomableImage } from "@/components/ui/zoomable-image";
import { LinkPreview } from "@/components/ui/link-preview";
import {
  extractInstagramId,
  extractSpotifyEmbed,
  extractTweetId,
  extractYouTubeId,
  isExternalHref,
} from "@/lib/link-previews";
import type { MDXComponents } from "mdx/types";
import { CardList } from "./card-list";
import { CodeBlock } from "./code-block";

function normalizeUrl(url: string): string {
  if (url.startsWith("//")) return `https:${url}`;
  return url;
}

function MdxImage({
  src,
  alt,
  title,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  if (!src || typeof src !== "string") return null;

  const normalized = normalizeUrl(src);

  // Use next/image only for hosts we've configured
  const image = canOptimize(normalized) ? (
    <ZoomableImage src={normalized} alt={alt || ""} className="my-6 block">
      <Image
        src={normalized}
        alt={alt || ""}
        width={800}
        height={450}
        sizes="(max-width: 768px) 100vw, 800px"
        className="rounded-lg"
        {...(props as Record<string, unknown>)}
      />
    </ZoomableImage>
  ) : (
    // Regular img tag for everything else (external hosts, local paths, etc.)
    /* eslint-disable @next/next/no-img-element */
    <ZoomableImage src={normalized} alt={alt || ""} className="my-6 block">
      <img
        src={normalized}
        alt={alt || ""}
        className="max-w-full rounded-lg"
        loading="lazy"
      />
    </ZoomableImage>
  );

  // A Markdown title (![alt](src "Caption")) becomes a visible caption.
  // Alt text describes the image for screen readers; the caption adds context for everyone.
  if (!title) return image;
  return (
    <figure className="my-6">
      {image}
      <figcaption className="-mt-3 text-center text-sm text-ink-muted">
        {title}
      </figcaption>
    </figure>
  );
}

function MdxLink({
  href,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  if (!href) return <span {...props}>{children}</span>;

  const isNaked = children === href;
  const isExternal = isExternalHref(href);

  if (isNaked && isExternal) {
    // Twitter/X embed
    const tweetId = extractTweetId(href);
    if (tweetId) {
      return (
        <span className="not-prose my-6 flex justify-center">
          <SafeTweet id={tweetId} />
        </span>
      );
    }

    // YouTube embed
    const youtubeId = extractYouTubeId(href);
    if (youtubeId) {
      return (
        <span className="not-prose my-6 flex justify-center">
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}`}
            className="aspect-video w-full max-w-2xl rounded-xl"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </span>
      );
    }

    // Instagram embed
    const instagramId = extractInstagramId(href);
    if (instagramId) {
      return (
        <span className="not-prose my-6 flex justify-center">
          <iframe
            src={`https://www.instagram.com/p/${instagramId}/embed/`}
            width="400"
            height="505"
            className="rounded-xl"
            scrolling="no"
            loading="lazy"
          />
        </span>
      );
    }

    // Spotify episode or show player
    const spotify = extractSpotifyEmbed(href);
    if (spotify) {
      return (
        <span className="not-prose my-6 flex justify-center">
          <iframe
            src={`https://open.spotify.com/embed/${spotify.kind}/${spotify.id}`}
            title={`Spotify ${spotify.kind} player`}
            className="w-full max-w-2xl rounded-xl"
            height={spotify.kind === "episode" ? 152 : 352}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </span>
      );
    }

    // Generic OG preview card for news articles, blog posts, etc.
    return (
      <span className="not-prose my-6 flex justify-center">
        <LinkPreview url={href} />
      </span>
    );
  }

  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-horchata-800 underline decoration-horchata-300 dark:decoration-horchata-300 underline-offset-2 transition-colors hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
        {...props}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className="text-horchata-800 underline decoration-horchata-300 dark:decoration-horchata-300 underline-offset-2 transition-colors hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
      {...props}
    >
      {children}
    </Link>
  );
}

function LinkedInEmbed({ shareId, url }: { shareId: string; url: string }) {
  return (
    <span className="not-prose my-6 flex flex-col items-center gap-2">
      <iframe
        src={`https://www.linkedin.com/embed/feed/update/urn:li:share:${shareId}`}
        className="w-full max-w-lg rounded-xl"
        height="399"
        frameBorder={0}
        allowFullScreen
        title="Embedded LinkedIn post"
        loading="lazy"
      />
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm text-horchata-700 underline decoration-horchata-300 dark:decoration-horchata-300 underline-offset-2 hover:text-horchata-900 dark:text-horchata-400 dark:hover:text-horchata-200"
      >
        View on LinkedIn →
      </a>
    </span>
  );
}

function Callout({
  children,
  type = "info",
}: {
  children: React.ReactNode;
  type?: "info" | "warning" | "tip";
}) {
  const styles = {
    info: "border-info bg-info-soft",
    warning: "border-warning bg-warning-soft",
    tip: "border-success bg-success-soft",
  };

  return (
    <div className={`my-6 rounded-lg border-l-4 p-4 ${styles[type]}`}>
      {children}
    </div>
  );
}

/**
 * A grid of screenshots or photos. Put each image on its own line with a
 * blank line between them, so each one becomes its own tile:
 *
 *   <Gallery label="Job board pages">
 *
 *   ![Alt text](/images/a.jpg)
 *
 *   ![Alt text](/images/b.jpg)
 *
 *   </Gallery>
 *
 * Tiles crop to the top of the image at 4:3 so tall full-page captures line
 * up; tapping one opens the whole image.
 */
function Gallery({
  children,
  label,
}: {
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="not-prose my-6 grid gap-4 sm:grid-cols-2 [&_.group]:my-0 [&_.group]:block [&_.group]:overflow-hidden [&_.group]:rounded-lg [&_.group]:border [&_.group]:border-line [&_.group_img]:aspect-[4/3] [&_.group_img]:w-full [&_.group_img]:object-cover [&_.group_img]:object-top [&>p]:my-0"
    >
      {children}
    </div>
  );
}

/**
 * Desktop and phone screenshots of the same page, side by side at the same
 * height on every screen size. Alternate them, desktop first, each on its own
 * line with a blank line between:
 *
 *   <DeviceShots label="Pricing page">
 *
 *   ![Alt text for desktop](/images/pricing-desktop.jpg)
 *
 *   ![Alt text for phone](/images/pricing-phone.jpg)
 *
 *   </DeviceShots>
 *
 * Every two images make a row. Desktop tiles are square and phone tiles 6:13,
 * cropped from the top; tapping one opens the whole image.
 */
function DeviceShots({
  children,
  label,
}: {
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="not-prose my-6 grid grid-cols-[13fr_6fr] gap-3 sm:gap-4 [&_.group]:my-0 [&_.group]:overflow-hidden [&_.group]:rounded-lg [&_.group]:border [&_.group]:border-line [&_.group_img]:h-full [&_.group_img]:w-full [&_.group_img]:rounded-none [&_.group_img]:object-cover [&_.group_img]:object-top [&>*]:my-0 [&>*:nth-child(odd)_.group]:aspect-square [&>*:nth-child(even)_.group]:aspect-[6/13] [&>.group:nth-child(odd)]:aspect-square [&>.group:nth-child(even)]:aspect-[6/13]"
    >
      {children}
    </div>
  );
}

function MdxParagraph({
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  // When a paragraph's only child is a naked external link, MdxLink renders it
  // as a block embed (tweet, youtube, instagram, spotify, or OG card). Those contain
  // block-level elements which are invalid inside <p>, causing hydration errors.
  // Detect this case by inspecting the child element's type + props directly
  // (children are unrendered React elements at this point, not rendered HTML).
  const child =
    Array.isArray(children) && children.length === 1 ? children[0] : children;
  // A captioned image renders a <figure>, which is also invalid inside <p>.
  if (
    child &&
    typeof child === "object" &&
    "type" in child &&
    child.type === MdxImage &&
    child.props?.title
  ) {
    return <div {...props}>{children}</div>;
  }
  if (
    child &&
    typeof child === "object" &&
    "type" in child &&
    child.type === MdxLink
  ) {
    const href = child.props?.href as string | undefined;
    const linkText = child.props?.children;
    const isNaked = linkText === href;
    const isExternal =
      typeof href === "string" &&
      (href.startsWith("http") || href.startsWith("//"));
    if (isNaked && isExternal) {
      return <div {...props}>{children}</div>;
    }
  }
  return <p {...props}>{children}</p>;
}

export const mdxComponents: MDXComponents = {
  CardList,
  img: MdxImage,
  a: MdxLink,
  p: MdxParagraph,
  Callout,
  DeviceShots,
  Gallery,
  Image: MdxImage,
  Tweet: SafeTweet,
  LinkedInEmbed,
  pre: CodeBlock,
  h1: ({ children, ...props }) => (
    <h1
      className="mt-8 mb-4 text-2xl font-bold tracking-tight text-navy-900 dark:text-horchata-100"
      {...props}
    >
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2
      className="mt-8 mb-3 text-xl font-bold text-navy-900 dark:text-horchata-100"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3
      className="mt-6 mb-2 text-lg font-semibold text-navy-800 dark:text-horchata-200"
      {...props}
    >
      {children}
    </h3>
  ),
  h4: ({ children, ...props }) => (
    <h4
      className="mt-4 mb-2 text-base font-semibold text-navy-700 dark:text-horchata-300"
      {...props}
    >
      {children}
    </h4>
  ),
};

import Image from "next/image";
import Link from "next/link";
import { formatDate, canOptimize, formatSlugLabel } from "@/lib/utils";
import { EmojiTile } from "./emoji-tile";
import type { BlogPost } from "@/lib/types";

interface BlogCardProps {
  post: BlogPost;
  categoryImages?: Record<string, string>;
  hideReadingTime?: boolean;
  basePath?: string;
  /** Category slugs to leave off the card, e.g. the one a section is already named after. */
  hideCategories?: string[];
}

export function BlogCard({ post, categoryImages, hideReadingTime, basePath = "/blog", hideCategories }: BlogCardProps) {
  const categories = hideCategories?.length
    ? post.categories.filter((cat) => !hideCategories.includes(cat))
    : post.categories;
  return (
    <article className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised transition-shadow shadow-card hover:shadow-card-hover">
      <Link
        href={`${basePath}/${encodeURIComponent(post.slug)}`}
        className="absolute inset-0 z-10"
        aria-label={post.title}
      />
      {post.cardEmoji && !post.cardImage ? (
        <div className="h-36 overflow-hidden sm:h-48">
          <EmojiTile emoji={post.cardEmoji} />
        </div>
      ) : (post.cardImage || post.featuredImage) && (() => {
        // cardImage is a photo or low-text picture from the post body; featuredImage
        // stays the post's hero and share image
        const imgSrc = (post.cardImage || post.featuredImage)!;
        // Card images are often portraits; keep faces in frame
        const position = post.cardImage ? "object-[50%_25%]" : "";
        return (
          <div className="overflow-hidden">
            {canOptimize(imgSrc) ? (
              <Image
                src={imgSrc}
                alt={post.title}
                width={600}
                height={340}
                // Cards are full width on phones, two across from sm, three from lg
                // (container 1200px minus padding and gaps). Without this, every card
                // fetched the 1200px 2x image.
                sizes="(min-width: 1024px) 368px, (min-width: 640px) 50vw, calc(100vw - 48px)"
                className={`h-36 w-full object-cover ${position} transition-transform duration-300 group-hover:scale-105 sm:h-48`}
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={imgSrc}
                alt={post.title}
                loading="lazy"
                decoding="async"
                className={`h-36 w-full object-cover ${position} transition-transform duration-300 group-hover:scale-105 sm:h-48`}
              />
            )}
          </div>
        );
      })()}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-col gap-0.5 text-xs text-navy-600 sm:flex-row sm:items-center sm:gap-3 dark:text-white/60">
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          {!hideReadingTime && parseInt(post.readingTime) > 1 && (
            <>
              <span className="hidden sm:inline">&middot;</span>
              <span>{post.readingTime}</span>
            </>
          )}
        </div>
        <h3 className="mb-2 break-words text-base font-bold leading-snug text-navy-900 group-hover:text-horchata-700 sm:text-lg dark:text-white dark:group-hover:text-white/80">
          {post.title}
        </h3>
        <p className="line-clamp-2 break-words text-sm text-navy-600 dark:text-white/70">
          {post.excerpt}
        </p>
        {categories.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-3">
            {categories.map((cat) => (
              <span
                key={cat}
                className="flex items-center gap-1.5 rounded-full bg-horchata-100 px-3 py-1 text-xs font-medium text-horchata-800 dark:bg-navy-700 dark:text-white/70"
              >
                {formatSlugLabel(cat)}
                {categoryImages?.[cat] && (
                  <img
                    src={categoryImages[cat]}
                    alt=""
                    className="-my-0.5 h-4 w-4 object-contain"
                    aria-hidden="true"
                    fetchPriority="low"
                  />
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

import { getCachedLinkPreview } from "@/lib/link-previews";

/**
 * A preview card for a bare URL in a post, from the committed cache
 * (content/link-previews.json), so rendering never touches the network.
 * A URL the cache doesn't have yet, or one with no preview, is a plain link.
 */
export function LinkPreview({ url }: { url: string }) {
  const og = getCachedLinkPreview(url);
  if (og === undefined) {
    console.warn(`No cached link preview for ${url}. Run \`npm run links:refresh\`.`);
  }

  const linkClass =
    "text-horchata-800 underline decoration-horchata-300 underline-offset-2 transition-colors hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200";

  if (!og) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {url}
      </a>
    );
  }

  const hostname = new URL(url).hostname.replace(/^www\./, "");
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex w-full max-w-xl overflow-hidden rounded-xl border border-horchata-200 bg-white no-underline transition-shadow shadow-card hover:shadow-card-hover dark:border-navy-700 dark:bg-navy-800"
    >
      {og.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={og.image}
          alt=""
          className="w-32 shrink-0 object-cover sm:w-40"
        />
      )}
      <div className="flex min-w-0 flex-col justify-center gap-1 p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-horchata-600 dark:text-accent-light">
          {og.siteName}
        </span>
        <p className="truncate text-sm font-semibold text-navy-900 dark:text-horchata-100">
          {og.title}
        </p>
        {og.description && (
          <p className="line-clamp-2 text-xs text-navy-600 dark:text-navy-300">
            {og.description}
          </p>
        )}
        <span className="mt-1 truncate text-xs text-navy-600 dark:text-horchata-400">
          {hostname}
        </span>
      </div>
    </a>
  );
}

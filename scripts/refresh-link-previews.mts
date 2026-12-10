/**
 * Keeps content/link-previews.json in step with the bare URLs in posts.
 *
 *   npm run links:refresh            fetch previews for URLs not cached yet, drop unused ones
 *   npm run links:refresh -- --all   refetch every URL (pages change their titles and images)
 *   npm run links:refresh -- --check list missing URLs and exit 1, without any network calls
 *
 * Only the <head> of each page is downloaded (see fetchLinkPreview), and
 * non-HTML links are skipped without reading their body.
 */
import fs from "node:fs";
import path from "node:path";
import { getPost, getPostSlugs } from "@/lib/content";
import { collectPreviewUrls, fetchLinkPreview, type LinkPreviewCache } from "@/lib/link-previews";

const CACHE_PATH = path.join(process.cwd(), "content/link-previews.json");
const CONCURRENCY = 8;

async function postUrls(): Promise<string[]> {
  const urls = new Set<string>();
  for (const slug of getPostSlugs()) {
    const post = getPost(slug);
    if (!post?.content) continue;
    for (const url of await collectPreviewUrls(post.content)) urls.add(url);
  }
  return [...urls].sort();
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const cache: LinkPreviewCache = JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
  const urls = await postUrls();
  const missing = urls.filter((url) => !Object.hasOwn(cache, url));

  if (args.has("--check")) {
    if (missing.length) {
      console.error(`${missing.length} link(s) have no cached preview. Run \`npm run links:refresh\`:`);
      for (const url of missing) console.error(`  ${url}`);
      process.exit(1);
    }
    console.log(`All ${urls.length} link previews are cached.`);
    return;
  }

  const toFetch = args.has("--all") ? urls : missing;
  const next: LinkPreviewCache = {};
  for (const url of urls) if (Object.hasOwn(cache, url)) next[url] = cache[url];

  let done = 0;
  const queue = [...toFetch];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        next[url] = await fetchLinkPreview(url);
        done++;
        console.log(`[${done}/${toFetch.length}] ${next[url] ? "card " : "plain"} ${url}`);
      }
    })
  );

  const sorted = Object.fromEntries(Object.keys(next).sort().map((url) => [url, next[url]]));
  fs.writeFileSync(CACHE_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
  const removed = Object.keys(cache).filter((url) => !Object.hasOwn(next, url)).length;
  console.log(`Fetched ${toFetch.length}, removed ${removed} unused, ${urls.length} cached in total.`);
}

main();

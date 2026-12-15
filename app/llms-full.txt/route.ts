import { getAllPosts } from "@/lib/content";
import { siteConfig } from "@/lib/metadata";
import { llmsFullText } from "@/lib/post-markdown";

export const dynamic = "force-static";

/** Every essay in full, as one Markdown file for agents (llmstxt.org's llms-full.txt) */
export function GET() {
  return new Response(llmsFullText(getAllPosts().filter((post) => post.categories.includes("essays"))), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      link: `<${siteConfig.siteUrl}/essays>; rel="canonical"`,
    },
  });
}

import { getPost } from "@/lib/content";
import { siteConfig } from "@/lib/metadata";
import { postToMarkdown } from "@/lib/post-markdown";

// Reached through the /posts/:slug.md rewrite in next.config.ts
export const dynamic = "force-static";
export const dynamicParams = true;

// Rendered on first request and cached, never at build time: there is one
// file per post (700+), few visitors ask for them, and pre-rendering them all
// took about a third of the build's static page generation.
export function generateStaticParams(): { slug: string }[] {
  return [];
}

/** A post as plain Markdown, for agents that ask for Markdown instead of HTML */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(postToMarkdown(post), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      link: `<${siteConfig.siteUrl}/posts/${slug}>; rel="canonical"`,
    },
  });
}

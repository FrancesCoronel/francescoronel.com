import { getAllPosts } from "@/lib/content";
import { renderFeedHtml } from "@/lib/feed-html";
import { siteConfig } from "@/lib/metadata";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Wraps text in CDATA, splitting any "]]>" inside it so the section can't end early. */
function cdata(str: string): string {
  return `<![CDATA[${str.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

/** "/images/a.png" -> "https://francescoronel.com/images/a.png"; full URLs stay as they are. */
function absoluteUrl(url: string): string {
  return url.startsWith("/") && !url.startsWith("//") ? siteConfig.siteUrl + url : url;
}

function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export async function GET() {
  const posts = getAllPosts().slice(0, 50);

  const items = await Promise.all(
    posts.map(async (post) => {
      const rawUrl = `${siteConfig.siteUrl}/posts/${encodeURIComponent(post.slug)}`;
      const postUrl = escapeXml(rawUrl);
      const image = post.featuredImage ? absoluteUrl(post.featuredImage) : "";
      const body = post.content.trim() ? await renderFeedHtml(post.content, siteConfig.siteUrl, rawUrl) : null;

      // Full post for feed readers: the featured image, then the body. Projects
      // without a body, and posts whose MDX doesn't parse, get the excerpt.
      const html = [
        image ? `<p><img src="${escapeHtmlAttr(image)}" alt="${escapeHtmlAttr(post.title)}" /></p>` : "",
        body ?? `<p>${escapeXml(post.excerpt)}</p>`,
        `<p><a href="${escapeHtmlAttr(rawUrl)}">Read “${escapeXml(post.title)}” on francescoronel.com</a></p>`,
      ].join("\n");

      const categories = [...new Set([...post.categories, ...post.tags])]
        .map((c) => `\n      <category>${cdata(c)}</category>`)
        .join("");
      const media = image ? `\n      <media:content url="${escapeXml(image)}" medium="image"/>` : "";

      return `
    <item>
      <title>${cdata(post.title)}</title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <dc:creator>${cdata(siteConfig.author)}</dc:creator>
      <description>${cdata(post.excerpt)}</description>
      <content:encoded>${cdata(html)}</content:encoded>${categories}${media}
    </item>`;
    })
  );

  const siteUrl = escapeXml(siteConfig.siteUrl);
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${cdata(siteConfig.title)}</title>
    <link>${siteUrl}</link>
    <description>${cdata(siteConfig.description)}</description>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/feed" rel="self" type="application/rss+xml"/>
    ${items.join("")}
  </channel>
</rss>`;

  return new Response(feed, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}

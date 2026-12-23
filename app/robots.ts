import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/metadata";

// AI crawlers we explicitly welcome. The "*" rule already allows them; listing
// them documents intent and survives any future tightening of the default rule.
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Amazonbot",
  "Applebot-Extended",
  "Google-Extended",
  "DuckAssistBot",
];

// A crawler that matches a named group ignores the "*" group, so every group repeats it.
// Old WordPress upload paths no longer exist and only waste crawl budget.
// Never block /_next/static/: Google needs the CSS, JS and fonts there to render pages.
const DISALLOW = ["/wp-content/", "/wp-includes/", "/wp-admin/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOW,
      },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow: DISALLOW })),
    ],
    sitemap: `${siteConfig.siteUrl}/sitemap.xml`,
  };
}

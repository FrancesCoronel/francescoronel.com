import { llmsText } from "@/lib/llms-txt";
import { siteConfig } from "@/lib/metadata";

export const dynamic = "force-static";

/** llms.txt for AI agents: hand-written bio and links (content/llms.md) plus the newest posts */
export function GET() {
  return new Response(llmsText(siteConfig.siteUrl), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

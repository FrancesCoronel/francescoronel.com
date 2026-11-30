import { siteConfig } from "@/lib/metadata";
import { speakerKitText } from "@/lib/speaking";

export const dynamic = "force-static";

/** Plain-text speaker kit for organizers and agents */
export function GET() {
  return new Response(speakerKitText(siteConfig.siteUrl), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

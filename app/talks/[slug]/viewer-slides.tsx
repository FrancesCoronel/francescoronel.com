import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import type { Talk } from "@/lib/talks";
import { sanitizeMdxContent } from "@/lib/sanitize-mdx";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { slideComponents } from "@/components/talks/slide-layouts";
import type { ViewerSlide } from "@/components/ui/slide-viewer";

/** First line of a slide's text, for its alt text. */
export function slideAlt(text: string, number: number, title: string): string {
  const first = text.split("\n").map((l) => l.trim()).find(Boolean);
  return first ? `Slide ${number}: ${first.slice(0, 140)}` : `Slide ${number} of ${title}`;
}

async function renderHtmlSlide(mdx: string) {
  try {
    const { content } = await compileMDX({
      source: sanitizeMdxContent(mdx),
      components: { ...mdxComponents, ...slideComponents },
      options: { mdxOptions: { remarkPlugins: [remarkGfm] } },
    });
    return content;
  } catch {
    return <p className="whitespace-pre-wrap">{mdx}</p>;
  }
}

/** A deck's slides as the player and the presenter view show them: pictures, or HTML slides rendered from MDX. */
export function buildViewerSlides(talk: Talk): Promise<ViewerSlide[]> {
  return Promise.all(
    talk.slides.map(async (s) => ({
      number: s.number,
      alt: slideAlt(s.text, s.number, talk.title),
      ...(s.image ? { image: s.image } : {}),
      ...(s.mdx ? { html: await renderHtmlSlide(s.mdx) } : {}),
    })),
  );
}

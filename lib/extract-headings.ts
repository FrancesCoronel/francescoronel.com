import GithubSlugger from "github-slugger";

export interface Heading {
  level: 2 | 3;
  text: string;
  id: string;
}

/** Uses the same slugger as rehype-slug so TOC links always match the heading ids. */
function makeSlugger() {
  const slugger = new GithubSlugger();
  return (text: string) => slugger.slug(text);
}

/**
 * Extracts h2 and h3 headings from raw MDX/markdown content.
 * Produces IDs that match rehype-slug so anchor links work correctly.
 */
export function extractHeadings(content: string): Heading[] {
  const slug = makeSlugger();
  const headings: Heading[] = [];

  // Skip fenced code blocks before matching headings
  const withoutCodeBlocks = content.replace(/```[\s\S]*?```/g, "");

  const headingRegex = /^(#{2,3})\s+(.+)$/gm;
  let match: RegExpExecArray | null;

  while ((match = headingRegex.exec(withoutCodeBlocks)) !== null) {
    const level = match[1].length as 2 | 3;
    // Strip inline markdown (bold, italic, code, links)
    const text = match[2]
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/`(.+?)`/g, "$1")
      .replace(/\[(.+?)\]\(.+?\)/g, "$1")
      .trim();

    headings.push({ level, text, id: slug(text) });
  }

  return headings;
}

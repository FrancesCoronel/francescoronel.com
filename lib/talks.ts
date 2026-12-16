import fs from "fs";
import path from "path";
import matter from "gray-matter";

/**
 * Slide decks hosted on the site at /talks/<slug>, from content/talks/<slug>.mdx.
 *
 * A deck can hold two kinds of slides, shown by the same viewer:
 * - Image slides, listed under `slides:` in the frontmatter. `npm run deck:import`
 *   writes these from a PDF (Keynote, Google Slides, Speaker Deck, SlideShare,
 *   Scribd), with each slide's text kept for search and screen readers.
 * - HTML slides, written in the MDX body and separated by a line with only `---`.
 *   They come after the image slides. A line starting `Notes:` ends the slide;
 *   what follows it is the slide's speaker notes.
 */

export interface TalkSlideFrontmatter {
  /** Slide picture: a Vercel Blob URL, or /images/talks/<slug>/NN.webp before upload */
  image: string;
  /** Text on the slide, as extracted from the PDF or typed by hand */
  text?: string;
  /** Speaker notes, shown under the slide in the "All slides" list and in the presenter view */
  notes?: string;
}

export interface TalkFrontmatter {
  title: string;
  /** Event or venue the talk was given at */
  event?: string;
  date: string;
  location?: string;
  excerpt?: string;
  /** Slug of the blog post about the talk */
  post?: string;
  /** Recording of the talk */
  video?: string;
  /** Where the deck lived before (Speaker Deck, SlideShare, Scribd, Google Slides) */
  originalUrl?: string;
  slides?: TalkSlideFrontmatter[];
  /** Picture for cards and share previews; defaults to the first image slide (set it for decks of only HTML slides) */
  cover?: string;
  draft?: boolean;
}

export interface TalkSlide {
  /** 1-based position in the deck */
  number: number;
  image?: string;
  /** Slide text, or the HTML slide's MDX source as plain text */
  text: string;
  notes?: string;
  /** MDX source of an HTML slide */
  mdx?: string;
}

export interface Talk {
  slug: string;
  title: string;
  event?: string;
  date: string;
  location?: string;
  excerpt: string;
  post?: string;
  video?: string;
  originalUrl?: string;
  slides: TalkSlide[];
  /** `cover` from the frontmatter or the first image slide, for cards and share previews */
  cover?: string;
}

const TALKS_DIR = path.join(process.cwd(), "content", "talks");

/** Splits an MDX body into HTML slides on lines that hold only `---` (outside code fences). */
export function splitSlides(body: string): string[] {
  const slides: string[] = [];
  let current: string[] = [];
  let inFence = false;
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (!inFence && line.trim() === "---") {
      slides.push(current.join("\n"));
      current = [];
    } else {
      current.push(line);
    }
  }
  slides.push(current.join("\n"));
  return slides.map((s) => s.trim()).filter(Boolean);
}

/** Splits an HTML slide into its MDX and the speaker notes after a `Notes:` line (outside code fences). */
export function splitNotes(slide: string): { mdx: string; notes?: string } {
  const lines = slide.split("\n");
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) inFence = !inFence;
    const match = !inFence && /^Notes?:\s*(.*)$/i.exec(lines[i]);
    if (match) {
      const notes = [match[1], ...lines.slice(i + 1)].join("\n").trim();
      const mdx = lines.slice(0, i).join("\n").trim();
      return notes ? { mdx, notes } : { mdx };
    }
  }
  return { mdx: slide };
}

/** Plain text of an MDX slide, for search and the "All slides" list. */
export function mdxToPlainText(mdx: string): string {
  return mdx
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*`>_|]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseTalk(slug: string, raw: string): Talk | null {
  const { data, content } = matter(raw, {});
  const fm = data as TalkFrontmatter;
  if (fm.draft) return null;

  const imageSlides: TalkSlide[] = (fm.slides ?? []).map((s, i) => ({
    number: i + 1,
    image: s.image,
    text: (s.text ?? "").trim(),
    ...(s.notes ? { notes: s.notes.trim() } : {}),
  }));
  const htmlSlides: TalkSlide[] = splitSlides(content)
    .map(splitNotes)
    .filter(({ mdx }) => mdx)
    .map(({ mdx, notes }, i) => ({
      number: imageSlides.length + i + 1,
      text: mdxToPlainText(mdx),
      ...(notes ? { notes } : {}),
      mdx,
    }));
  const slides = [...imageSlides, ...htmlSlides];

  return {
    slug,
    title: fm.title,
    ...(fm.event ? { event: fm.event } : {}),
    // YAML reads an unquoted 2024-05-01 as a Date
    date: (fm.date as unknown) instanceof Date ? (fm.date as unknown as Date).toISOString().slice(0, 10) : String(fm.date),
    ...(fm.location ? { location: fm.location } : {}),
    excerpt: fm.excerpt || "",
    ...(fm.post ? { post: fm.post } : {}),
    ...(fm.video ? { video: fm.video } : {}),
    ...(fm.originalUrl ? { originalUrl: fm.originalUrl } : {}),
    slides,
    ...(fm.cover || imageSlides[0]?.image ? { cover: fm.cover || imageSlides[0]?.image } : {}),
  };
}

export function getTalk(slug: string): Talk | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(TALKS_DIR, `${slug}.mdx`);
  if (!fs.existsSync(file)) return null;
  return parseTalk(slug, fs.readFileSync(file, "utf8"));
}

/** Every published talk, newest first. */
export function getAllTalks(): Talk[] {
  return fs
    .readdirSync(TALKS_DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => getTalk(f.replace(/\.mdx$/, "")))
    .filter((t): t is Talk => t !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Every deck whose `post:` is this post, newest first, so the write-up can link to its slides. */
export function getTalksForPost(postSlug: string): Talk[] {
  return getAllTalks().filter((t) => t.post === postSlug);
}

export interface TextPart {
  text: string;
  href?: string;
}

const LINK = /(https?:\/\/[^\s]+|\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|co|app|me|ly|edu)(?:\/[^\s]*)?)/gi;

/**
 * Splits a line of slide text into plain text and links, so the URLs and
 * bare domains a slide shows (typescriptlang.org/play) can be tapped.
 * Punctuation that ends a sentence stays outside the link.
 */
export function slideTextParts(line: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of line.matchAll(LINK)) {
    const url = match[0].replace(/[.,;:!?)\]]+$/, "");
    const start = match.index;
    if (start > last) parts.push({ text: line.slice(last, start) });
    parts.push({ text: url, href: /^https?:/i.test(url) ? url : `https://${url}` });
    last = start + url.length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

/**
 * Ideas Frances hasn't built or written yet, shown on /ideas. The list lives in
 * content/ideas.json; this file holds the types, labels and the loader.
 */
import ideasData from "@/content/ideas.json";

export const IDEA_KINDS = ["story", "startup", "post", "talk"] as const;
export type IdeaKind = (typeof IDEA_KINDS)[number];

export const IDEA_TOPICS = [
  "ai",
  "careers",
  "interviews",
  "latinos",
  "community",
  "writing",
  "dogs",
  "fun",
] as const;
export type IdeaTopic = (typeof IDEA_TOPICS)[number];

export interface Idea {
  /** Anchor on the page: /ideas#<slug> */
  slug: string;
  kind: IdeaKind;
  title: string;
  /** Year the idea was first written down */
  year?: number;
  emoji: string;
  topics: IdeaTopic[];
  blurb?: string;
}

export const KIND_LABELS: Record<IdeaKind, { singular: string; plural: string; emoji: string }> = {
  story: { singular: "Story", plural: "Stories", emoji: "📖" },
  startup: { singular: "Startup", plural: "Startups", emoji: "🚀" },
  post: { singular: "Post", plural: "Posts", emoji: "✍🏽" },
  talk: { singular: "Talk", plural: "Talks", emoji: "🎤" },
};

export const TOPIC_LABELS: Record<IdeaTopic, string> = {
  ai: "AI",
  careers: "Careers",
  interviews: "Interviews",
  latinos: "Latinos in tech",
  community: "Community",
  writing: "Writing",
  dogs: "Dogs",
  fun: "Just for fun",
};

/** Every idea, in the order the JSON lists them (AI first within each kind) */
export function getIdeas(): Idea[] {
  return ideasData as Idea[];
}

/** "1 story", "13 startups": a count with the kind's singular or plural name */
export function countLabel(kind: IdeaKind, count: number): string {
  const { singular, plural } = KIND_LABELS[kind];
  return `${count} ${count === 1 ? singular : plural}`.toLowerCase();
}

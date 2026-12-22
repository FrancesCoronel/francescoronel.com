export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  /** Last meaningful edit (YYYY-MM-DD), from optional `updated` frontmatter */
  updated?: string;
  excerpt: string;
  featuredImage: string;
  /** Emoji shown as a textless tile on cards instead of the featured image (lib/card-emoji.ts) */
  cardEmoji?: string;
  /** A photo or low-text picture from the post, shown on cards instead of featuredImage */
  cardImage?: string;
  categories: string[];
  tags: string[];
  organizations: string[];
  skills: string[];
  externalUrl?: string;
  source?: "webflow" | "wordpress" | "nextjs";
  /** Where the post was shared, from optional `bluesky`, `linkedin` and `substack` frontmatter */
  discussion?: DiscussionLinks;
  readingTime: string;
  content: string;
}

/** Social posts that shared a blog post, shown as "join the conversation" links under it */
export interface DiscussionLinks {
  bluesky?: string;
  linkedin?: string;
  substack?: string;
}

export interface BlogPostFrontmatter {
  title: string;
  slug: string;
  date: string;
  updated?: string;
  excerpt: string;
  featuredImage: string;
  /** Emoji for the card tile when the featured image isn't a photo, e.g. "🔔" */
  cardEmoji?: string;
  /** A photo or low-text picture from the post, shown on cards instead of featuredImage */
  cardImage?: string;
  categories: string[];
  tags: string[];
  organizations: string[];
  skills: string[];
  externalUrl?: string;
  source?: "webflow" | "wordpress" | "nextjs";
  /** URL of the Bluesky post that shared this post; its replies show under the post */
  bluesky?: string;
  /** URL of the LinkedIn post that shared this post */
  linkedin?: string;
  /** URL of the Substack Note or post that shared this post */
  substack?: string;
  draft?: boolean;
  // Project fields — present when type === "project"
  type?: "project";
  tagline?: string;
  highlights?: string[];
  logo?: string;
  emoji?: string;
  projectUrl?: string;
  startDate?: string;
  endDate?: string | null;
  projectCategory?: "open-source" | "podcast" | "hackathon" | "work-project" | "side-project";
  status?: "active" | "complete" | "abandoned" | "archived";
  github?: string;
  organization?: string;
}

/** What a testimonial speaks to, so each page can show the quotes that fit it */
export type TestimonialTopic = "ai" | "mentoring" | "teaching" | "teamwork" | "community";

export interface Testimonial {
  name: string;
  slug: string;
  role: string;
  organization: string;
  /** When they wrote it (YYYY-MM-DD), from LinkedIn or the old site; /testimonials lists newest first */
  date?: string;
  quote: string;
  /** At least one; lib/testimonials.test.ts checks every entry */
  topics: TestimonialTopic[];
  image: string;
  featured: boolean;
  /** The organization's logo, filled in by getTestimonials(), never stored in the JSON */
  logo?: string;
}

export interface Organization {
  name: string;
  slug: string;
  logo: string;
  url: string;
  type: "employer" | "conference" | "community" | "education" | "media";
  description: string;
}

export interface Skill {
  name: string;
  slug: string;
  category: string;
  icon: string;
  proficiency: number;
}

export interface Award {
  title: string;
  slug: string;
  organization: string;
  date: string;
  description: string;
  image: string;
  url: string;
}

export interface WorkExperience {
  title: string;
  slug: string;
  company: string;
  companyLogo: string;
  companyUrl: string;
  location: string;
  startDate: string;
  endDate: string | null;
  description: string;
  highlights: string[];
  skills: string[];
  type?: "employment" | "project";
  /** Main projects in the role, shown as cards on the experience page */
  projects?: ExperienceProject[];
  /** Featured sections (a product, an event) shown on the experience page */
  spotlights?: ExperienceSpotlight[];
  /** Tech used in the role, grouped, shown as a stack list */
  stack?: { group: string; items: string[] }[];
}

/** One project inside a role: the problem, what Frances built, what teammates built, the result */
export interface ExperienceProject {
  emoji: string;
  title: string;
  /** Frances's part, like "Led" or "Creator" */
  role: string;
  period: string;
  summary: string;
  /** Left out when a write-up covers the details, so the page doesn't repeat it */
  built?: string[];
  teammates: string;
  result?: string;
  /** Slug of a post with the full story; linked once that post is published */
  writeUp?: string;
}

export interface ExperienceSpotlight {
  /** Short uppercase label above the title */
  label: string;
  /** Title with its emoji */
  title: string;
  paragraphs: string[];
  bullets?: string[];
  /** A photo shown beside the text; alt says what it shows */
  image?: { src: string; alt: string };
  link: { href: string; label: string };
}

export interface Education {
  institution: string;
  slug: string;
  degree: string;
  field: string;
  logo: string;
  url: string;
  startDate: string;
  endDate: string;
  description: string;
  honors: string[];
  /** "program" for cohorts and professional development, shown apart from degrees */
  type?: "program";
}

export interface Category {
  name: string;
  slug: string;
  color: string;
  fontColor?: string;
  emoji?: string;
  image?: string;
  description: string;
  count?: number;
}

export interface Tag {
  name: string;
  slug: string;
  count?: number;
}

export interface Project {
  title: string;
  slug: string;
  tagline: string;
  description: string;
  highlights: string[];
  skills: string[];
  logo: string;
  featuredImage?: string;
  emoji?: string;
  url: string;
  startDate: string;
  endDate: string | null;
  category: "open-source" | "podcast" | "hackathon" | "work-project" | "side-project";
  status?: "active" | "complete" | "abandoned" | "archived";
  github?: string;
  /** Private repo (owner/name) tracked by scripts/sync-github-projects.js; never linked on the site */
  repo?: string;
  blogSlug?: string;
  organization?: string;
}

/** Unified post type — covers both blog posts and projects */
export interface Post extends BlogPost {
  postType: "post" | "project";
  // Project-specific fields (only set when postType === 'project')
  tagline?: string;
  highlights?: string[];
  logo?: string;
  emoji?: string;
  projectUrl?: string;
  startDate?: string;
  endDate?: string | null;
  projectCategory?: "open-source" | "podcast" | "hackathon" | "work-project" | "side-project";
  status?: "active" | "complete" | "abandoned" | "archived";
  github?: string;
  organization?: string;
}

export interface SiteMetadata {
  title: string;
  description: string;
  siteUrl: string;
  author: string;
  social: {
    twitter: string;
    github: string;
    linkedin: string;
  };
}

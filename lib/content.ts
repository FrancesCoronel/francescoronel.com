import fs from "fs";
import path from "path";
import matter from "gray-matter";
import readingTime from "reading-time";
import type {
  BlogPost,
  BlogPostFrontmatter,
  Testimonial,
  Organization,
  Skill,
  Award,
  WorkExperience,
  Education,
  Category,
  Tag,
  Project,
  Post,
} from "./types";
import { formatSlugLabel } from "./utils";
import { discussionLinks } from "./discussion";
import { testimonialLogo } from "./testimonials";

const CONTENT_DIR = path.join(process.cwd(), "content");
const BLOG_DIR = path.join(CONTENT_DIR, "posts");

// ─── Blog Posts ──────────────────────────────────────────────

// YAML parses unquoted dates (updated: 2026-10-10) as Date objects; normalize to YYYY-MM-DD
function toIsoDate(value: string | Date): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
}

/**
 * A short plain-text summary from a post body, for posts without an excerpt.
 * Images and bare URLs are dropped and links keep only their text, so the
 * summary never holds a long unbreakable URL.
 */
export function deriveExcerpt(content: string): string {
  return content
    .replace(/^---[\s\S]*?---\n/, "")
    .replace(/^#{1,6} .*$/gm, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, (_, text: string) => (/^https?:\/\//.test(text) ? " " : text))
    .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
    .replace(/(?:https?:\/\/|www\.)\S+/g, " ")
    .replace(/[#*`>_[\]()!|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

export function getBlogSlugs(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.replace(/\.mdx$/, ""));
}

export function getBlogPost(slug: string, { includeDrafts = false } = {}): Post | null {
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;

  let raw: string;
  try {
    raw = fs.readFileSync(filePath, "utf-8");
  } catch {
    return null;
  }
  let data: Record<string, unknown>, content: string;
  try {
    // Passing options skips gray-matter's cache, which would hand back empty
    // data for a broken file the second time it is parsed
    ({ data, content } = matter(raw, {}));
  } catch {
    return null;
  }
  const frontmatter = data as unknown as BlogPostFrontmatter;

  if (frontmatter.draft && !includeDrafts) return null;
  const stats = readingTime(content);
  const isProject = frontmatter.type === "project";

  return {
    slug: frontmatter.slug || slug,
    title: frontmatter.title,
    date: frontmatter.date,
    ...(frontmatter.updated ? { updated: toIsoDate(frontmatter.updated) } : {}),
    excerpt: frontmatter.excerpt || deriveExcerpt(content),
    featuredImage: frontmatter.featuredImage || frontmatter.logo || "",
    ...(frontmatter.cardEmoji ? { cardEmoji: String(frontmatter.cardEmoji) } : {}),
    ...(frontmatter.cardImage ? { cardImage: String(frontmatter.cardImage) } : {}),
    categories: frontmatter.categories || [],
    tags: frontmatter.tags || [],
    organizations: frontmatter.organizations || [],
    skills: frontmatter.skills || [],
    externalUrl: frontmatter.externalUrl,
    source: frontmatter.source,
    ...discussionLinks(frontmatter),
    readingTime: stats.text,
    content,
    postType: isProject ? "project" : "post",
    // Project fields
    tagline: frontmatter.tagline,
    highlights: frontmatter.highlights,
    logo: frontmatter.logo,
    emoji: frontmatter.emoji,
    projectUrl: frontmatter.projectUrl,
    startDate: frontmatter.startDate,
    endDate: frontmatter.endDate,
    projectCategory: frontmatter.projectCategory,
    status: frontmatter.status,
    github: frontmatter.github,
    organization: frontmatter.organization,
  };
}

let _allPostsCache: Post[] | null = null;

export function getAllBlogPosts(): Post[] {
  if (_allPostsCache) return _allPostsCache;
  const slugs = getBlogSlugs();
  const posts = slugs
    .map((slug) => getBlogPost(slug))
    .filter((post): post is Post => post !== null);

  _allPostsCache = posts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  return _allPostsCache;
}

export function getBlogPostsByCategory(categorySlug: string): BlogPost[] {
  if (categorySlug === "uncategorized") {
    return getAllBlogPosts().filter((post) => post.categories.length === 0);
  }
  return getAllBlogPosts().filter((post) =>
    post.categories.includes(categorySlug)
  );
}

export function getBlogPostsByTag(tagSlug: string): BlogPost[] {
  return getAllBlogPosts().filter((post) => post.tags.includes(tagSlug));
}

// ─── JSON Data Loaders ───────────────────────────────────────

const _jsonCache = new Map<string, unknown[]>();

function loadJSON<T>(filename: string): T[] {
  if (_jsonCache.has(filename)) return _jsonCache.get(filename) as T[];
  const filePath = path.join(CONTENT_DIR, filename);
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as T[];
    _jsonCache.set(filename, parsed);
    return parsed;
  } catch {
    return [];
  }
}

/** Testimonials with logos filled in, per loaded file, so callers share one array like other loaders */
const _testimonialsWithLogos = new WeakMap<Testimonial[], Testimonial[]>();

export function getTestimonials(): Testimonial[] {
  const raw = loadJSON<Testimonial>("testimonials.json");
  const cached = _testimonialsWithLogos.get(raw);
  if (cached) return cached;
  const orgLogos = new Map(
    getOrganizations()
      .filter((o) => o.logo)
      .map((o) => [o.name.toLowerCase(), o.logo] as const),
  );
  const publicDir = path.join(process.cwd(), "public");
  const fileExists = (publicPath: string) => fs.existsSync(path.join(publicDir, publicPath));
  const withLogos = raw.map((t) => {
    const logo = testimonialLogo(t.organization, orgLogos, fileExists);
    return logo ? { ...t, logo } : t;
  });
  _testimonialsWithLogos.set(raw, withLogos);
  return withLogos;
}

export function getOrganizations(): Organization[] {
  return loadJSON<Organization>("organizations.json");
}

export function getSkills(): Skill[] {
  return loadJSON<Skill>("skills.json");
}

export function getAwards(): Award[] {
  return loadJSON<Award>("awards.json").sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function getExperiences(): WorkExperience[] {
  return loadJSON<WorkExperience>("experience.json").sort(
    (a, b) =>
      new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
}

export function getProjects(): Project[] {
  return loadJSON<Project>("projects.json").sort(
    (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
}

export function getProjectBySlug(slug: string): Project | undefined {
  return getProjects().find((p) => p.slug === slug);
}

export function getEducation(): Education[] {
  return loadJSON<Education>("education.json").sort(
    (a, b) =>
      new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
}

export function getCategories(): Category[] {
  const categories = loadJSON<Category>("categories.json");
  const posts = getAllBlogPosts();
  const withCounts = categories.map((cat) => ({
    ...cat,
    count: posts.filter((p) => p.categories.includes(cat.slug)).length,
  }));
  const uncategorizedCount = posts.filter((p) => p.categories.length === 0).length;
  withCounts.push({
    name: "Uncategorized",
    slug: "uncategorized",
    color: "#888888",
    fontColor: "#ffffff",
    emoji: "📁",
    image: "",
    description: "Posts without a category.",
    count: uncategorizedCount,
  });
  return withCounts;
}

export function getCategoryMaps() {
  const categories = getCategories();
  const categoryImages: Record<string, string> = {};
  for (const cat of categories) {
    if (cat.image) categoryImages[cat.slug] = cat.image;
  }
  return { categoryImages };
}

/**
 * Posts and projects for a tag. Skills are tags too: a post matches on its
 * `tags` or its `skills`, and projects carry their skills as tags.
 */
export function getPostsByTag(tagSlug: string): Post[] {
  return getAllPosts().filter(
    (post) => post.tags.includes(tagSlug) || post.skills.includes(tagSlug)
  );
}

/** Roles (experience.json) that list a skill */
export function getExperiencesBySkill(skillSlug: string): WorkExperience[] {
  return getExperiences().filter((exp) => (exp.skills ?? []).includes(skillSlug));
}

/**
 * Every tag with its count of posts, projects and roles: the tags in
 * tags.json, then the skills in skills.json that aren't already a tag. A skill
 * only becomes a tag once a post, project or role uses it, so there are no
 * empty tag pages.
 */
let _tagsCache: Tag[] | null = null;

export function getTags(): Tag[] {
  if (_tagsCache) return _tagsCache;
  const tags = loadJSON<Tag>("tags.json");
  const tagSlugs = new Set(tags.map((t) => t.slug));
  const skillTags = getSkills()
    .filter((skill) => !tagSlugs.has(skill.slug))
    .map(({ name, slug }) => ({ name, slug }));
  const withCount = (tag: Tag): Tag => ({
    ...tag,
    count: getPostsByTag(tag.slug).length + getExperiencesBySkill(tag.slug).length,
  });
  _tagsCache = [...tags.map(withCount), ...skillTags.map(withCount).filter((tag) => tag.count! > 0)];
  return _tagsCache;
}

/** `/tags/<slug>` when the tag or skill has a tag page, else null */
export function getTagHref(slug: string): string | null {
  return getTags().some((t) => t.slug === slug) ? `/tags/${slug}` : null;
}

/** Organizations excluded from featured/preview sections (still exist for detail pages) */
export const EXCLUDED_FROM_FEATURED_ORGS = new Set([
  "accenture",
  "byteboard",
  "jupiterone",
]);

/** Get organizations sorted by number of blog post references (most active first) */
export function getOrganizationsByActivity(): Organization[] {
  const orgs = getOrganizations();
  const posts = getAllBlogPosts();
  const countMap: Record<string, number> = {};
  for (const org of orgs) {
    countMap[org.slug] = posts.filter(
      (p) => p.organizations && p.organizations.includes(org.slug)
    ).length;
  }
  return [...orgs].sort((a, b) => (countMap[b.slug] || 0) - (countMap[a.slug] || 0));
}

// ─── Lookup helpers ──────────────────────────────────────────

export function getExperienceBySlug(slug: string): WorkExperience | undefined {
  return getExperiences().find((e) => e.slug === slug);
}

export function getEducationBySlug(slug: string): Education | undefined {
  return getEducation().find((e) => e.slug === slug);
}

export function getAwardBySlug(slug: string): Award | undefined {
  return getAwards().find((a) => a.slug === slug);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return getCategories().find((c) => c.slug === slug);
}

export function getTagBySlug(slug: string): Tag | undefined {
  return getTags().find((t) => t.slug === slug);
}

/** Display name for a tag slug: the name in tags.json or skills.json, else the slug title-cased with acronym overrides */
export function getTagName(slug: string): string {
  return (
    loadJSON<Tag>("tags.json").find((t) => t.slug === slug)?.name ??
    getSkills().find((s) => s.slug === slug)?.name ??
    formatSlugLabel(slug)
  );
}

export function getTestimonialBySlug(
  slug: string,
): Testimonial | undefined {
  return getTestimonials().find((t) => t.slug === slug);
}

export function getOrganizationBySlug(slug: string): Organization | undefined {
  return getOrganizations().find((o) => o.slug === slug);
}

// ─── Unified Posts (blog + projects) ─────────────────────────

function projectToPost(project: Project): Post {
  return {
    slug: project.slug,
    title: project.title,
    date: project.startDate,
    excerpt: project.description || project.tagline,
    featuredImage: project.logo || "",
    ...(project.emoji && !project.logo ? { cardEmoji: project.emoji } : {}),
    categories: [project.category],
    tags: project.skills,
    organizations: project.organization ? [project.organization] : [],
    skills: project.skills,
    readingTime: "",
    content: "",
    postType: "project",
    tagline: project.tagline,
    highlights: project.highlights,
    logo: project.logo,
    emoji: project.emoji,
    projectUrl: project.url,
    startDate: project.startDate,
    endDate: project.endDate,
    projectCategory: project.category,
    status: project.status,
    github: project.github,
    organization: project.organization,
  };
}

export function getPost(slug: string): Post | null {
  const blog = getBlogPost(slug);
  if (blog) return blog;
  const project = getProjectBySlug(slug);
  if (project) return projectToPost(project);
  return null;
}

export function getPostSlugs(): string[] {
  const blogSlugs = getBlogSlugs();
  const blogSlugSet = new Set(blogSlugs);
  const projectSlugs = getProjects()
    .map((p) => p.slug)
    .filter((s) => !blogSlugSet.has(s));
  return [...blogSlugs, ...projectSlugs];
}

let _unifiedPostsCache: Post[] | null = null;

export function getAllPosts(): Post[] {
  if (_unifiedPostsCache) return _unifiedPostsCache;
  const mdxPosts = getAllBlogPosts();
  const mdxSlugSet = new Set(mdxPosts.map((p) => p.slug));
  const jsonOnlyProjects: Post[] = getProjects()
    .filter((p) => !mdxSlugSet.has(p.slug))
    .map(projectToPost);
  // mdxPosts is already sorted by date; merge-sort the two sorted arrays
  const merged: Post[] = [];
  let i = 0, j = 0;
  while (i < mdxPosts.length && j < jsonOnlyProjects.length) {
    const aTime = new Date(mdxPosts[i].date).getTime();
    const bTime = new Date(jsonOnlyProjects[j].date).getTime();
    merged.push(aTime >= bTime ? mdxPosts[i++] : jsonOnlyProjects[j++]);
  }
  while (i < mdxPosts.length) merged.push(mdxPosts[i++]);
  while (j < jsonOnlyProjects.length) merged.push(jsonOnlyProjects[j++]);
  _unifiedPostsCache = merged;
  return _unifiedPostsCache;
}

export function getOrganizationByName(name: string): Organization | undefined {
  const lower = name.toLowerCase();
  return getOrganizations().find((o) => o.name.toLowerCase() === lower);
}

/**
 * Returns all content associated with a given organization slug.
 * Matches by: slug in blog post frontmatter, name in experience/testimonial data.
 */
export function getContentByOrganization(orgSlug: string) {
  const org = getOrganizationBySlug(orgSlug);
  if (!org) return null;

  const orgName = org.name.toLowerCase();

  const posts = getAllBlogPosts().filter((p) =>
    p.organizations.some((o) => o.toLowerCase() === orgSlug)
  );

  const experiences = getExperiences().filter(
    (e) => e.company.toLowerCase() === orgName
  );

  const testimonials = getTestimonials().filter(
    (t) => t.organization.toLowerCase() === orgName
  );

  const awards = getAwards().filter(
    (a) => a.organization.toLowerCase() === orgName
  );

  const education = getEducation().filter(
    (e) => e.institution.toLowerCase() === orgName
  );

  const projects = getProjects().filter(
    (p) => p.organization === orgSlug
  );

  return { org, posts, experiences, testimonials, awards, education, projects };
}

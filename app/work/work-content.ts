import { FEATURED_PROJECTS, type FeaturedProject } from "@/components/sections/featured-projects";

/**
 * Work case studies shown first on the page, in this order. Add a post's slug
 * here when its case study is published; slugs without a post yet are skipped,
 * so the section stays hidden until at least one is live.
 */
export const CASE_STUDY_SLUGS = [
  "building-one-home-for-every-ai-tool-at-slack",
  "how-slack-rebuilt-notifications",
  "automating-our-engineering-blog-pipeline-with-agent-skills",
  "routing-our-teams-ai-traffic-through-one-gateway",
];

const splitwiseMcp = FEATURED_PROJECTS.find((p) => p.projectSlug === "splitwise-mcp")!;

/** AI projects I built on my own time, right under the case studies */
export const WORK_AI_PROJECTS: FeaturedProject[] = [
  {
    kind: "Hackathon",
    title: "Madrina",
    description:
      "A career coach in Slack for women software engineers, built in about two hours at a Women in AI hackathon.",
    href: "/posts/madrina-career-coach-for-women-engineers",
    emoji: "🦉",
  },
  splitwiseMcp,
  {
    kind: "MCP server",
    title: "Latina Dev MCP",
    description:
      "A public MCP server that lets Claude, ChatGPT, Cursor and VS Code search the Latina Dev directory, resources, ERGs and community Q&A.",
    href: "https://docs.latina.dev/#/pages/mcp-server",
    emoji: "👩🏽‍💻",
  },
  {
    kind: "Setup",
    title: "My Claude Code setup",
    description:
      "The MCP servers, plugins, skills and hooks I run every day, with my CLAUDE.md for anyone who wants to borrow it.",
    href: "/uses#claude-code",
    emoji: "🧰",
  },
];

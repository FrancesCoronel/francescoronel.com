/**
 * Skill groups shown on /about and /for-llms, in order. A skill shows when its
 * `category` in content/skills.json matches; skills with no category stay tags
 * only (older or off-topic skills that posts and roles still link to).
 */
export const SKILL_GROUPS = [
  { category: "ai-engineering", title: "AI Engineering 🤖", name: "AI Engineering" },
  { category: "automation", title: "Automation & Integrations ⚙️", name: "Automation & Integrations" },
  { category: "full-stack", title: "Full Stack 🧱", name: "Full Stack" },
  { category: "leadership", title: "Leadership 🌱", name: "Leadership" },
] as const;

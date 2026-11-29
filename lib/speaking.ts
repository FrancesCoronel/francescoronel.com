/**
 * What Frances offers event organizers, and the proof behind it. The Speaking
 * page renders this; keep it the one place this copy lives.
 */

/** Where every "Invite me" link points. `ref` says which link brought the visitor */
export function inviteHref(ref: string) {
  return `/speaking?ref=${encodeURIComponent(ref)}#invite`;
}

export interface SpeakingOffer {
  id: string;
  emoji: string;
  kind: string;
  title: string;
  description: string;
  /** Short pill next to the title */
  highlight?: string;
}

export const speakingOffers: SpeakingOffer[] = [
  {
    id: "hackathon-judge",
    emoji: "🧑🏽‍⚖️",
    kind: "Judging",
    title: "Hackathon judge",
    description:
      "College and high school hackathons. I give real product feedback on AI and agent projects, and every team hears what's working and what to try next.",
    highlight: "Easiest yes",
  },
  {
    id: "mcp-workshop",
    emoji: "🛠️",
    kind: "Workshop",
    title: "Build your first MCP server in 30 minutes",
    description:
      "A hands-on opener for your hackathon. Everyone leaves with a working MCP server their AI assistant can call, ready to build on that weekend.",
  },
  {
    id: "shared-ai-config-talk",
    emoji: "🎤",
    kind: "Talk",
    title: "How a shared AI config became Slack's internal tool platform",
    description:
      "My GitHub Universe 2026 talk. A personal AI setup I shared in one Slack channel grew into the front door to AI tooling for everyone at Slack. Here's how, and how your team can grow one too.",
  },
  {
    id: "first-gen-latina-talk",
    emoji: "🎤",
    kind: "Talk",
    title: "Navigating tech as a first-gen Latina engineer",
    description:
      "For high school, college and HSI audiences. Finding your people, landing your first role, speaking up on a team and growing into leadership, with lots of time for questions.",
  },
  {
    id: "panels",
    emoji: "🗣️",
    kind: "Panels",
    title: "Panels and fireside chats",
    description:
      "AI adoption at work, building with agents as an engineer or not, and hiring and career growth in the AI era.",
  },
];

export const EVENT_FORMAT_NOTE =
  "I prioritize in-person events in the Bay Area and travel for the right fit. Virtual is case by case.";

export interface JudgingRole {
  event: string;
  detail: string;
  years: string;
  postSlug: string;
}

/** Only roles a post on the site backs up */
export const pastJudging: JudgingRole[] = [
  { event: "Code Nation Bay Area Hackathon", detail: "High school hackathon judge", years: "2020", postSlug: "code-nation-hackathon" },
  { event: "Technovation", detail: "Judge for a global girls' tech challenge", years: "2018", postSlug: "technovation-judge" },
  { event: "HackYSU", detail: "College hackathon judge and mentor", years: "2017", postSlug: "hackysu-2017" },
  { event: "Coro Northern California", detail: "Selection Day judge", years: "2019, 2021, 2022", postSlug: "coro-norcal-selection-day-2022" },
];

/** Organization slugs for the "spoken at" logo row */
export const proofOrgSlugs = [
  "github",
  "dreamforce",
  "stanford-university",
  "asana",
  "pluralsight",
  "unidos-us",
  "codenewbie",
  "techqueria",
];

/** Hand-picked testimonials for organizers (none of the site's are about a specific talk yet) */
export const organizerTestimonialSlugs = ["esteban-ordonez", "mariela-passalacqua", "jeunee-simon"];

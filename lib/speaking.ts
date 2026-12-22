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
  /** A recording of the talk, shown as a video on /speaking */
  video?: TalkVideo;
}

export interface TalkVideo {
  youtubeId: string;
  /** The video's title on YouTube */
  title: string;
  /** Local photo shown until the visitor presses play */
  poster: string;
  posterAlt: string;
}

/** Recording of the GitHub Universe 2026 talk, on GitHub's YouTube channel */
export const UNIVERSE_TALK_VIDEO: TalkVideo = {
  youtubeId: "3Qyd9cIuULA",
  title: "How a personal AI productivity hack became Slack's internal tool",
  poster: "/images/speaking/github-universe-2026.jpeg",
  posterAlt: "Frances speaking at a GitHub podium at Universe 2026, with her talk title on the screens beside her",
};

export function youtubeUrl(video: TalkVideo) {
  return `https://youtu.be/${video.youtubeId}`;
}

export const speakingOffers: SpeakingOffer[] = [
  {
    id: "shared-ai-config-talk",
    emoji: "🎤",
    kind: "Talk",
    title: "How a shared AI config became Slack's internal tool platform",
    description:
      "My GitHub Universe 2026 talk. A personal AI setup I shared in one Slack channel grew into the front door to AI tooling for everyone at Slack. Here's how it happened, and how your team can grow one too.",
    highlight: "GitHub Universe 2026",
    video: UNIVERSE_TALK_VIDEO,
  },
  {
    id: "mcp-101",
    emoji: "🛠️",
    kind: "Talk",
    title: "MCP 101: giving AI assistants real tools",
    description:
      "An intro to the Model Context Protocol for developer conferences and engineering teams. What MCP is, when it helps, and how to build and roll out servers your whole team can use.",
  },
  {
    id: "panels",
    emoji: "🎙️",
    kind: "Panels and podcasts",
    title: "Panels, fireside chats and podcasts",
    description:
      "AI adoption at work, building with agents as an engineer or not, and hiring and career growth in the AI era.",
  },
  {
    id: "first-gen-latina-talk",
    emoji: "🎤",
    kind: "Talk",
    title: "Navigating tech as a first-gen Latina engineer",
    description:
      "For student, HSI and community audiences. Finding your people, landing your first role, speaking up on a team and growing into leadership, with lots of time for questions.",
  },
  {
    id: "hackathon-judge",
    emoji: "🧑🏽‍⚖️",
    kind: "Judging",
    title: "Hackathon judge",
    description:
      "For hackathons built around AI and agents. Every team gets real product feedback on what's working and what to try next.",
  },
];

export const EVENT_FORMAT_NOTE =
  "I prioritize conferences and in-person events, in the Bay Area or anywhere that covers travel. Podcasts and virtual events are case by case.";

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

/** Speaker kit: what organizers need for a program, a site or a press release */
export const SPEAKER_HEADSHOT = {
  src: "/images/speaking/frances-coronel-headshot.jpg",
  alt: "Frances Coronel smiling in front of the Golden Gate Bridge",
  width: 896,
  height: 1200,
};

export const SPEAKER_NAME = "Frances Coronel";
export const SPEAKER_PRONOUNS = "she/her";
export const SPEAKER_TITLE = "Senior Software Engineer, Agentic SDLC at Slack";

export const SPEAKER_BIO_SHORT =
  "Frances Coronel is a Senior Software Engineer on Slack's Agentic SDLC team and has spoken at 100+ events, including GitHub Universe, Dreamforce and Stanford.";

export const SPEAKER_BIO =
  "Frances Coronel is a Senior Software Engineer on Slack's Agentic SDLC team, where she brings AI agents into every step of how software gets built. She has spoken at 100+ events, including GitHub Universe, Dreamforce and Stanford. She previously served as Executive Director of Techqueria, the largest community of Latinos in tech, is an Aspen Institute Fellow, and was named one of the 40 Under 40 Latino Leaders in the Bay Area.";

/** Plain-text speaker kit served at /speaker-kit.txt */
export function speakerKitText(siteUrl: string) {
  const talks = speakingOffers
    .filter((offer) => offer.kind !== "Judging")
    .map(
      (offer) =>
        `- ${offer.title} (${offer.kind})\n  ${offer.description}` +
        (offer.video ? `\n  Watch the recording: ${youtubeUrl(offer.video)}` : ""),
    )
    .join("\n");
  return [
    `# ${SPEAKER_NAME}: speaker kit`,
    "",
    `Name: ${SPEAKER_NAME} (${SPEAKER_PRONOUNS})`,
    `Title: ${SPEAKER_TITLE}`,
    `Headshot: ${siteUrl}${SPEAKER_HEADSHOT.src}`,
    `Website: ${siteUrl}`,
    "",
    "## Short bio",
    "",
    SPEAKER_BIO_SHORT,
    "",
    "## Bio",
    "",
    SPEAKER_BIO,
    "",
    "## Talks and formats",
    "",
    talks,
    "",
    "## Logistics",
    "",
    EVENT_FORMAT_NOTE,
    "",
    `Invite Frances: ${siteUrl}/speaking#invite-form`,
    "",
  ].join("\n");
}

export interface TalkEvent {
  /** Session title, as the event listed it */
  name: string;
  description: string;
  /** ISO dates. endDate defaults to startDate for one-day talks */
  startDate: string;
  endDate?: string;
  venue: {
    name: string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  organizer: { name: string; url: string };
  /** The post about the talk, which is the event's page on this site */
  postSlug: string;
  image: string;
}

/**
 * Past in-person talks marked up as schema.org Events on /speaking. Only talks
 * whose post confirms the date and venue: Google wants a physical address and
 * skips virtual-only events.
 */
export const talkEvents: TalkEvent[] = [
  {
    name: "How a shared AI config became Slack's internal tool platform",
    description:
      "A Ship & Tell session at GitHub Universe 2026 on how a personal AI setup shared in one Slack channel grew into the front door to AI tooling for everyone at Slack.",
    startDate: "2026-10-28",
    venue: {
      name: "Fort Mason Center, Firehouse Pavilion",
      streetAddress: "2 Marina Blvd",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94123",
      addressCountry: "US",
    },
    organizer: { name: "GitHub", url: "https://github.com" },
    postSlug: "github-universe-2026-ship-and-tell",
    image: "/images/speaking/github-universe-2026.jpeg",
  },
  {
    name: "Exploring AI Agents in Slack",
    description:
      "Four sessions at the Basecamp Theater in Dreamforce 2025's Trailblazer Forest on AI agents in Slack and how Slack becomes the conversational interface for work.",
    startDate: "2025-10-14",
    endDate: "2025-10-16",
    venue: {
      name: "Moscone Center",
      streetAddress: "747 Howard St",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94103",
      addressCountry: "US",
    },
    organizer: { name: "Salesforce", url: "https://www.salesforce.com" },
    postSlug: "speaking-at-dreamforce-exploring-ai-agents-in-slack",
    image: "/images/speaking/dreamforce.jpg",
  },
  {
    name: "Techqueria x Slack career fireside chat",
    description:
      "A panel for Latiné professionals on future-proofing your career, navigating transitions and job searching in an AI-powered market, hosted by Techqueria with Slack and Salesforce's Fuego ERG.",
    startDate: "2025-01-16",
    venue: {
      name: "Salesforce Tower",
      streetAddress: "415 Mission St",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94105",
      addressCountry: "US",
    },
    organizer: { name: "Techqueria", url: "https://techqueria.org" },
    postSlug: "celebrating-community-and-career-growth-with-techqueria-at-salesforce-tower",
    image: "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/techqueria-salesforce-tower.jpeg",
  },
  {
    name: "Leadership Without Permission",
    description:
      "A panel at Futura Fest 2026, hosted by the Latina Coalition of Silicon Valley, on Latinas leading without waiting to be invited.",
    startDate: "2026-05-30",
    venue: {
      name: "Santa Clara University",
      streetAddress: "500 El Camino Real",
      addressLocality: "Santa Clara",
      addressRegion: "CA",
      postalCode: "95053",
      addressCountry: "US",
    },
    organizer: { name: "Latina Coalition of Silicon Valley", url: "https://www.latinacoalition.org" },
    postSlug: "futura-fest-2026",
    image: "/images/speaking/futura-fest-2026.jpeg",
  },
  {
    name: "Leveling Up on LinkedIn for Software Engineers",
    description:
      "An hour-long session at the 2023 Tech Intersections conference on telling your career story on LinkedIn, with live profile reviews.",
    startDate: "2023-01-28",
    venue: {
      name: "Mills College at Northeastern University",
      streetAddress: "5000 MacArthur Blvd",
      addressLocality: "Oakland",
      addressRegion: "CA",
      postalCode: "94613",
      addressCountry: "US",
    },
    organizer: { name: "Tech Intersections", url: "https://techintersections.org" },
    postSlug: "leveling-up-on-linkedin-for-software-engineers",
    image:
      "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/671454e57654fb325395a200_LinkedIn%252520Leveling%252520Up.png",
  },
  {
    name: "Techqueria Presents: The Power of Community",
    description:
      "A Day 4 panel at LTX Fest 2019 where the Techqueria leads shared how the community grew and how members can get involved.",
    startDate: "2019-10-11",
    venue: {
      name: "Esports Arena Oakland",
      streetAddress: "255 2nd St",
      addressLocality: "Oakland",
      addressRegion: "CA",
      postalCode: "94607",
      addressCountry: "US",
    },
    organizer: { name: "Techqueria", url: "https://techqueria.org" },
    postSlug: "ltx-fest-power-of-community",
    image:
      "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/63b28f486095cbba852ce7d3_Image-from-iOS-3-scaled.jpeg",
  },
  {
    name: "Grow Into Your Executive Self",
    description:
      "A Day 3 panel at LTX Fest 2019 with alumni of the Kapor Center's Latinx Level Up program on growing into leadership.",
    startDate: "2019-10-10",
    venue: {
      name: "Esports Arena Oakland",
      streetAddress: "255 2nd St",
      addressLocality: "Oakland",
      addressRegion: "CA",
      postalCode: "94607",
      addressCountry: "US",
    },
    organizer: { name: "Kapor Center", url: "https://www.kaporcenter.org" },
    postSlug: "grow-into-your-executive-self-panel",
    image:
      "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/63b28f47e03dc52a062996e4_Image-from-iOS-8-e1664583212602.jpeg",
  },
  {
    name: "Rising Stars in Engineering",
    description:
      "A panel at the 2019 Latinas in Tech Summit, Day 2 of LTX Fest, with Latina engineers on growing a career in engineering.",
    startDate: "2019-10-09",
    venue: {
      name: "Hibernia Bank Building",
      streetAddress: "1 Jones St",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94102",
      addressCountry: "US",
    },
    organizer: { name: "Latinas in Tech", url: "https://www.latinasintech.org" },
    postSlug: "rising-stars-in-engineering",
    image:
      "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/63b28f476c21e6dba41857c8_img_38-scaled.jpeg",
  },
  {
    name: "Real Talk: Finding Your Voice in Tech",
    description:
      "A Hispanic Heritage Month panel hosted by Asana and BeVisible on how identity shapes a career in tech.",
    startDate: "2018-10-16",
    venue: {
      name: "Asana",
      streetAddress: "1550 Bryant St, Suite 200",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94103",
      addressCountry: "US",
    },
    organizer: { name: "Asana", url: "https://asana.com" },
    postSlug: "real-talk-finding-your-voice-in-tech",
    image:
      "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/63b28f2259086b93428415ee_KE1OJdt.png",
  },
  {
    name: "SHPE x Slack x Stanford: Latine Voices in Tech",
    description:
      "A SHPE x Slack x Stanford panel at Salesforce Tower on identity, momentum and keeping going as Latinos in tech.",
    startDate: "2026-01-29",
    venue: {
      name: "Salesforce Tower",
      streetAddress: "415 Mission St",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94105",
      addressCountry: "US",
    },
    organizer: { name: "SHPE San Francisco Bay Area", url: "https://shpe.org" },
    postSlug: "shpe-slack-panel-2026",
    image: "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/shpe-slack-panel-2026.jpg",
  },
  {
    name: "Speaking for Stanford SOLE",
    description:
      "A talk with Celeste Zepeda for Stanford's Society of Latinx Engineers on breaking into industry, early career decisions and how AI tooling is changing engineering work.",
    startDate: "2026-05-07",
    venue: {
      name: "Toyon Hall, Stanford University",
      streetAddress: "455 Arguello Way",
      addressLocality: "Stanford",
      addressRegion: "CA",
      postalCode: "94305",
      addressCountry: "US",
    },
    organizer: { name: "Stanford SOLE (Society of Latinx Engineers)", url: "https://www.stanford.edu" },
    postSlug: "speaking-for-stanford-sole-2026",
    image: "/images/speaking/stanford-sole-2026.png",
  },
];

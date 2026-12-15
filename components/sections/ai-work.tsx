import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";

export type AiWorkItem = {
  /** Short kind label shown above the title, like "Talk" */
  kind: string;
  title: string;
  description: string;
  href: string;
  image: string;
  /** Describes the photo for screen readers */
  imageAlt: string;
};

export const AI_WORK_ITEMS: AiWorkItem[] = [
  {
    kind: "Build",
    title: "AI tooling catalog",
    description:
      "The front door to AI tooling at Slack: a site, MCP server and Slack app where people find MCP servers, plugins, skills and agents, learn to set them up and see adoption.",
    href: "/posts/github-universe-2026-ship-and-tell",
    image: "/images/speaking/github-universe-2026-config-slide.jpeg",
    imageAlt: 'Frances on stage at GitHub Universe 2026 next to a slide that reads "My Claude Code config was a mess."',
  },
  {
    kind: "Infrastructure",
    title: "AI model gateway",
    description:
      "A self-hosted gateway that sends my team's AI model traffic through one place for auth, model access, rate limits and spend tracking. I took it from design spec to production.",
    href: "/experience/senior-software-engineer-agentic-sdlc",
    image: "/images/projects/ai-model-gateway.jpg",
    imageAlt:
      "Diagram: services and a coding CLI send model traffic through one gateway for auth, model access, rate limits and spend tracking, on to Amazon Bedrock and Google Vertex AI",
  },
  {
    kind: "Coding agent",
    title: "Speck",
    description:
      "Features for Slack's coding agent: reply styles, PR descriptions that follow your repo's template, screenshots in replies and a What's New changelog.",
    href: "https://slack.engineering/speck-we-moved-the-agent-not-the-work/",
    image: "/images/projects/speck-features.jpg",
    imageAlt:
      "Speck's pixel art logo next to the features Frances built: reply styles, PR templates, screenshots, MCP connectors and What's New",
  },
  {
    kind: "Side project",
    title: "Madrina",
    description:
      "A career coach in Slack for women software engineers, built in about two hours at a Women in AI hackathon.",
    href: "/posts/madrina-career-coach-for-women-engineers",
    image: "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/madrina-coach-hd-0M8KOxX8XPZrev80y0lmVxccS53wtr.png",
    imageAlt: "Madrina in Slack answering \"What should I do this week to strengthen my Staff case?\"",
  },
];

/** What Frances is doing with AI right now, as four linked cards */
export function AiWork({
  items = AI_WORK_ITEMS,
  sectionClassName = "border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950",
}: {
  items?: AiWorkItem[];
  sectionClassName?: string;
}) {
  return (
    <section className={sectionClassName} aria-labelledby="ai-work-heading">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SectionHeader id="ai-work-heading" label="AI Work" title="Building With AI Agents 🤖" />
            <p className="mt-3 max-w-2xl text-ink-muted">
              I went from product engineering into developer experience, and now I build the AI
              infrastructure, MCP servers and agent workflows behind how Slack builds software.
            </p>
          </div>
          <Link
            href="/speaking"
            className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
          >
            Talks &amp; events →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <Card as={Link} key={item.href} href={item.href} interactive className="group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] w-full bg-surface-muted">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes="(min-width: 640px) 50vw, 100vw"
                  quality={70}
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                {item.kind}
              </p>
              <h3 className="mt-2 text-xl font-bold text-ink group-hover:text-horchata-700 dark:group-hover:text-horchata-400">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-sm text-ink-muted">{item.description}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import { EmojiTile } from "@/components/ui/emoji-tile";

export type AiWorkItem = {
  /** Short kind label shown above the title, like "Talk" */
  kind: string;
  title: string;
  description: string;
  href: string;
  /** A photo for the card. Leave it out and set emoji when there's no photo */
  image?: string;
  /** Describes the photo for screen readers */
  imageAlt?: string;
  /** Shown as a textless emoji tile instead of a photo (components/ui/emoji-tile.tsx) */
  emoji?: string;
};

export const AI_WORK_ITEMS: AiWorkItem[] = [
  {
    kind: "Day job",
    title: "Agentic SDLC at Slack",
    description:
      "I bring AI agents into every step of how Slack builds software, from idea to production, and help engineers, PMs and designers use them with confidence.",
    href: "/experience/senior-software-engineer-agentic-sdlc",
    image: "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/68f85f9155ba41e516d09a66_dreamforce.jpeg",
    imageAlt: "Frances on stage at Dreamforce presenting Build Employee Agents with Salesforce and Slack",
  },
  {
    kind: "Talk",
    title: "GitHub Universe 2026",
    description:
      "How a Claude Code setup I shared in a public channel grew into the front door to AI tooling for everyone at Slack.",
    href: "/posts/github-universe-2026-ship-and-tell",
    image: "/images/speaking/github-universe-2026-config-slide.jpeg",
    imageAlt: 'Frances on stage at GitHub Universe 2026 next to a slide that reads "My Claude Code config was a mess."',
  },
  {
    kind: "Event",
    title: "Tidepool Day",
    description:
      "I led a full day of keynotes and lightning talks on AI tooling for 350+ people at Salesforce Tower.",
    href: "/posts/tidepool-day-2026",
    image: "/images/blog/tidepool-day-2026.jpeg",
    imageAlt: "Tidepool Day at Salesforce Tower",
  },
  {
    kind: "Build",
    title: "Madrina",
    description:
      "A career coach in Slack for women software engineers, built in about two hours at a Women in AI hackathon.",
    href: "/posts/madrina-career-coach-for-women-engineers",
    emoji: "🦉",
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
              I went from product engineering into developer experience, and now I work on how
              coding agents fit into the way whole teams build software.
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
                {item.emoji || !item.image ? (
                  <EmojiTile emoji={item.emoji ?? "🤖"} />
                ) : (
                  <Image
                    src={item.image}
                    alt={item.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 640px) 50vw, 100vw"
                    quality={70}
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                )}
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

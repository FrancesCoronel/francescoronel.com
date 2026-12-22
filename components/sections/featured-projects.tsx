import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import { EmojiTile } from "@/components/ui/emoji-tile";

export interface FeaturedProject {
  /** Short label shown above the title, like "Slack" or "Open source" */
  kind: string;
  title: string;
  description: string;
  href: string;
  /** A photo for the card. Leave it out and set emoji when there's no photo */
  image?: string;
  imageAlt?: string;
  /** CSS object-position for the cover, for images that aren't 16:9 */
  imagePosition?: string;
  /** Shown as a textless emoji tile instead of a photo (components/ui/emoji-tile.tsx) */
  emoji?: string;
  /** Slug in content/projects.json; the card hides once that project is archived */
  projectSlug?: string;
}

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    kind: "Open source",
    title: "Splitwise MCP",
    description:
      "A remote MCP server that connects Splitwise to Claude, so I can check balances, groups and expenses without opening the app.",
    href: "/posts/splitwise-mcp",
    emoji: "💸",
    projectSlug: "splitwise-mcp",
  },
  {
    kind: "Hackathon",
    title: "Madrina",
    description:
      "A career coach in Slack for women software engineers, built in about two hours at a Women in AI hackathon.",
    href: "/posts/madrina-career-coach-for-women-engineers",
    emoji: "🦉",
  },
  {
    kind: "Open source",
    title: "francescoronel.com",
    description:
      "This site, which I change by prompting Claude. It also serves llms.txt and every post as Markdown, so AI agents can read it too.",
    href: "/posts/francescoronel-com",
    emoji: "🌐",
    projectSlug: "francescoronel-com",
  },
];

/** Pinned projects as picture cards: the homepage's pick by default, or any list with its own heading */
export function FeaturedProjects({
  items = FEATURED_PROJECTS,
  label = "Pinned",
  title = "Featured AI Projects ⭐",
  headingId = "featured-projects-heading",
  description,
  moreLink = { href: "/work", label: "All projects →" },
  sectionClassName = "py-16 md:py-20",
}: {
  items?: FeaturedProject[];
  label?: string;
  title?: string;
  /** id for the heading; give each list on a page its own */
  headingId?: string;
  /** One line under the heading */
  description?: string;
  /** The link beside the heading; null leaves it out */
  moreLink?: { href: string; label: string } | null;
  sectionClassName?: string;
}) {
  return (
    <section className={sectionClassName} aria-labelledby={headingId}>
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SectionHeader id={headingId} label={label} title={title} />
            {description && <p className="mt-3 max-w-2xl text-ink-muted">{description}</p>}
          </div>
          {moreLink && (
            <Link
              href={moreLink.href}
              className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
            >
              {moreLink.label}
            </Link>
          )}
        </div>
        <div className={`grid gap-4 sm:grid-cols-2 ${items.length === 3 ? "lg:grid-cols-3" : items.length === 4 ? "lg:grid-cols-4" : ""}`}>
          {items.map((item) => (
            <Card as={Link} key={item.href} href={item.href} interactive className="group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] w-full bg-surface-muted">
                {item.emoji || !item.image ? (
                  <EmojiTile emoji={item.emoji ?? "🛠️"} />
                ) : (
                  <Image
                    src={item.image}
                    alt={item.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                  {item.kind}
                </p>
                <h3 className="mt-2 text-lg font-bold text-ink [overflow-wrap:anywhere] sm:text-xl group-hover:text-horchata-700 dark:group-hover:text-horchata-400">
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

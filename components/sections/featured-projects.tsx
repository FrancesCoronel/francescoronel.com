import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";

export interface FeaturedProject {
  /** Short label shown above the title, like "Slack" or "Open source" */
  kind: string;
  title: string;
  description: string;
  href: string;
  image: string;
  imageAlt: string;
  /** CSS object-position for the cover, for images that aren't 16:9 */
  imagePosition?: string;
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
    image: "/images/projects/splitwise-mcp-hero.jpg",
    imageAlt: "Splitwise MCP banner: a chat asks to split a $90 dinner three ways and the connector logs it in Splitwise",
    imagePosition: "center",
    projectSlug: "splitwise-mcp",
  },
  {
    kind: "Hackathon",
    title: "Madrina",
    description:
      "A career coach in Slack for women software engineers, built in about two hours at a Women in AI hackathon.",
    href: "/posts/madrina-career-coach-for-women-engineers",
    image: "/images/projects/madrina-cover.jpg",
    imageAlt: "Madrina cover: a Slack chat where Madrina answers a question about a Staff promotion with one next step, plus its features: weekly check-ins, brag doc, glue work flags and gaps to Staff",
    imagePosition: "center",
  },
  {
    kind: "Open source",
    title: "francescoronel.com",
    description:
      "This site, which I change by prompting Claude. It also serves llms.txt and every post as Markdown, so AI agents can read it too.",
    href: "/posts/francescoronel-com",
    image: "/images/projects/francescoronel-com-cover.jpg",
    imageAlt:
      "A terminal prompt asking Claude to add a Join the Conversation section, with checks passing, next to the francescoronel.com name and chips for llms.txt, posts as Markdown, agent skills and auto cross-posting",
    projectSlug: "francescoronel-com",
  },
];

/** Pinned projects on the homepage, as picture cards */
export function FeaturedProjects({ items = FEATURED_PROJECTS }: { items?: FeaturedProject[] }) {
  return (
    <section className="py-16 md:py-20" aria-labelledby="featured-projects-heading">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader id="featured-projects-heading" label="Pinned" title="Featured AI Projects ⭐" />
          <Link
            href="/work"
            className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
          >
            All projects →
          </Link>
        </div>
        <div className={`grid gap-4 sm:grid-cols-2 ${items.length === 3 ? "lg:grid-cols-3" : ""}`}>
          {items.map((item) => (
            <Card as={Link} key={item.href} href={item.href} interactive className="group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] w-full bg-surface-muted">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                  {item.kind}
                </p>
                <h3 className="mt-2 text-xl font-bold text-ink [overflow-wrap:anywhere] group-hover:text-horchata-700 dark:group-hover:text-horchata-400">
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

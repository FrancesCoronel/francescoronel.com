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
}

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    kind: "Slack",
    title: "Rebuilding Slack notifications",
    description:
      "Slack moved from four conflicting notification models to three clear options, and settings engagement went up 5x. I co-wrote the engineering blog post.",
    href: "/posts/how-slack-rebuilt-notifications",
    image: "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/how-slack-rebuilt-notifications.png",
    imageAlt: "Slack's new channel notification settings on desktop and mobile, titled A new unified mental model",
  },
  {
    kind: "Slack",
    title: "Indented sidebars",
    description:
      "Channel indentation, smart breakpoints and default section icons: a sidebar glow-up that millions of people see every day.",
    href: "/posts/slack-sidebar-indentation-launch",
    image: "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/slack-sidebar-indentation-launch.jpg",
    imageAlt: "Slack launch graphic: Introducing Indented Sidebars, with a sidebar showing nested channels",
    imagePosition: "center 75%",
  },
  {
    kind: "Open source",
    title: "Latina Dev",
    description:
      "An open-source directory of Latina software engineers, now also home to my job search guide.",
    href: "/posts/latina-dev",
    image: "/images/projects/latina-dev-home.jpg",
    imageAlt: "The Latina Dev homepage: The roster of Latina software engineers",
    imagePosition: "top",
  },
  {
    kind: "Open source",
    title: "Apprenticeships.me",
    description: "A directory of development and design apprenticeships for people who are just starting out.",
    href: "/posts/apprenticeships-me",
    image: "/images/projects/apprenticeships-me-home.jpg",
    imageAlt: "The Apprenticeships.me homepage: Find a new career learning from the industry itself",
    imagePosition: "top",
  },
];

/** Pinned projects on the homepage, as picture cards */
export function FeaturedProjects({ items = FEATURED_PROJECTS }: { items?: FeaturedProject[] }) {
  return (
    <section className="py-16 md:py-20" aria-labelledby="featured-projects-heading">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader id="featured-projects-heading" label="Pinned" title="Featured Projects ⭐" />
          <Link
            href="/work"
            className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
          >
            All projects →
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
                  style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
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

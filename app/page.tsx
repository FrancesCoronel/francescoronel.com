import type { Metadata } from "next";
import { Hero } from "@/components/sections/hero";
import { CredentialsMarquee } from "@/components/sections/credentials-marquee";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { NewsletterCTA } from "@/components/sections/newsletter-cta";
import { AiWork } from "@/components/sections/ai-work";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { BlogCard } from "@/components/ui/blog-card";
import { Timeline } from "@/components/ui/timeline";
import {
  getAllBlogPosts,
  getBlogPostsByCategory,
  getExperiences,
  getCategoryMaps,
  getOrganizationByName,
  getAwards,
  getTestimonials,
} from "@/lib/content";
import { buildMetadata, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import Link from "next/link";
import mentoringData from "@/content/mentoring-sessions.json";
import { SectionHeader } from "@/components/ui/section-header";

export const metadata: Metadata = buildMetadata({
  path: "/",
  ogType: "profile",
  ogImage: "/images/og/home.jpg",
});

export default async function HomePage() {
  const allPosts = getAllBlogPosts();
  const FEATURED_ESSAYS = [
    "ai-is-fertilizer-learn-to-prune",
    "i-think-im-becoming-a-cracked-engineer",
    "how-claude-helped-me-navigate-a-travel-nightmare",
  ];
  const featuredEssays = FEATURED_ESSAYS.map((slug) => allPosts.find((p) => p.slug === slug)).filter(Boolean) as typeof allPosts;
  const roundDown = (n: number) => n >= 1000 ? Math.floor(n / 1000) * 1000 : n >= 100 ? Math.floor(n / 100) * 100 : Math.floor(n / 10) * 10;
  const mentoringSessionCount = roundDown((mentoringData as { _meta: { totalSessions: number } })._meta.totalSessions);
  const speakingCount = roundDown(getBlogPostsByCategory("speaking").length);
  const yearsOfExperience = YEARS_OF_EXPERIENCE;
  const awardsCount = roundDown(getAwards().length);
  const testimonialsCount = roundDown(getTestimonials().length);
  const experiences = getExperiences().filter((exp) => {
    const t = exp.title.toLowerCase();
    if (t.includes("mentor")) return false;
    if (t.includes("managing partner")) return false;
    if (t.includes("ambassador")) return false;
    if (t.includes("instructor")) return false;
    if (t.includes("curriculum")) return false;
    return true;
  }).slice(0, 3);
  const { categoryImages } = getCategoryMaps();

  return (
    <>
      {/* Hero + Marquee fill the viewport so the marquee sits at the bottom of the first screen */}
      <div className="flex min-h-[calc(100svh-57px)] flex-col">
        <Hero />
        <div className="mt-auto">
          <CredentialsMarquee />
        </div>
      </div>

      {/* AI work: dark */}
      <AiWork />

      {/* Featured Essays: light */}
      {featuredEssays.length > 0 && (
        <section className="py-16 md:py-20">
          <div className="mx-auto max-w-[var(--container-max)] px-6">
            <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <SectionHeader label="Essays" title="AI is fertilizer. I help teams learn to prune. 🌳" />
              </div>
              <div className="flex gap-4">
                <Link
                  href="/essays"
                  className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
                >
                  All essays →
                </Link>
                <Link
                  href="/posts"
                  className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
                >
                  Latest posts →
                </Link>
              </div>
            </div>
            <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredEssays.map((post) => (
                <BlogCard key={post.slug} post={post} categoryImages={categoryImages} basePath="/posts" hideCategories={["essays"]} />
              ))}
            </div>
          </div>
        </section>
      )}


      {/* Newsletter */}
      <NewsletterCTA />

      {/* Experience Highlights */}
      {experiences.length > 0 && (() => {
        const experienceItems = experiences.map((exp) => {
          const org = getOrganizationByName(exp.company);
          return {
            title: exp.title,
            subtitle: exp.company,
            subtitleHref: org ? `/organizations/${org.slug}` : undefined,
            logo: exp.companyLogo || "",
            slug: exp.slug,
            startDate: exp.startDate,
            endDate: exp.endDate,
            description: exp.description,
            linkPrefix: "/experience",
          };
        });
        return (
          <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
            <div className="mx-auto max-w-[var(--container-max)] px-6">
              <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                    Career
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-navy-900 dark:text-horchata-100 sm:text-3xl">Experience 💼</h2>
                </div>
                <Link
                  href="/about#experience"
                  className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
                >
                  View all positions →
                </Link>
              </div>
              <Timeline items={experienceItems} />
            </div>
          </section>
        );
      })()}

      {/* Featured Projects: light */}
      <FeaturedProjects />

      {/* Stats */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <div className="mb-10 text-center">
            <SectionHeader label="By the Numbers" title="Impact at a Glance 📊" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {[
              { stat: `${roundDown(allPosts.length)}+`, label: "Blog posts", sublabel: "published since 2013", icon: "✍🏽", href: "/posts" },
              { stat: `${speakingCount}+`, label: "Speaking events", sublabel: "at conferences since 2015", icon: "🎤", href: "/speaking" },
              { stat: `${yearsOfExperience}+`, label: "Years of experience", sublabel: "full-time in industry", icon: "💼", href: "/about#experience" },
              { stat: `${awardsCount}+`, label: "Awards & recognition", sublabel: "from organizations & publications", icon: "🏆", href: "/awards" },
              { stat: `${testimonialsCount}+`, label: "Testimonials", sublabel: "from teammates, mentees & leaders", icon: "⭐", href: "/testimonials" },
              { stat: `${mentoringSessionCount}+`, label: "Coaching sessions", sublabel: "1:1 with engineers since 2015", icon: "💬", href: "/mentoring" },
            ].map(({ stat, label, sublabel, icon, href }) => (
              <Link
                key={label}
                href={href}
                className="group flex items-center gap-4 rounded-2xl border border-line bg-surface-raised px-4 py-3 transition-all hover:border-horchata-400 hover:shadow-md sm:gap-5 sm:px-6 sm:py-5 dark:hover:border-navy-500"
              >
                <span className="hidden text-3xl sm:inline" aria-hidden="true">{icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-2xl font-bold text-navy-900 group-hover:text-horchata-700 sm:text-3xl dark:text-horchata-100 dark:group-hover:text-horchata-400">
                    {stat}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-navy-700 dark:text-white/80">{label}</p>
                  <p className="hidden text-xs text-navy-600 sm:block dark:text-white/60">{sublabel}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <ConnectCTA />
    </>
  );
}

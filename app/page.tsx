import type { Metadata } from "next";
import { Hero } from "@/components/sections/hero";
import { CredentialsMarquee } from "@/components/sections/credentials-marquee";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { NewsletterCTA } from "@/components/sections/newsletter-cta";
import { testimonialsByTopic } from "@/lib/testimonials";
import { AiWork } from "@/components/sections/ai-work";
import { FeaturedProjects, FEATURED_PROJECTS } from "@/components/sections/featured-projects";
import { BlogCard } from "@/components/ui/blog-card";
import { Timeline } from "@/components/ui/timeline";
import {
  getAllBlogPosts,
  getBlogPostsByCategory,
  getExperiences,
  getCategoryMaps,
  getOrganizationByName,
  getProjects,
  getAwards,
  getTestimonials,
} from "@/lib/content";
import { blogPostStat, roundDown } from "@/lib/stats";
import { buildMetadata, pageOgImage, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import Link from "next/link";
import mentoringData from "@/content/mentoring-sessions.json";
import { SectionHeader } from "@/components/ui/section-header";

export const metadata: Metadata = buildMetadata({
  path: "/",
  ogType: "profile",
  ogImage: pageOgImage("/images/og/home.jpg"),
});

export default async function HomePage() {
  const allPosts = getAllBlogPosts();
  const FEATURED_ESSAYS = [
    "ai-is-fertilizer-learn-to-prune",
    "i-think-im-becoming-a-cracked-engineer",
    "i-cleared-my-weekend-to-do-list-by-voice-while-doing-chores",
  ];
  const featuredEssays = FEATURED_ESSAYS.map((slug) => allPosts.find((p) => p.slug === slug)).filter(Boolean) as typeof allPosts;
  const mentoringSessionCount = roundDown((mentoringData as { _meta: { totalSessions: number } })._meta.totalSessions);
  const speakingCount = roundDown(getBlogPostsByCategory("speaking").length);
  const yearsOfExperience = YEARS_OF_EXPERIENCE;
  const awardsCount = roundDown(getAwards().length);
  const testimonialsCount = roundDown(getTestimonials().length);
  const aiTestimonials = testimonialsByTopic(getTestimonials(), "ai", 3);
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

  // Only active work belongs on the homepage; an archived pick drops out on its own
  const inactiveProjects = new Set(
    getProjects()
      .filter((p) => p.status === "archived" || p.status === "abandoned" || p.status === "complete")
      .map((p) => p.slug),
  );
  const featuredProjects = FEATURED_PROJECTS.filter((item) => !item.projectSlug || !inactiveProjects.has(item.projectSlug));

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
      <AiWork testimonials={aiTestimonials} />

      {/* Featured Essays: light */}
      {featuredEssays.length > 0 && (
        <section className="py-16 md:py-20">
          <div className="mx-auto max-w-[var(--container-max)] px-6">
            <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <SectionHeader label="Essays" title="How Teams Adopt AI Agents 🌳" />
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

      {/* Featured Projects */}
      {featuredProjects.length > 0 && <FeaturedProjects items={featuredProjects} />}

      {/* Stats */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <div className="mb-10 text-center">
            <SectionHeader label="By the Numbers" title="Impact at a Glance 📊" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {[
              { stat: blogPostStat(), label: "Blog posts", sublabel: "published since 2013", icon: "✍🏽", tone: "bg-info-soft ring-info/20", bar: "bg-info", href: "/posts" },
              { stat: `${speakingCount}+`, label: "Speaking events", sublabel: "at conferences since 2015", icon: "🎤", tone: "bg-danger-soft ring-danger/20", bar: "bg-danger", href: "/speaking" },
              { stat: `${yearsOfExperience}+`, label: "Years of experience", sublabel: "full-time in industry", icon: "💼", tone: "bg-success-soft ring-success/20", bar: "bg-success", href: "/about#experience" },
              { stat: `${awardsCount}+`, label: "Awards & recognition", sublabel: "from organizations & publications", icon: "🏆", tone: "bg-warning-soft ring-warning/20", bar: "bg-warning", href: "/awards" },
              { stat: `${testimonialsCount}+`, label: "Testimonials", sublabel: "from teammates, mentees & leaders", icon: "🌟", tone: "bg-danger-soft ring-danger/20", bar: "bg-danger", href: "/testimonials" },
              { stat: `${mentoringSessionCount}+`, label: "Coaching sessions", sublabel: "1:1 with engineers since 2015", icon: "🤝🏽", tone: "bg-info-soft ring-info/20", bar: "bg-info", href: "/mentoring" },
            ].map(({ stat, label, sublabel, icon, tone, bar, href }) => (
              <Link
                key={label}
                href={href}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised p-4 transition-all hover:-translate-y-0.5 hover:border-horchata-400 shadow-card hover:shadow-card-hover sm:p-6 dark:hover:border-navy-500"
              >
                <span className={`absolute inset-x-0 top-0 h-1 ${bar}`} aria-hidden="true" />
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl ring-1 transition-transform group-hover:scale-110 sm:h-14 sm:w-14 sm:text-3xl ${tone}`}
                  aria-hidden="true"
                >
                  {icon}
                </span>
                <p className="mt-3 text-2xl font-bold text-navy-900 group-hover:text-horchata-700 sm:mt-4 sm:text-4xl dark:text-horchata-100 dark:group-hover:text-horchata-400">
                  {stat}
                </p><p className="mt-0.5 text-sm font-semibold text-navy-700 dark:text-white/80">{label}</p>
                <p className="mt-0.5 text-xs text-navy-600 dark:text-white/60">{sublabel}</p>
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

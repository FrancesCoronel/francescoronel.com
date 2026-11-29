import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTestimonials } from "@/lib/content";
import { TestimonialsPreview } from "@/components/sections/testimonials-preview";
import { buildMetadata, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import { CalEmbed } from "@/components/ui/cal-embed";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { MentoringSessionsFeed } from "@/components/ui/mentoring-sessions-feed";
import { GoogleAdsTag, googleAdsTagEnabled } from "@/components/layout/google-ads-tag";

export const metadata: Metadata = buildMetadata({
  title: "Work With Me",
  description:
    "Work with Frances Coronel: career coaching for early and mid-career engineers, 1:1 coaching on working with AI coding agents, team workshops, AI dev tools advising and talks.",
  path: "/mentoring",
  ogImage: "/images/og/mentoring.jpg",
});

type PricingTier = {
  price: string;
  label: string;
  description: string;
  href: string;
  cta: string;
  featured: boolean;
};

// Prices here must match the cal.com event types they link to.
const pricingTiers: PricingTier[] = [
  {
    price: "$30",
    label: "30-Minute Call",
    description: "Quick career check-in or focused Q&A",
    href: "https://cal.com/francescoronel/mentoring",
    cta: "Book a call",
    featured: true,
  },
  {
    price: "$65",
    label: "1-Hour Call",
    description: "Deep dive on career strategy, a mock interview, or a resume and LinkedIn review",
    href: "https://cal.com/francescoronel/mentoring-hour",
    cta: "Book a call",
    featured: false,
  },
];

type Offer = {
  emoji: string;
  title: string;
  audience: string;
  description: string;
  price: string;
  href: string;
  cta: string;
};

// Offers beyond the bookable calls start with a conversation on the contact page.
const offers: Offer[] = [
  {
    emoji: "🤖",
    title: "AI Workflow Coaching",
    audience: "Engineers, PMs and designers",
    description:
      "One hour on your real setup. We get coding agents doing real work for you: prompts, configs, MCP servers, reviews and the habits that make agents worth trusting.",
    price: "From $150 per hour",
    href: "/contact",
    cta: "Ask about AI coaching",
  },
  {
    emoji: "🛠️",
    title: "Team Workshops",
    audience: "Engineering teams, or mixed teams of engineers, PMs and designers",
    description:
      "A hands-on workshop on working with coding agents across the whole software lifecycle, from idea to production, built from what I do every day on Slack's Agentic SDLC team.",
    price: "From $2,500",
    href: "/contact",
    cta: "Plan a workshop",
  },
  {
    emoji: "🧭",
    title: "AI Dev Tools Advising",
    audience: "Companies rolling out coding agents",
    description:
      "Help choosing, configuring and rolling out AI developer tools so they get used, not just bought: shared configs, internal catalogs, enablement days and cost controls.",
    price: "Custom",
    href: "/contact",
    cta: "Start a conversation",
  },
  {
    emoji: "🎤",
    title: "Talks & Panels",
    audience: "Conferences, companies and podcasts",
    description:
      "Talks on adopting agentic AI and on growing a career in tech, like my GitHub Universe talk on how a shared AI config became Slack's internal tool platform.",
    price: "Speaking fee plus travel",
    href: "/speaking",
    cta: "See past talks",
  },
];

const helpTopics = [
  { emoji: "🎤", text: "Ace the interview: mock hiring manager interviews, your \"tell me about yourself\", and STAR stories with real numbers" },
  { emoji: "📝", text: "Stand out on paper: resume and LinkedIn reviews that lead with impact, not responsibilities" },
  { emoji: "🎯", text: "Land your next role: job search strategy after a layoff, tiered applications, and referrals that actually convert" },
  { emoji: "📈", text: "Get unstuck and promoted: switching teams, building your case, and finding advocates" },
  { emoji: "🤖", text: "Stay relevant with AI: what to learn now that agents write the code, and how to show impact with them" },
  { emoji: "🦾", text: "Advocate for yourself: avoiding glue work and practical strategies for women and underrepresented engineers" },
  { emoji: "🔄", text: "Pivot into tech: bootcamp-to-career transitions and non-traditional paths" },
  { emoji: "🎙️", text: "Get on stage: pitch, prep, and deliver a conference talk" },
  { emoji: "💰", text: "Negotiate confidently: know your market value and make the ask" },
];

const expertiseAreas = [
  {
    title: "Working With AI Agents 🤖",
    topics: [
      "Coding agents across the whole software lifecycle",
      "Shared AI configs, skills and MCP servers for teams",
      "Bringing PMs, designers and other non-engineers along",
      "Reviewing agent work without becoming the bottleneck",
      "Keeping codebases healthy at agent scale",
    ],
  },
  {
    title: "Software Engineering Careers 💻",
    topics: [
      "Behavioral and hiring manager interview prep",
      "Resume and LinkedIn reviews",
      "Promotion planning and self-advocacy",
      "Avoiding glue work and staying on the technical track",
      "Bootcamp to career transitions",
    ],
  },
  {
    title: "Latinas & Community in Tech 🌎",
    topics: [
      "Navigating tech as a Latina or first-gen engineer",
      "Building and scaling Latinx ERGs",
      "Community building in the tech industry",
      "Finding mentors, sponsors and peers through Latina Dev",
    ],
  },
];

import mentoringData from "@/content/mentoring-sessions.json";
import { SectionHeader } from "@/components/ui/section-header";

export default function MentoringPage() {
  const { totalSessions, totalHours } = (mentoringData as { _meta: { totalSessions: number; totalHours: number } })._meta;
  const hoursDisplay = Math.floor(totalHours);
  const allTestimonials = getTestimonials();
  // Show testimonials from mentoring-related roles or just the first 6
  const mentoringTestimonials = allTestimonials
    .filter(
      (t) =>
        t.quote.toLowerCase().includes("mentor") ||
        t.quote.toLowerCase().includes("career") ||
        t.quote.toLowerCase().includes("guidance")
    )
    .slice(0, 6);
  const testimonials =
    mentoringTestimonials.length >= 3
      ? mentoringTestimonials
      : allTestimonials.slice(0, 6);

  return (
    <>
      {/* Hero */}
      <PageHeader
        label="Coaching, Workshops & Talks"
        heading="Work With Me 🤝🏽"
        description={`${totalSessions}+ coaching sessions and ${hoursDisplay}+ hours in. I coach engineers through interviews, promotions and job searches, and I help people and teams get real work done with AI coding agents. Real talk from someone who's been in the industry for ${YEARS_OF_EXPERIENCE}+ years and works on AI dev tools every day.`}
        aside={
          <Image
            src="/images/assets/speaking-hero-image.webp"
            alt="Speech bubbles illustration"
            width={400}
            height={400}
            className="h-auto w-[200px] object-contain drop-shadow-lg sm:w-[260px] md:w-[360px]"
            priority
            fetchPriority="high"
          />
        }
      >
        <div className="mt-6 rounded-xl border border-horchata-200 bg-white p-5 dark:border-navy-700 dark:bg-navy-800">
          <p className="text-sm font-bold text-navy-700 dark:text-horchata-200">
            Get the most out of our time:
          </p>
          <ul className="mt-2 space-y-1 text-sm text-navy-600 dark:text-white/70">
            <li>📝 Come with a specific goal or question in mind</li>
            <li>⏰ Show up on time. We&rsquo;ll hit the ground running</li>
          </ul>
        </div>
      </PageHeader>

      {/* Pricing Tiers — dark */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <p className="text-center text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Career Coaching
          </p>
          <h2 className="mt-1 text-center text-2xl font-bold text-navy-900 dark:text-horchata-100">
            Book a Call 💸
          </h2>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 max-w-2xl mx-auto">
            {pricingTiers.map((tier) => (
              <a
                key={tier.label}
                href={tier.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`group relative flex flex-col rounded-2xl border p-6 transition-shadow hover:shadow-lg ${
                  tier.featured
                    ? "border-horchata-400 bg-horchata-50 ring-2 ring-horchata-400 dark:border-horchata-500 dark:bg-navy-800 dark:ring-horchata-500"
                    : "border-horchata-200 bg-white dark:border-navy-700 dark:bg-navy-800"
                }`}
              >
                {tier.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-horchata-700 px-4 py-1 text-xs font-bold text-white shadow-md dark:bg-brand-fill dark:text-on-brand">
                    Most Popular
                  </span>
                )}
                <div className="mb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-navy-900 dark:text-horchata-100">
                      {tier.price}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-navy-700 dark:text-horchata-200">
                    {tier.label}
                  </p>
                </div>
                <p className="flex-1 text-sm text-navy-600 dark:text-white/70">
                  {tier.description}
                </p>
                <svg className="mt-4 h-5 w-5 self-end text-horchata-400 transition-colors group-hover:text-navy-900 dark:text-navy-500 dark:group-hover:text-horchata-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
              </a>
            ))}
          </div>

          <div className="mt-16 text-center">
            <SectionHeader label="Beyond 1:1 Calls" title="More Ways to Work Together 🤝🏽" size="md" />
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {offers.map((offer) => (
              <Link
                key={offer.title}
                href={offer.href}
                className="group flex flex-col rounded-2xl border border-line bg-surface-raised p-6 transition-shadow hover:shadow-lg"
              >
                <span className="text-3xl leading-none" aria-hidden="true">{offer.emoji}</span>
                <h3 className="mt-4 text-lg font-bold text-ink">{offer.title}</h3>
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-horchata-700 dark:text-accent-light">
                  {offer.audience}
                </p>
                <p className="mt-3 flex-1 text-sm text-ink-muted">{offer.description}</p>
                <p className="mt-4 text-sm font-bold text-ink">{offer.price}</p>
                <span className="mt-3 text-sm font-medium text-horchata-800 group-hover:text-horchata-700 dark:text-horchata-400 dark:group-hover:text-horchata-200">
                  {offer.cta} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Calendar Embed — light */}
      <section className="bg-horchata-50 py-16 dark:bg-navy-900">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Availability" title="Book a Session 📅" size="md" />
          <div className="mt-8">
            <CalEmbed />
          </div>
          <div className="mt-6">
            <a
              href="https://cal.com/francescoronel"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-horchata-300 px-6 py-2.5 text-sm font-medium text-navy-700 transition-colors hover:border-horchata-500 hover:bg-horchata-50 dark:border-navy-600 dark:text-horchata-200 dark:hover:bg-navy-800"
            >
              Book on cal.com
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
            </a>
          </div>
        </div>
      </section>

      {/* How I Can Help — dark */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                Career Coaching
              </p>
              <h2 className="mt-1 text-xl font-bold text-navy-900 dark:text-horchata-100 sm:text-3xl">What We Can Work On 🚀</h2>
            </div>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {helpTopics.map((topic) => (
              <div
                key={topic.text}
                className="flex items-center gap-3 rounded-xl border border-horchata-200 bg-white p-4 dark:border-navy-700 dark:bg-navy-800"
              >
                <span className="text-xl leading-none">{topic.emoji}</span>
                <p className="text-sm text-navy-700 dark:text-horchata-200">{topic.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Topic Expertise — light */}
      <section className="bg-horchata-50 py-16 md:py-20 dark:bg-navy-900">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Topics" title="Areas of Expertise 🎯" size="md" />
          <div className="mt-10 grid gap-6 md:gap-8 md:grid-cols-3">
            {expertiseAreas.map((area) => (
              <div key={area.title}>
                <h3 className="text-lg font-bold text-navy-900 dark:text-horchata-100">
                  {area.title}
                </h3>
                <ul className="mt-4 space-y-2">
                  {area.topics.map((topic) => (
                    <li
                      key={topic}
                      className="flex items-baseline gap-2 text-sm text-navy-600 dark:text-white/70"
                    >
                      <span className="inline-block h-1.5 w-1.5 flex-shrink-0 translate-y-[-1px] rounded-full bg-horchata-400" />
                      {topic}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mentoring Sessions Feed */}
      <MentoringSessionsFeed />

      {/* Testimonials — light */}
      <TestimonialsPreview
        testimonials={testimonials}
        heading="What Mentees Say 💬"
        sectionClassName="border-y border-horchata-200 bg-horchata-50 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-900"
      />

      {/* Refund Policy — dark */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Policies
          </p>
          <h2 className="mt-1 text-xl font-bold text-navy-900 dark:text-horchata-100">
            Refund Policy 📋
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-horchata-200 bg-white p-5 dark:border-navy-700 dark:bg-navy-800">
              <p className="font-medium text-navy-900 dark:text-horchata-100">
                No refunds
              </p>
              <p className="mt-1 text-sm text-navy-600 dark:text-white/70">
                All purchases are final
              </p>
            </div>
            <div className="rounded-xl border border-horchata-200 bg-white p-5 dark:border-navy-700 dark:bg-navy-800">
              <p className="font-medium text-navy-900 dark:text-horchata-100">
                Transferable
              </p>
              <p className="mt-1 text-sm text-navy-600 dark:text-white/70">
                Sessions can be transferred with written notice
              </p>
            </div>
          </div>
        </div>
      </section>

      <ConnectCTA variant="mentoring" />
      {/* Records the ad click so a later booking can be credited to the Google Ads campaign */}
      <GoogleAdsTag enabled={googleAdsTagEnabled()} />
    </>
  );
}

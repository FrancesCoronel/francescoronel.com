import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getBlogPostsByCategory, getOrganizations, getTestimonials, getCategoryMaps } from "@/lib/content";
import { SpeakingListClient } from "@/components/ui/speaking-list-client";
import { OrgLogo } from "@/components/ui/org-logo";
import { UpcomingEvents } from "@/components/ui/upcoming-events";
import { buildMetadata, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import { AlpacaTrot } from "@/components/ui/eggs/alpaca-trot";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { SectionHeader } from "@/components/ui/section-header";
import { PressSection } from "@/components/sections/press-section";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VideoEmbed } from "@/components/ui/video-embed";
import { InviteForm } from "@/components/ui/invite-form";
import { TestimonialCard } from "@/components/ui/testimonial-card";
import {
  EVENT_FORMAT_NOTE,
  SPEAKER_BIO,
  SPEAKER_HEADSHOT,
  SPEAKER_NAME,
  SPEAKER_PRONOUNS,
  SPEAKER_TITLE,
  organizerTestimonialSlugs,
  pastJudging,
  proofOrgSlugs,
  speakingOffers,
  talkEvents,
} from "@/lib/speaking";
import { TalkEventsJsonLd } from "@/components/layout/json-ld";

export const metadata: Metadata = buildMetadata({
  title: "Speaking",
  description:
    "Frances Coronel has spoken at 100+ events, from GitHub Universe to Dreamforce, on building with AI agents, developer productivity and Latinas in tech.",
  path: "/speaking",
  ogImage: false, // opengraph-image.tsx renders the share card
});

const upcomingEvents: { org: string; talk: string; date: string; url: string; description: string; links?: { label: string; url: string }[] }[] = [];

const featuredTalks = [
  { org: "GitHub Universe", orgSlug: "github", talk: "How a Shared AI Config Became Slack's Internal Tool Platform", postSlug: "github-universe-2026-ship-and-tell", image: "/images/speaking/github-universe-2026.jpeg", topics: ["AI", "Developer Productivity"] },
{ org: "Dreamforce", orgSlug: "dreamforce", talk: "Exploring AI Agents in Slack", postSlug: "speaking-at-dreamforce-exploring-ai-agents-in-slack", image: "/images/speaking/dreamforce.jpg", topics: ["AI", "Slack"] },
  { org: "Ripple", orgSlug: "ripple", talk: "Mujeres Fuertes: Honoring Latina Leadership in Tech", postSlug: "mujeres-fuertes-honoring-latina-leadership-in-tech-at-ripples-fireside-chat", image: "", topics: ["Latinx Leadership", "Diversity"] },
  { org: "Doximity", orgSlug: "doximity", talk: "Women of Color in Engineering Fireside Chat", postSlug: "reflections-on-my-fireside-chat-with-doximity-women-of-color-in-engineering", image: "", topics: ["Diversity", "Women in Engineering"] },
  { org: "Techqueria", orgSlug: "techqueria", talk: "Community & Career Growth at Salesforce Tower", postSlug: "celebrating-community-and-career-growth-with-techqueria-at-salesforce-tower", image: "", topics: ["Community", "Career Growth"] },
  { org: "Pluralsight", orgSlug: "pluralsight", talk: "The Unsuspecting Beauty & Complexity of Web Forms", postSlug: "the-unsuspecting-beauty-complexity-of-web-forms", image: "/images/speaking/pluralsight.png", topics: ["TypeScript", "Web Dev"] },
  { org: "Unidos US", orgSlug: "unidos-us", talk: "Latinas in Tech: Breaking the Digital Ceiling", postSlug: "latinas-in-tech", image: "/images/speaking/unidos-us.jpg", topics: ["Latinx in Tech", "Diversity"] },
  { org: "Asana", orgSlug: "asana", talk: "Real Talk: Diversity in Tech", postSlug: "real-talk-finding-your-voice-in-tech", image: "/images/speaking/asana.png", topics: ["Diversity", "Career"] },
  { org: "Stanford University", orgSlug: "stanford-university", talk: "Future of Work", postSlug: "", image: "", topics: ["Future of Work"] },
  { org: "LTX Fest", orgSlug: "ltx-fest", talk: "Latinx Level Up, LIT Rising Stars", postSlug: "ltx-fest", image: "/images/speaking/ltx-fest.png", topics: ["Latinx in Tech", "Career"] },
  { org: "Coro Northern California", orgSlug: "coro-northern-california", talk: "Women in Leadership Alumni Panel", postSlug: "coro-women-in-leadership-alumnae-panel", image: "/images/speaking/coro.jpg", topics: ["Women in Leadership", "Diversity"] },
  { org: "CodeNewbie", orgSlug: "codenewbie", talk: "What are Progressive Web Apps?", postSlug: "codenewbie-podcast-what-are-progressive-web-apps", image: "/images/speaking/codenewbie.png", topics: ["PWA", "Web Dev"] },
  { org: "Tech Intersections", orgSlug: "tech-intersections", talk: "Leveling Up on LinkedIn for Software Engineers", postSlug: "leveling-up-on-linkedin-for-software-engineers", image: "", topics: ["LinkedIn", "Career"] },
];

const DARK_SECTION =
  "border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950";
const LIGHT_SECTION = "bg-horchata-50 py-16 md:py-20 dark:bg-navy-900";

const roundDown = (n: number) => (n >= 100 ? Math.floor(n / 100) * 100 : Math.floor(n / 10) * 10);

export default function SpeakingPage() {
  const speakingPosts = getBlogPostsByCategory("speaking");
  const organizations = getOrganizations();
  const testimonials = getTestimonials();
  const organizerTestimonials = organizerTestimonialSlugs
    .map((slug) => testimonials.find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => t != null);

  const posts = speakingPosts.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    date: p.date,
    readingTime: p.readingTime,
    featuredImage: p.featuredImage,
    cardEmoji: p.cardEmoji,
    cardImage: p.cardImage,
    categories: p.categories,
  }));

  const { categoryImages } = getCategoryMaps();
  const pressPosts = getBlogPostsByCategory("press");

  // Get logos for featured talk orgs (match by slug first, then name)
  const featuredWithLogos = featuredTalks.map((ft) => {
    const org = organizations.find((o) => o.slug === ft.orgSlug) ||
      organizations.find((o) => o.name.toLowerCase() === ft.org.toLowerCase());
    return { ...ft, logo: org?.logo || "", orgUrl: org?.url || "" };
  });

  const proofOrgs = proofOrgSlugs
    .map((slug) => organizations.find((o) => o.slug === slug))
    .filter((o): o is NonNullable<typeof o> => o != null);

  const stats = [
    { value: `${roundDown(speakingPosts.length)}+`, label: "events since 2015" },
    { value: `${YEARS_OF_EXPERIENCE}+`, label: "years in industry" },
    { value: `${roundDown(new Set(speakingPosts.flatMap((p) => p.organizations)).size)}+`, label: "organizations have hosted me" },
  ];

  return (
    <>
      <TalkEventsJsonLd events={talkEvents} />
      {/* Hero */}
      <PageHeader
        label="Events"
        heading={
          <>
            Speaking <AlpacaTrot />
          </>
        }
        description="I give talks and join panels about building with AI agents, bringing AI into how a whole company works, and growing as a Latina in tech. Find me at developer conferences, with engineering teams and on podcasts. 🎙️"
        aside={
          <AlpacaTrot
            trigger="speaking_image"
            className="block rounded-2xl transition-transform hover:-rotate-3 active:scale-95 motion-reduce:transition-none"
          >
            <Image
              src="/images/assets/speaking-microphone.png"
              alt="3D microphone illustration"
              width={400}
              height={400}
              className="h-auto w-[200px] object-contain drop-shadow-lg sm:w-[260px] md:w-[360px]"
              priority
              fetchPriority="high"
            />
          </AlpacaTrot>
        }
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="#invite" size="lg">
            Invite me to your event <span aria-hidden="true">&rarr;</span>
          </ButtonLink>
          <ButtonLink href="#past-events" variant="secondary" size="lg">
            See past events
          </ButtonLink>
        </div>
      </PageHeader>

      {/* Upcoming Events */}
      <UpcomingEvents events={upcomingEvents} />

      {/* Invite me: what I offer */}
      <section id="invite" aria-labelledby="invite-heading" className={`scroll-mt-20 ${DARK_SECTION}`}>
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader
            id="invite-heading"
            label="Invite Me"
            title={<>Invite Me to Speak, Teach or Join a Panel <span className="whitespace-nowrap">🙌🏽</span></>}
          />
          <p className="mt-4 max-w-2xl text-base text-ink-muted sm:text-lg">
            Developer conferences first, then engineering teams, podcasts and community events. Tell me about yours and I&apos;ll reply within a week.
          </p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {speakingOffers.map((offer, i) => {
              const text = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <span className={i === 0 ? "text-5xl" : "text-3xl"} aria-hidden="true">
                      {offer.emoji}
                    </span>
                    {offer.highlight && <Badge size="md">{offer.highlight}</Badge>}
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                    {offer.kind}
                  </p>
                  <h3 className={`font-bold text-ink ${i === 0 ? "text-2xl" : "text-lg"}`}>{offer.title}</h3>
                  <p className="text-sm text-ink-muted">{offer.description}</p>
                </>
              );
              return (
                <li key={offer.id} className={i === 0 ? "sm:col-span-2" : undefined}>
                  <Card
                    className={`flex h-full flex-col gap-3 p-6 ${i === 0 ? "border-horchata-400 dark:border-accent-light/60" : ""}`}
                  >
                    {offer.video ? (
                      // The talk's recording sits beside its pitch on wide screens, above it on phones
                      <div className="flex flex-col gap-5 lg:flex-row-reverse lg:items-center lg:gap-8">
                        <div className="lg:w-1/2 lg:shrink-0">
                          <VideoEmbed
                            youtubeId={offer.video.youtubeId}
                            title={offer.video.title}
                            poster={offer.video.poster}
                            posterAlt={offer.video.posterAlt}
                            sizes="(min-width: 1024px) 420px, (min-width: 640px) 90vw, 100vw"
                          />
                        </div>
                        <div className="flex flex-col gap-3">{text}</div>
                      </div>
                    ) : (
                      text
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
          <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-base font-medium text-ink">
              <span aria-hidden="true">📍 </span>
              {EVENT_FORMAT_NOTE}
            </p>
            <ButtonLink href="#invite-form" size="lg" className="shrink-0">
              Send an invite <span aria-hidden="true">&rarr;</span>
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Invite form */}
      <section id="invite-form" aria-labelledby="invite-form-heading" className={`scroll-mt-20 ${LIGHT_SECTION}`}>
        <div className="mx-auto grid max-w-[var(--container-max)] gap-12 px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <SectionHeader id="invite-form-heading" label="Let's Do This" title="Send an Invite 💌" />
            <p className="mt-4 text-base text-ink-muted sm:text-lg">
              Share a few details and I&apos;ll get back to you within a week. The more you tell me about your event, the faster I can say yes.
            </p>
            <div className="mt-10">
              <InviteForm />
            </div>
          </div>

          {/* Speaker kit: what organizers need for the program and promo */}
          <aside id="speaker-kit" aria-labelledby="speaker-kit-heading" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
            <Card className="overflow-hidden">
              <Image
                src={SPEAKER_HEADSHOT.src}
                alt={SPEAKER_HEADSHOT.alt}
                width={SPEAKER_HEADSHOT.width}
                height={SPEAKER_HEADSHOT.height}
                sizes="(min-width: 1024px) 340px, 100vw"
                className="aspect-[4/5] h-auto w-full object-cover object-top"
              />
              <div className="p-6">
                <SectionHeader id="speaker-kit-heading" label="For Organizers" title="Speaker Kit 📎" size="sm" as="h3" />
                <p className="mt-3 text-sm font-semibold text-ink">
                  {SPEAKER_NAME} ({SPEAKER_PRONOUNS})
                </p>
                <p className="text-sm text-ink-muted">{SPEAKER_TITLE}</p>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted">{SPEAKER_BIO}</p>
                <div className="mt-6 flex flex-col gap-3">
                  {/* Plain links: these are files, not pages for the router */}
                  <a href={SPEAKER_HEADSHOT.src} download="frances-coronel-headshot.jpg" className={buttonClasses({ variant: "secondary" })}>
                    Download headshot
                  </a>
                  <a href="/speaker-kit.txt" className={buttonClasses({ variant: "secondary" })}>
                    Bio and talks as text
                  </a>
                </div>
              </div>
            </Card>
          </aside>
        </div>
      </section>

      {/* Proof */}
      <section aria-labelledby="proof-heading" className={DARK_SECTION}>
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader id="proof-heading" label="Track Record" title="Why Organizers Say Yes ✨" />
          <dl className="mt-10 grid gap-4 sm:grid-cols-3">
            {stats.map((s) => (
              <Card key={s.label} className="flex flex-col-reverse px-6 py-5">
                <dt className="text-sm text-ink-muted">{s.label}</dt>
                <dd className="text-3xl font-bold text-ink">{s.value}</dd>
              </Card>
            ))}
          </dl>

          <div className="mt-12">
            <div>
              <h3 className="text-lg font-bold text-ink">I&apos;ve spoken at 🎤</h3>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                {proofOrgs.map((org) => (
                  <li key={org.slug}>
                    <Link
                      href={`/organizations/${org.slug}`}
                      className="flex h-full flex-col items-center gap-2 rounded-xl border border-line bg-surface-raised p-3 text-center text-xs font-medium text-ink-muted transition-colors hover:border-horchata-400 hover:text-ink dark:hover:border-navy-500"
                    >
                      <OrgLogo
                        src={org.logo}
                        orgUrl={org.url}
                        name={org.name}
                        decorative
                        size={32}
                        className="h-8 w-8 object-contain"
                        avatarClassName="h-8 w-8 text-sm"
                      />
                      {org.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {organizerTestimonials.length > 0 && (
            <div className="mt-12">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <h3 className="text-lg font-bold text-ink">What people say 💬</h3>
                <Link
                  href="/testimonials"
                  className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
                >
                  See all testimonials →
                </Link>
              </div>
              <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {organizerTestimonials.map((t) => (
                  <TestimonialCard key={t.slug} testimonial={t} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Featured Talks Grid */}
      <section className={LIGHT_SECTION}>
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Highlights" title="Featured Talks 🎤" size="sm" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredWithLogos.map((talk) => {
              const href = talk.postSlug
                ? `/posts/${talk.postSlug}`
                : talk.orgUrl || `/organizations/${talk.orgSlug}`;

              return (
                <Link
                  key={talk.org + talk.talk}
                  href={href}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-line bg-surface-raised transition-all hover:border-horchata-400 hover:shadow-lg dark:hover:border-navy-500"
                >
                  <div className="flex items-start gap-4 p-5">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-horchata-50 dark:bg-navy-700">
                      <OrgLogo
                        src={talk.logo}
                        orgUrl={talk.orgUrl}
                        name={talk.org}
                        size={32}
                        className="h-8 w-8 object-contain"
                        avatarClassName="h-8 w-8 text-sm"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-navy-600 dark:text-horchata-400">
                        {talk.org}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-navy-900 group-hover:text-horchata-700 dark:text-horchata-100 dark:group-hover:text-horchata-300">
                        {talk.talk}
                      </p>
                      {talk.topics.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {talk.topics.map((topic) => (
                            <span key={topic} className="rounded-full bg-horchata-100 px-2 py-0.5 text-xs font-medium text-horchata-800 dark:bg-navy-700 dark:text-horchata-300">
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <h3 className="mt-12 text-lg font-bold text-ink">Past judging 🧑🏽‍⚖️</h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pastJudging.map((role) => (
              <li key={role.event}>
                <Link
                  href={`/posts/${role.postSlug}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-surface-raised p-5 transition-colors hover:border-horchata-400 dark:hover:border-navy-500"
                >
                  <span className="text-xs font-medium text-ink-muted">{role.years}</span>
                  <span className="mt-0.5 text-sm font-bold text-ink group-hover:text-horchata-700 dark:group-hover:text-horchata-300">
                    {role.event}
                  </span>
                  <span className="mt-1 text-sm text-ink-muted">{role.detail}</span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Press sits inside Featured Talks so the light/dark sections keep alternating */}
          <PressSection posts={pressPosts.slice(0, 3)} total={pressPosts.length} categoryImages={categoryImages} bare />
        </div>
      </section>

      {/* Past Events */}
      <section id="past-events" className={`scroll-mt-20 ${DARK_SECTION}`}>
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Archive
          </p>
          <h2 className="mt-1 text-lg font-bold text-navy-900 dark:text-horchata-100 sm:text-2xl">
            Past Events 📅 <span className="text-base font-normal text-navy-600 dark:text-white/60 sm:text-lg">({posts.length})</span>
          </h2>
          <div className="mt-10">
            <SpeakingListClient posts={posts} categoryImages={categoryImages} />
          </div>
        </div>
      </section>

      <ConnectCTA variant="speaking" />
    </>
  );
}

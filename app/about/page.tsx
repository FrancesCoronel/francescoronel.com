import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  getExperiences,
  getEducation,
  getAwards,
  getOrganizationsByActivity,
  getOrganizationByName,
  getTestimonials,
  getAllBlogPosts,
  getBlogPostsByCategory,
  getCategoryMaps,
  getTagHref,
  EXCLUDED_FROM_FEATURED_ORGS,
} from "@/lib/content";
import skills from "@/content/skills.json";
import mentoringData from "@/content/mentoring-sessions.json";
import { blogPostStat, roundDown } from "@/lib/stats";
import { SKILL_GROUPS } from "@/lib/skill-groups";
import { buildMetadata, pageOgImage, HEADSHOT, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import { PageHeader } from "@/components/ui/page-header";
import { BioSection } from "@/components/sections/bio-section";
import { Timeline } from "@/components/ui/timeline";
import { TimelineSection } from "@/components/sections/timeline-section";
import { LanguagesSection } from "@/components/sections/languages-section";
import { MemojiSection } from "@/components/sections/memoji-section";
import { LifeSection } from "@/components/sections/life-section";
import { SkillIcon, getSkillUrl, getSkillEmoji, hasSkillIcon } from "@/components/ui/skill-icon";
import { AwardsSection } from "@/components/sections/awards-section";
import { PressSection } from "@/components/sections/press-section";
import { OrganizationsPreview } from "@/components/sections/organizations-preview";
import { TestimonialsPreview } from "@/components/sections/testimonials-preview";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { buttonClasses } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionJumpNav } from "@/components/ui/section-jump-nav";
import { ProfilePageJsonLd } from "@/components/layout/json-ld";

const ABOUT_DESCRIPTION =
  "Frances Coronel is a product engineer turned developer experience AI engineer on Slack's Agentic SDLC team, writing and speaking about how companies adopt agentic AI. Proud Peruvian-American.";

export const metadata: Metadata = buildMetadata({
  title: "About",
  description: `${ABOUT_DESCRIPTION} 👩🏽‍💻`,
  path: "/about",
  ogImage: pageOgImage("/images/og/about.jpg"),
});

const awardBlogPosts: Record<string, string> = {
  "latinos-40-under-40": "",
  "goldman-sachs-small-businesses-student-challenge-winner": "discover-goldman-sachs",
  "abc7-news-latino-heritage-month": "abc7-news-latino-heritage-month",
  "sentry-open-source-grant": "sentry-open-source-grant",
  "grow-with-google-udacity-scholarship": "grow-with-google-udacity-scholarship",
  "scholarship-recipient-cra-women-grad-cohort-workshop": "scholarship-recipient-cra-women-grad-cohort-workshop",
  "project-alloy-grant-recipient": "project-alloy-grant-recipient",
  "fellow-student-research-conference-and-luncheon-virginia-space-grant-consortium": "fellow-student-research-conference-and-luncheon-virginia-space-grant-consortium",
  "the-connector-award-by-the-buildies": "the-connector-award-by-the-buildies",
  "ricardo-salinas-scholar": "aspen-executive-seminar-on-leadership",
  "canvas-mentorship-cohort-awardee": "canvas-mentorship-accelerator",
  "best-device-privacy-hack-kent-hack-enough": "kent-hack-enough",
  "treehacks-dropbox-social-impact": "treehacks",
};

/** Shareable outcomes from the Agentic SDLC role (numbers already public in the case studies, the GitHub Universe recap, the WAVE post and content/experience.json). */
const AGENTIC_ROLE_HREF = "/experience/senior-software-engineer-agentic-sdlc";
const AI_OUTCOMES = [
  { stat: "350+", label: "People at Tidepool Day", sublabel: "A full day of AI tooling I led", icon: "🌊" },
  { stat: "310", label: "AI tools in the catalog I lead", sublabel: "Up from 85, plus 60 MCP servers", icon: "🗂️" },
  { stat: "22", label: "Engineers in WAVE", sublabel: "The AI champions program I run", icon: "🧑🏽‍💻" },
  { stat: "12", label: "Team repos set up with Speck", sublabel: "Slack's coding agent", icon: "🤖" },
  { stat: "98%", label: "Team AI traffic on the gateway", sublabel: "Up from 5.5% in eight weeks", icon: "🚦" },
  { stat: "19x", label: "More merged PRs in 2026 than 2025", sublabel: "Across 70+ repos, up from 4", icon: "🚀" },
];

type Stat = { stat: string; label: string; sublabel: string; icon: string; href: string };

function StatCard({ stat, label, sublabel, icon, href }: Stat) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-5 rounded-2xl border border-line bg-surface-raised px-6 py-5 transition-all hover:border-horchata-400 shadow-card hover:shadow-card-hover dark:hover:border-navy-500"
    >
      <span className="text-3xl" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <p className="text-3xl font-bold text-navy-900 group-hover:text-horchata-700 dark:text-horchata-100 dark:group-hover:text-horchata-400">
          {stat}
        </p>
        <p className="mt-0.5 text-sm font-medium text-navy-700 dark:text-white/80">{label}</p>
        <p className="mt-1 text-xs text-navy-600 dark:text-white/60">{sublabel}</p>
      </div>
    </Link>
  );
}

const bioVariants = [
  {
    label: "Short Bio",
    content: (
      <p>
        Senior Software Engineer on Slack&apos;s Agentic SDLC team, helping engineers
        and non-engineers build with AI agents across the whole software lifecycle.
        {YEARS_OF_EXPERIENCE}+ years in industry, former engineering manager, MS in
        Computer Science from Cornell Tech, and speaker at 100+ events.
      </p>
    ),
  },
  {
    label: "Social Media",
    content: (
      <p>
        Agentic SDLC @ Slack 👩🏽‍💻 | Writing &amp; speaking on AI adoption 🎤 |
        AI is fertilizer, so learn to prune 🌳 | 40 Under 40 Latinos in Bay Area 🌉 |
        Corgi Mom 🐕
      </p>
    ),
  },
  {
    label: "First Person",
    content: (
      <>
        <p>
          Hi! I&apos;m Frances Coronel, a Senior Software Engineer on Slack&apos;s Agentic
          SDLC team, a speaker, and a proud Corgi mom.
        </p>
        <p>
          I hold a Bachelor&apos;s in Computer Science from Hampton University and a Master&apos;s
          in Computer Science from Cornell Tech. I&apos;ve been working full-time as a software
          engineer since 2017, starting in frontend engineering with React and TypeScript.
        </p>
        <p>
          I&apos;m currently on Slack&apos;s Agentic SDLC team, bringing AI agents into
          every step of how software gets built, from idea to production. I help engineers
          work through semi-autonomous coding agents, and I help PMs, designers, and everyone
          else confidently use those same tools alongside them. I build features for Speck,
          Slack&apos;s coding agent, and lead the catalog where people at Slack find AI tools
          and learn to use them. I also run WAVE, a champions program for engineers. I led
          Tidepool Day, a full day of AI tooling with Anthropic for 350+ people, and I spoke about AI at
          GitHub Universe. Before that, I led a team as an Engineering Manager on Slack Lists.
        </p>
        <p>
          Honestly, I love this work. The industry is a roller coaster right now, and you just
          have to be willing to have fun on the ride. Lifting up my community matters just as
          much to me: I&apos;ve mentored hundreds of engineers and spoken at 100+ events, lately
          on AI adoption.
        </p>
        <p>
          As a proud Peruvian-American from Norfolk, Virginia, I care about making technical
          leadership more accessible, especially for Latinas and underrepresented engineers.
          I now live in the Bay Area with my two Corgis, Luna and Sueño, and my partner Andrew.
        </p>
      </>
    ),
  },
  {
    label: "Third Person",
    content: (
      <>
        <p>
          Frances Coronel is a Senior Software Engineer on Slack&apos;s Agentic
          SDLC team, a speaker, and a proud Corgi mom.
        </p>
        <p>
          She holds a Bachelor&apos;s in Computer Science from Hampton University and a Master&apos;s
          in Computer Science from Cornell Tech. She has been working full-time as a software
          engineer since 2017, starting in frontend engineering with React and TypeScript.
        </p>
        <p>
          She currently works on Slack&apos;s Agentic SDLC team, bringing AI agents into
          every step of how software gets built, from idea to production. She helps engineers
          work through semi-autonomous coding agents, and helps PMs, designers, and everyone
          else confidently use those same tools alongside them. She builds features for
          Speck, Slack&apos;s coding agent, and leads the catalog where people at Slack find AI
          tools and learn to use them. She also runs WAVE, a champions program for engineers.
          She led Tidepool Day, a full day of AI tooling with Anthropic for 350+ people, and spoke about AI at GitHub
          Universe. Before that, she led a team as an Engineering Manager on Slack Lists.
        </p>
        <p>
          Lifting up her community matters just as much to Frances: she has mentored hundreds
          of engineers and spoken at 100+ events, most recently on AI adoption.
        </p>
        <p>
          As a proud Peruvian-American from Norfolk, Virginia, Frances cares about making
          technical leadership more accessible, especially for Latinas and underrepresented
          engineers. She now lives in the Bay Area with her two Corgis, Luna and Sueño,
          and her partner Andrew.
        </p>
      </>
    ),
  },
  {
    label: "Press",
    colSpan: 2,
    content: (
      <>
        <p>
          Frances Coronel is a Senior Software Engineer on Slack&apos;s Agentic SDLC
          team, where she brings AI agents into every step of how software gets
          built, for engineers and non-engineers alike. She writes and speaks about
          how companies adopt agentic AI at scale, including her essay
          &ldquo;AI Is Fertilizer. Now We Have to Learn to Prune.&rdquo;
        </p>
        <p>
          With {YEARS_OF_EXPERIENCE}+ years in industry, Frances started as a product
          engineer, shipping features used by millions of people at Slack, before moving
          into developer experience and AI tooling. She led Tidepool Day, a full day of
          AI tooling for 350+ people, and spoke at GitHub Universe about how a shared AI
          config became Slack&apos;s internal tool platform.
        </p>
        <p>
          A proud Peruvian-American, Frances is also a speaker, mentor, and
          diversity advocate who has mentored hundreds of engineers and spoken
          at more than 100 events. Originally from Norfolk, Virginia, Frances
          now lives in the Bay Area with her two Corgis, Luna and Sueño,
          and her partner Andrew.
        </p>
      </>
    ),
  },
];

export default function AboutPage() {
  const experiences = getExperiences();
  const education = getEducation();
  const mentoringSessionCount = roundDown((mentoringData as { _meta: { totalSessions: number } })._meta.totalSessions);
  const speakingCount = roundDown(getBlogPostsByCategory("speaking").length);
  const pressPosts = getBlogPostsByCategory("press");
  const { categoryImages } = getCategoryMaps();
  const yearsOfExperience = YEARS_OF_EXPERIENCE;
  const awardsCount = roundDown(getAwards().length);
  const testimonialsCount = roundDown(getTestimonials().length);
  const allOrganizations = getOrganizationsByActivity();
  const awards = getAwards().map((a) => {
    const org = allOrganizations.find(
      (o) => o.name.toLowerCase() === a.organization.toLowerCase()
    );
    return { ...a, orgLogo: org?.logo ?? "" };
  });
  const organizations = allOrganizations
    .filter((o) => o.logo && !EXCLUDED_FROM_FEATURED_ORGS.has(o.slug))
    .slice(0, 10);
  const testimonials = getTestimonials()
    .filter((t) => t.featured)
    .slice(0, 3);
  const displayTestimonials =
    testimonials.length > 0 ? testimonials : getTestimonials().slice(0, 3);

  const experienceItems = experiences.filter((exp) => exp.type !== "project").map((exp) => {
    const org = getOrganizationByName(exp.company);
    return {
      title: exp.title,
      subtitle: exp.company,
      subtitleHref: org ? `/organizations/${org.slug}` : undefined,
      logo: exp.companyLogo,
      slug: exp.slug,
      startDate: exp.startDate,
      endDate: exp.endDate,
      description: exp.description,
      linkPrefix: "/experience",
    };
  });

  const toEducationItem = (edu: (typeof education)[number]) => {
    const org = getOrganizationByName(edu.institution);
    return {
      title: edu.degree || edu.institution,
      subtitle: edu.institution,
      subtitleHref: org ? `/organizations/${org.slug}` : undefined,
      logo: edu.logo,
      slug: edu.slug,
      startDate: edu.startDate,
      endDate: edu.endDate,
      description: edu.description,
      linkPrefix: "/education",
    };
  };
  const educationItems = education.filter((edu) => edu.type !== "program").map(toEducationItem);
  const programItems = education.filter((edu) => edu.type === "program").map(toEducationItem);

  return (
    <>
      <ProfilePageJsonLd description={ABOUT_DESCRIPTION} />
      {/* Hero */}
      <PageHeader
        label="Engineer, Writer & Speaker"
        heading="About 👩🏽‍💻"
        description={`I'm Frances Coronel, a product engineer turned developer experience AI engineer with ${YEARS_OF_EXPERIENCE}+ years in industry. On Slack's Agentic SDLC team, I build the AI tooling, MCP servers and agent workflows that help engineers and everyone else work with AI agents, and I write and speak about what that takes. I care deeply about making technical leadership more accessible, especially for Latinas and underrepresented people in tech.`}
        aside={
          <div className="h-56 w-56 overflow-hidden rounded-full bg-horchata-100 ring-4 ring-horchata-200 dark:bg-navy-700 dark:ring-navy-600 sm:h-72 sm:w-72 md:h-96 md:w-96">
            <Image
              src={HEADSHOT.src}
              alt={HEADSHOT.alt}
              width={384}
              height={384}
              className="h-full w-full object-cover"
              priority
              fetchPriority="high"
            />
          </div>
        }
      >
        <a
          href="https://linkedin.com/in/francescoronel"
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({ className: "mt-6" })}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
          </svg>
          Follow on LinkedIn
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
        </a>
      </PageHeader>

      <SectionJumpNav
        links={[
          { id: "bio", label: "Bio" },
          { id: "experience", label: "Experience" },
          { id: "education", label: "Education" },
          { id: "life", label: "Life" },
          { id: "awards", label: "Awards" },
          { id: "skills", label: "Skills" },
          { id: "testimonials", label: "Testimonials" },
        ]}
      />

      {/* Bio */}
      <div id="bio" className="scroll-mt-32">
        <BioSection variants={bioVariants} />
      </div>

      {/* Experience Timeline */}
      <TimelineSection
        id="experience"
        label="Career"
        heading="Experience 💼"
        items={experienceItems}
        collapseAfter={5}
        noun="roles"
      />

      {/* Education Timeline */}
      <TimelineSection
        id="education"
        label="Education"
        heading="Education 🎓"
        items={educationItems}
        dark
      >
        {programItems.length > 0 && (
          <div id="programs" className="mt-16 scroll-mt-32">
            <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
              Programs
            </p>
            <h2 className="mt-1 text-lg font-bold text-navy-900 dark:text-horchata-100 sm:text-2xl">
              Leadership &amp; Learning 🚀
            </h2>
            <div className="mt-8">
              <Timeline items={programItems} />
            </div>
          </div>
        )}
      </TimelineSection>

      {/* Languages */}
      <LanguagesSection />

      {/* Photos with Andrew (same light band as Languages) */}
      <LifeSection />

      {/* Memoji */}
      <MemojiSection />

      {/* Awards */}
      <div id="awards" className="scroll-mt-32">
        <AwardsSection awards={awards} blogPostMap={awardBlogPosts} />
      </div>

      {/* Press */}
      <PressSection posts={pressPosts.slice(0, 6)} total={pressPosts.length} categoryImages={categoryImages} />

      {/* Skills */}
      <section id="skills" className="scroll-mt-32 py-16 md:py-20">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Expertise
          </p>
          <h2 className="mt-1 text-lg font-bold text-navy-900 dark:text-horchata-100 sm:text-2xl">
            Skills &amp; Technologies 🛠️
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {SKILL_GROUPS.map((group) => (
              <div key={group.category}>
                <h3 className="text-base font-bold text-navy-900 dark:text-horchata-100">
                  {group.title}
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {skills.filter((skill) => skill.category === group.category).map((skill) => {
                    // Skills are tags: link to the tag page when one exists
                    const url = getTagHref(skill.slug) ?? getSkillUrl(skill.slug);
                    const emoji = getSkillEmoji(skill.slug);
                    const isInternal = url?.startsWith("/");
                    const inner = (
                      <>
                        <SkillIcon slug={skill.slug} size={18} />
                        {emoji && !hasSkillIcon(skill.slug) && (
                          <span className="text-base leading-none" aria-hidden="true">{emoji}</span>
                        )}
                        {skill.name}
                      </>
                    );
                    const cls = "inline-flex items-center gap-2 rounded-full border border-horchata-200 bg-white px-4 py-2 text-sm font-medium text-navy-700 transition-colors hover:border-horchata-400 hover:bg-horchata-50 dark:border-navy-700 dark:bg-navy-800 dark:text-horchata-200 dark:hover:border-navy-500 dark:hover:bg-navy-700 dark:hover:text-white";
                    let pill;
                    if (!url) pill = <span className={cls + " cursor-default"}>{inner}</span>;
                    else if (isInternal) pill = <Link href={url} className={cls}>{inner}</Link>;
                    else pill = <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
                    return <li key={skill.slug}>{pill}</li>;
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Organizations */}
      <OrganizationsPreview organizations={organizations} />

      {/* Testimonials */}
      <div id="testimonials" className="scroll-mt-32">
        <TestimonialsPreview testimonials={displayTestimonials} sectionClassName="border-y border-horchata-200 bg-horchata-50 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-900" />
      </div>

      {/* Stats */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <div className="mb-10 text-center">
            <SectionHeader label="By the Numbers" title="Impact at a Glance 📊" />
          </div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-ink-muted">AI work outcomes</h3>
          <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AI_OUTCOMES.map((item) => <StatCard key={item.label} {...item} href={AGENTIC_ROLE_HREF} />)}
          </div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-ink-muted">Community and career</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { stat: blogPostStat(), label: "Blog posts", sublabel: "Published since 2013", icon: "✍🏽", href: "/posts" },
              { stat: `${speakingCount}+`, label: "Speaking events", sublabel: "At conferences since 2015", icon: "🎤", href: "/speaking" },
              { stat: `${yearsOfExperience}+`, label: "Years of experience", sublabel: "Full-time in industry", icon: "💼", href: "#experience" },
              { stat: `${awardsCount}+`, label: "Awards & recognition", sublabel: "From organizations & publications", icon: "🏆", href: "/awards" },
              { stat: `${testimonialsCount}+`, label: "Testimonials", sublabel: "From teammates, mentees & leaders", icon: "⭐", href: "/testimonials" },
              { stat: `${mentoringSessionCount}+`, label: "Coaching sessions", sublabel: "1:1 with engineers since 2015", icon: "💬", href: "/mentoring" },
            ].map((item) => <StatCard key={item.label} {...item} />)}
          </div>
        </div>
      </section>

      <ConnectCTA variant="hire" />
    </>
  );
}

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
import { buildMetadata, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import { PageHeader } from "@/components/ui/page-header";
import { BioSection } from "@/components/sections/bio-section";
import { Timeline } from "@/components/ui/timeline";
import { TimelineSection } from "@/components/sections/timeline-section";
import { LanguagesSection } from "@/components/sections/languages-section";
import { MemojiSection } from "@/components/sections/memoji-section";
import { SkillIcon, getSkillUrl, getSkillEmoji, hasSkillIcon } from "@/components/ui/skill-icon";
import { AwardsSection } from "@/components/sections/awards-section";
import { PressSection } from "@/components/sections/press-section";
import { OrganizationsPreview } from "@/components/sections/organizations-preview";
import { TestimonialsPreview } from "@/components/sections/testimonials-preview";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { buttonClasses } from "@/components/ui/button";
import { SectionJumpNav } from "@/components/ui/section-jump-nav";
import { OnStageSection, type StagePhoto } from "@/components/sections/on-stage-section";
import { ShowMore } from "@/components/ui/show-more";

export const metadata: Metadata = buildMetadata({
  title: "About",
  description:
    "Frances Coronel is a Senior Software Engineer on Slack's Agentic SDLC team, writing and speaking about how companies adopt agentic AI. Former engineering manager and proud Peruvian-American. 👩🏽‍💻",
  path: "/about",
  ogImage: "/images/og/about.jpg",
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

/** The awards shown as picture cards, most impressive first. The rest sit behind "Show more" */
const FEATURED_AWARDS = [
  "latinos-40-under-40",
  "ricardo-salinas-scholar",
  "sentry-open-source-grant",
  "abc7-news-latino-heritage-month",
  "the-connector-award-by-the-buildies",
];

const AWARD_IMAGE_FALLBACKS: Record<string, string> = {
  "ricardo-salinas-scholar":
    "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/63b28f4e6c21e65fd41857f2_PXL_20220125_031653685-rotated-e1670533100266.jpeg",
};

const STAGE_PHOTOS: StagePhoto[] = [
  { src: "/images/speaking/github-universe-2026.jpeg", alt: "Frances presenting on stage at GitHub Universe", caption: "GitHub Universe 2026", talk: "How a shared AI config became Slack's internal tool platform", href: "/posts/github-universe-2026-ship-and-tell" },
  { src: "/images/speaking/dreamforce.jpg", alt: "Frances speaking at a podium at Dreamforce", caption: "Dreamforce", talk: "Exploring AI agents in Slack", href: "/posts/speaking-at-dreamforce-exploring-ai-agents-in-slack" },
  { src: "/images/speaking/futura-fest-2026.jpeg", alt: "Frances with fellow panelists at Futura Fest", caption: "Futura Fest 2026", talk: "Leadership without permission", href: "/posts/futura-fest-2026" },
  { src: "/images/speaking/salesforce-futureforce-2026.webp", alt: "A crowd of interns at Salesforce Futureforce", caption: "Salesforce Futureforce 2026", talk: "Presenting to the intern class", href: "/posts/presenting-to-salesforce-futureforce-interns-2026" },
  { src: "/images/speaking/github-universe-2026-slack-crew.jpeg", alt: "Frances with the Slack crew at GitHub Universe", caption: "With the Slack crew", talk: "GitHub Universe 2026", href: "/posts/github-universe-2026-ship-and-tell" },
  { src: "/images/speaking/unidos-us.jpg", alt: "A room full of attendees at a UnidosUS event", caption: "UnidosUS", talk: "Latinas in tech: breaking the digital ceiling", href: "/posts/latinas-in-tech" },
];

/** Skills shown up front; the rest sit behind "Show more" */
const FEATURED_SKILLS = [
  "ai-agents", "agentic-coding", "mcp", "claude-code", "ai-developer-tools", "product-engineering", "typescript", "react", "next", "nodejs", "python", "design-systems",
  "web-accessibility", "growth-engineering", "open-source", "public-speaking", "mentoring",
  "teaching", "community-building",
];

/** Teaching gigs and side roles go behind "Show more" so full-time roles lead */
const isSideRole = (title: string, company: string) =>
  company === "The Coronel Estates" || /mentor|instructor|ambassador|curriculum|intern/i.test(title);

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
          else confidently use those same tools alongside them. I also work on how agents show
          up in Slack and on the infrastructure underneath, like our model gateway, token costs,
          and new model rollouts. I led Tidepool Day, a full day
          of AI tooling with Anthropic for 350+ people, and I spoke about AI at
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
          else confidently use those same tools alongside them. She also works on how agents
          show up in Slack and on the infrastructure underneath, like the model gateway, token
          costs, and new model rollouts. She led Tidepool Day, a full
          day of AI tooling with Anthropic for 350+ people, and spoke about AI at GitHub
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
  const roundDown = (n: number) => n >= 1000 ? Math.floor(n / 1000) * 1000 : n >= 100 ? Math.floor(n / 100) * 100 : Math.floor(n / 10) * 10;
  const mentoringSessionCount = roundDown((mentoringData as { _meta: { totalSessions: number } })._meta.totalSessions);
  const allPostsCount = roundDown(getAllBlogPosts().length);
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

  const experienceItems = [
    ...experiences.filter((exp) => exp.type !== "project" && !isSideRole(exp.title, exp.company)),
    ...experiences.filter((exp) => exp.type !== "project" && isSideRole(exp.title, exp.company)),
  ].map((exp) => {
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
  // Degrees first; study abroad, dual enrollment and summer courses behind "Show more"
  const isCourse = (degree: string) => /dual enrollment|summer course|study abroad/i.test(degree);
  const degreeItems = education.filter((edu) => edu.type !== "program" && !isCourse(edu.degree)).map(toEducationItem);
  const courseItems = education.filter((edu) => edu.type !== "program" && isCourse(edu.degree)).map(toEducationItem);
  const educationItems = [...degreeItems, ...courseItems];
  const majorRoleCount = experiences.filter((exp) => exp.type !== "project" && !isSideRole(exp.title, exp.company)).length;
  const featuredSkills = FEATURED_SKILLS.map((slug) => skills.find((sk) => sk.slug === slug)).filter((sk): sk is (typeof skills)[number] => !!sk);
  const otherSkills = skills.filter((sk) => !FEATURED_SKILLS.includes(sk.slug));
  const orderedBio = ["First Person", "Short Bio", "Third Person", "Press", "Social Media"]
    .map((label) => bioVariants.find((v) => v.label === label))
    .filter((v): v is (typeof bioVariants)[number] => !!v);
  // Programs from the full-time years (2017 on) lead; earlier ones sit behind "Show more"
  const programs = education.filter((edu) => edu.type === "program");
  const programItems = programs.filter((edu) => edu.startDate >= "2017").map(toEducationItem);
  const earlyProgramItems = programs.filter((edu) => edu.startDate < "2017").map(toEducationItem);

  return (
    <>
      {/* Hero */}
      <PageHeader
        label="Engineer, Writer & Speaker"
        heading="About 👩🏽‍💻"
        description={`I'm Frances Coronel, a Senior Software Engineer on Slack's Agentic SDLC team with ${YEARS_OF_EXPERIENCE}+ years in industry. I help engineers and everyone else build with AI agents, and I write and speak about what that takes. I care deeply about making technical leadership more accessible, especially for Latinas and underrepresented people in tech.`}
        aside={
          <div className="h-56 w-56 overflow-hidden rounded-full bg-horchata-100 ring-4 ring-horchata-200 dark:bg-navy-700 dark:ring-navy-600 sm:h-72 sm:w-72 md:h-96 md:w-96">
            <Image
              src="/images/assets/frances-slack.jpg"
              alt="Frances Coronel"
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
          { id: "on-stage", label: "Speaking" },
          { id: "awards", label: "Awards" },
          { id: "education", label: "Education" },
          { id: "skills", label: "Skills" },
          { id: "testimonials", label: "Testimonials" },
          { id: "languages", label: "Languages" },
          { id: "memoji", label: "Memoji" },
        ]}
      />

      {/* Bio, with the headline numbers under it */}
      <div id="bio" className="scroll-mt-32">
        <BioSection variants={orderedBio}>
          <div className="mt-10">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {[
                { stat: `${allPostsCount}+`, label: "Blog posts", sublabel: "published since 2013", icon: "✍🏽", href: "/posts" },
                { stat: `${speakingCount}+`, label: "Speaking events", sublabel: "at conferences since 2015", icon: "🎤", href: "/speaking" },
                { stat: `${yearsOfExperience}+`, label: "Years of experience", sublabel: "full-time in industry", icon: "💼", href: "#experience" },
                { stat: `${awardsCount}+`, label: "Awards & recognition", sublabel: "from organizations & publications", icon: "🏆", href: "/awards" },
                { stat: `${testimonialsCount}+`, label: "Testimonials", sublabel: "from teammates, mentees & leaders", icon: "⭐", href: "/testimonials" },
                { stat: `${mentoringSessionCount}+`, label: "Coaching sessions", sublabel: "1:1 with engineers since 2015", icon: "💬", href: "/mentoring" },
              ].map(({ stat, label, sublabel, icon, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="group flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised px-4 py-4 transition-all sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-5 hover:border-horchata-400 hover:shadow-md dark:hover:border-navy-500"
                >
                  <span className="text-2xl sm:text-3xl" aria-hidden="true">{icon}</span>
                  <div className="min-w-0">
                    <p className="text-2xl font-bold text-navy-900 sm:text-3xl group-hover:text-horchata-700 dark:text-horchata-100 dark:group-hover:text-horchata-400">
                      {stat}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-navy-700 dark:text-white/80">{label}</p>
                    <p className="hidden text-xs text-navy-600 sm:block dark:text-white/60">{sublabel}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </BioSection>
      </div>

      {/* Experience Timeline */}
      <TimelineSection
        id="experience"
        label="Career"
        heading="Experience 💼"
        items={experienceItems}
        collapseAfter={majorRoleCount}
        noun="teaching and side roles"
        earlier={false}
      />

      {/* Speaking photos */}
      <div id="on-stage" className="scroll-mt-32">
        <OnStageSection
          photos={STAGE_PHOTOS}
          className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950"
        />
      </div>

      {/* Awards */}
      <div id="awards" className="scroll-mt-32">
        <AwardsSection
          awards={awards}
          blogPostMap={awardBlogPosts}
          featured={FEATURED_AWARDS}
          imageFallbacks={AWARD_IMAGE_FALLBACKS}
        />
      </div>

      {/* Press */}
      <PressSection posts={pressPosts.slice(0, 3)} total={pressPosts.length} categoryImages={categoryImages} />

      {/* Education Timeline */}
      <TimelineSection
        id="education"
        label="Education"
        heading="Education 🎓"
        items={educationItems}
        collapseAfter={degreeItems.length}
        noun="courses"
        earlier={false}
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
            {earlyProgramItems.length > 0 && (
              <ShowMore count={earlyProgramItems.length} noun={earlyProgramItems.length === 1 ? "program" : "programs"}>
                <div className="mt-8 sm:mt-10">
                  <Timeline items={earlyProgramItems} />
                </div>
              </ShowMore>
            )}
          </div>
        )}
      </TimelineSection>

      {/* Organizations */}
      <OrganizationsPreview organizations={organizations} />

      {/* Skills */}
      <section id="skills" className="scroll-mt-32 py-16 md:py-20">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Expertise
          </p>
          <h2 className="mt-1 text-lg font-bold text-navy-900 dark:text-horchata-100 sm:text-2xl">
            Skills &amp; Technologies 🛠️
          </h2>
          {[featuredSkills, otherSkills].map((list, i) => {
            const chips = (
              <div className="mt-8 flex flex-wrap gap-2">
                {list.map((skill) => {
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
                  if (!url) return <span key={skill.slug} className={cls + " cursor-default"}>{inner}</span>;
                  if (isInternal) return <Link key={skill.slug} href={url} className={cls}>{inner}</Link>;
                  return <a key={skill.slug} href={url} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
                })}
              </div>
            );
            return i === 0 ? (
              <div key="featured">{chips}</div>
            ) : list.length > 0 ? (
              <ShowMore key="rest" count={list.length} noun="skills" earlier={false}>
                {chips}
              </ShowMore>
            ) : null;
          })}
        </div>
      </section>

      {/* Testimonials */}
      <div id="testimonials" className="scroll-mt-32">
        <TestimonialsPreview testimonials={displayTestimonials} />
      </div>

      {/* Languages */}
      <LanguagesSection />

      {/* Memoji */}
      <MemojiSection />

      <ConnectCTA variant="hire" />
    </>
  );
}

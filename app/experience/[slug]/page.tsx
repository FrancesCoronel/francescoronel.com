import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import {
  getExperienceBySlug,
  getExperiences,
  getOrganizationByName,
  getPost,
  getTagHref,
  getTagName,
} from "@/lib/content";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { NewsletterCTA } from "@/components/sections/newsletter-cta";
import { formatDateRange } from "@/lib/utils";
import { LogoImage } from "@/components/ui/logo-image";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import type { ReactNode } from "react";
import type { ExperienceProject, ExperienceSpotlight, WorkExperience } from "@/lib/types";

/** Sections after the overview alternate light, dark, light... (see AGENTS.md) */
const LIGHT_SECTION = "bg-horchata-50 py-16 md:py-20 dark:bg-navy-900";
const DARK_SECTION =
  "border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950";

const smallLabel = "text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light";

function ProjectCard({ project }: { project: ExperienceProject }) {
  const writeUp = project.writeUp ? getPost(project.writeUp) : null;
  return (
    <Card as="article" className="flex flex-col p-6">
      <p className="text-xs font-bold uppercase tracking-widest text-ink-muted">
        {project.role} &middot; {project.period}
      </p>
      <h3 className="mt-2 text-lg font-bold text-ink">
        {project.title} <span aria-hidden="true">{project.emoji}</span>
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{project.summary}</p>
      {project.built && (
        <>
          <p className={`mt-4 ${smallLabel}`}>What I built</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink marker:text-horchata-500">
            {project.built.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </>
      )}
      <p className={`mt-4 ${smallLabel}`}>
        With my teammates
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{project.teammates}</p>
      {project.result && (
        <p className="mt-4 text-sm font-medium text-ink">
          <span aria-hidden="true">📈 </span>
          {project.result}
        </p>
      )}
      {writeUp && (
        <Link
          href={`/posts/${writeUp.slug}`}
          className="mt-4 text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
        >
          Read the full story →
        </Link>
      )}
    </Card>
  );
}

function Spotlight({ spotlight, className }: { spotlight: ExperienceSpotlight; className: string }) {
  const external = spotlight.link.href.startsWith("http");
  return (
    <section className={className}>
      <div
        className={`mx-auto grid max-w-[var(--container-max)] gap-8 px-6 ${spotlight.image ? "md:grid-cols-2 md:items-center" : ""}`}
      >
        <div>
          <SectionHeader label={spotlight.label} title={spotlight.title} />
          {spotlight.paragraphs.map((para) => (
            <p key={para} className="mt-4 max-w-3xl text-base leading-relaxed text-ink-muted">
              {para}
            </p>
          ))}
          {spotlight.bullets && (
            <ul className="mt-4 grid max-w-4xl list-disc gap-x-10 gap-y-2 pl-5 text-sm leading-relaxed text-ink marker:text-horchata-500 sm:grid-cols-2">
              {spotlight.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
          <a
            href={spotlight.link.href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
          >
            {spotlight.link.label} {external ? "↗" : "→"}
          </a>
        </div>
        {spotlight.image && (
          <Image
            src={spotlight.image.src}
            alt={spotlight.image.alt}
            width={1000}
            height={562}
            sizes="(min-width: 768px) 600px, 100vw"
            className="h-auto w-full rounded-2xl border border-line object-cover"
          />
        )}
      </div>
    </section>
  );
}

interface PageProps {
  params: Promise<{ slug: string }>;
}


/** Projects, spotlights and stack, alternating light and dark after the overview */
function extraSections(exp: WorkExperience): ReactNode[] {
  const sections: ReactNode[] = [];
  const bg = () => (sections.length % 2 === 0 ? LIGHT_SECTION : DARK_SECTION);
  if (exp.projects?.length) {
    sections.push(
      <section key="projects" className={bg()}>
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Projects" title="What I Build 🛠️" />
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {exp.projects.map((p) => (
              <ProjectCard key={p.title} project={p} />
            ))}
          </div>
        </div>
      </section>,
    );
  }
  for (const s of exp.spotlights ?? []) {
    sections.push(<Spotlight key={s.title} spotlight={s} className={bg()} />);
  }
  if (exp.stack?.length) {
    sections.push(
      <section key="stack" className={bg()}>
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Stack" title="Full Stack, Front to Back 🧰" />
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {exp.stack.map((g) => (
              <div key={g.group}>
                <dt className={smallLabel}>{g.group}</dt>
                <dd className="mt-3 flex flex-wrap gap-2">
                  {g.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-line bg-surface-raised px-3 py-1 text-xs font-medium text-ink"
                    >
                      {item}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>,
    );
  }
  return sections;
}

export async function generateStaticParams() {
  return getExperiences().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const exp = getExperienceBySlug(slug);
  if (!exp) return {};
  return buildMetadata({
    title: `${exp.title} at ${exp.company}`,
    description: exp.description,
    path: `/experience/${slug}`,
    ogImage: exp.companyLogo || undefined,
  });
}

export default async function ExperiencePage({ params }: PageProps) {
  const { slug } = await params;
  const exp = getExperienceBySlug(slug);
  if (!exp) notFound();

  const org = getOrganizationByName(exp.company);

  return (
    <>
      {/* Header — light */}
      <section className="bg-horchata-50 py-16 md:py-20 dark:bg-navy-900">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <Link
            href="/about"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-navy-600 transition-colors hover:text-navy-700 dark:text-white/60 dark:hover:text-white/80"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M5 12l7 7M5 12l7-7"/></svg>
            All experience
          </Link>

          <div className="flex items-start gap-4 sm:gap-6">
            {exp.companyLogo && (
              <div className="flex-shrink-0 overflow-hidden rounded-xl border border-horchata-200 bg-white p-2 shadow-sm dark:border-navy-700 dark:bg-navy-800">
                <LogoImage
                  src={exp.companyLogo}
                  alt={exp.company}
                  width={72}
                  height={72}
                  className="h-16 w-16 object-contain"
                />
              </div>
            )}
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-horchata-500">
                Experience
              </p>
              <h1 className="mt-1 text-xl font-bold text-navy-900 dark:text-horchata-100 sm:text-3xl md:text-4xl">
                {exp.title}
              </h1>
              <p className="mt-1 text-base text-navy-600 dark:text-white/70 sm:text-lg">
                {org ? (
                  <Link
                    href={`/organizations/${org.slug}`}
                    className="underline decoration-horchata-300 underline-offset-2 transition-colors hover:text-horchata-700 dark:decoration-navy-500 dark:hover:text-horchata-400"
                  >
                    {exp.company}
                  </Link>
                ) : (
                  exp.company
                )}
              </p>
              <p className="mt-1 text-sm text-navy-600 dark:text-horchata-400">
                {formatDateRange(exp.startDate, exp.endDate)}
                {exp.location && <> &middot; {exp.location}</>}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Content — dark */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          {exp.description && (
            <div className="mb-10">
              <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-horchata-500">
                Overview
              </p>
              <p className="mt-3 text-base leading-relaxed text-navy-700 dark:text-horchata-200">
                {exp.description}
              </p>
            </div>
          )}

          {exp.highlights.length > 0 && (
            <div className="mb-10">
              <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-horchata-500">
                Highlights
              </p>
              <ul className="mt-4 space-y-2.5">
                {exp.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <svg className="mt-0.5 h-5 w-5 shrink-0 text-horchata-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm leading-relaxed text-navy-700 dark:text-horchata-200">{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {exp.skills.length > 0 && (
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-horchata-500">
                Skills
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {exp.skills.map((skill) => {
                  const href = getTagHref(skill);
                  const cls =
                    "rounded-full border border-horchata-200 bg-white px-3 py-1 text-xs font-medium text-navy-700 dark:border-navy-600 dark:bg-navy-800 dark:text-horchata-300";
                  return href ? (
                    <Link
                      key={skill}
                      href={href}
                      className={`${cls} transition-colors hover:border-horchata-400 dark:hover:border-navy-400`}
                    >
                      {getTagName(skill)}
                    </Link>
                  ) : (
                    <span key={skill} className={cls}>
                      {getTagName(skill)}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {extraSections(exp)}

      <NewsletterCTA />

      <ConnectCTA variant="hire" />
    </>
  );
}

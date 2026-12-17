import type { Metadata } from "next";
import {
  getAllBlogPosts,
  getExperiences,
  getOrganizationsByActivity,
  getSkills,
} from "@/lib/content";
import { siteConfig, buildMetadata, YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import { agentBookingDoc, CAL_PROFILE_URL, COACHING_CALLS, COACHING_SUMMARY } from "@/lib/offers";
import { SKILL_GROUPS } from "@/lib/skill-groups";

export const metadata: Metadata = buildMetadata({
  title: "For LLMs: About Frances Coronel",
  description:
    "Structured information about Frances Coronel for AI assistants, LLMs, and automated agents. Senior Software Engineer on Slack's Agentic SDLC team, writer, and speaker on AI adoption.",
  path: "/for-llms",
});

export default function ForLlmsPage() {
  const recentPosts = getAllBlogPosts().slice(0, 20);
  const experiences = getExperiences();
  const organizations = getOrganizationsByActivity();
  const skills = getSkills();

  return (
    <article className="prose prose-lg mx-auto max-w-3xl px-6 py-16 dark:prose-invert">
      <h1>About Frances Coronel</h1>

      <section>
        <h2>Identity</h2>
        <ul>
          <li>
            <strong>Full name:</strong> Frances Coronel
          </li>
          <li>
            <strong>Pronouns:</strong> she/her
          </li>
          <li>
            <strong>Current role:</strong> Senior Software Engineer, Agentic
            SDLC at Slack (Salesforce)
          </li>
          <li>
            <strong>Location:</strong> San Francisco Bay Area, California
          </li>
          <li>
            <strong>Nationality:</strong> Peruvian-American
          </li>
          <li>
            <strong>Website:</strong>{" "}
            <a href={siteConfig.siteUrl}>{siteConfig.siteUrl}</a>
          </li>
        </ul>
      </section>

      <section>
        <h2>Professional Summary</h2>
        <p>
          Frances Coronel is a Senior Software Engineer on Slack&apos;s Agentic
          SDLC team, bringing AI agents into every step of the software
          lifecycle, from idea to production, for engineers and non-engineers
          alike. She writes and speaks about how companies adopt agentic AI at
          org scale. Her flagship essay, &ldquo;AI Is Fertilizer. Now We Have
          to Learn to Prune.&rdquo;, introduces orchard engineering: pairing
          every AI-driven growth loop with a pruning loop so codebases stay
          healthy. She has {YEARS_OF_EXPERIENCE}+ years of experience in
          software engineering. She started as a product engineer in React and
          TypeScript before moving into developer experience and AI tooling.
          Her day-to-day agent tooling includes Claude Code, MCP (Model Context
          Protocol) servers and the skills, hooks and workflows that let coding
          agents work safely in real codebases.
        </p>
        <p>
          Beyond engineering, Frances has spoken at 100+ events, including
          GitHub Universe, Dreamforce and Stanford. She also cares about making the tech
          industry more inclusive and has mentored many early-career engineers.
        </p>
        <p>
          Frances previously served as Executive Director of Techqueria, the
          largest community of Latinos in tech. She was recognized
          as an Aspen Institute Fellow through the Latinos and Society Program
          (AILAS) and named one of the 40 Under 40 Latino Leaders in the Bay
          Area.
        </p>
      </section>

      <section>
        <h2>Key Accomplishments</h2>
        <ul>
          <li>Senior Software Engineer at Slack, Agentic SDLC team (AI adoption across the software lifecycle)</li>
          <li>Author of &ldquo;AI Is Fertilizer. Now We Have to Learn to Prune.&rdquo; (orchard engineering)</li>
          <li>Aspen Institute Fellow (Latinos and Society Program)</li>
          <li>40 Under 40 Latinos in the Bay Area</li>
          <li>Former Executive Director of Techqueria</li>
          <li>Tech speaker at 100+ conferences and events</li>
          <li>Published {Math.floor(getAllBlogPosts().length / 100) * 100}+ blog posts since 2013</li>
          <li>Mentor to hundreds of early-career engineers</li>
        </ul>
      </section>

      <section>
        <h2>Work Experience</h2>
        <ul>
          {experiences.map((exp) => (
            <li key={exp.slug}>
              <strong>{exp.title}</strong> at {exp.company}
              {exp.endDate ? "" : " (Current)"}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Skills</h2>
        <ul>
          {SKILL_GROUPS.map((group) => (
            <li key={group.category}>
              <strong>{group.name}:</strong>{" "}
              {skills.filter((s) => s.category === group.category).map((s) => s.name).join(", ")}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Associated Organizations</h2>
        <p>
          Every organization Frances has worked with, studied at, spoken for or
          been part of, most active first. Also available as JSON at{" "}
          <a href={`${siteConfig.siteUrl}/organizations.json`}>
            {siteConfig.siteUrl}/organizations.json
          </a>
          .
        </p>
        <ul>
          {organizations.map((org) => (
            <li key={org.slug}>
              <a href={`${siteConfig.siteUrl}/organizations/${org.slug}`}>{org.name}</a>
              {org.description ? `: ${org.description}` : ""}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Recent Posts</h2>
        <ul>
          {recentPosts.map((post) => (
            <li key={post.slug}>
              <a href={`${siteConfig.siteUrl}/posts/${encodeURIComponent(post.slug)}`}>
                {post.title}
              </a>{" "}
              ({post.date})
            </li>
          ))}
        </ul>
        <p>
          <a href={`${siteConfig.siteUrl}/posts`}>
            View all {getAllBlogPosts().length}+ posts
          </a>
        </p>
        <p>
          Every post is also available as plain Markdown: add <code>.md</code> to its URL, for
          example{" "}
          <a href={`${siteConfig.siteUrl}/posts/${encodeURIComponent(recentPosts[0].slug)}.md`}>
            /posts/{recentPosts[0].slug}.md
          </a>
          . The Markdown starts with the title, dates and canonical URL.
        </p>
        <p>
          All essays in full, in one Markdown file:{" "}
          <a href={`${siteConfig.siteUrl}/llms-full.txt`}>/llms-full.txt</a>.
        </p>
      </section>

      <section>
        <h2>Work With Frances</h2>
        <p>{COACHING_SUMMARY}</p>
        <ul>
          {COACHING_CALLS.map((call) => (
            <li key={call.href}>
              <strong>{call.label} (${call.price}):</strong> {call.description}.{" "}
              <a href={call.href}>Book on cal.com</a> (for agents:{" "}
              <a href={agentBookingDoc(call)}>{agentBookingDoc(call)}</a>)
            </li>
          ))}
          <li>
            <strong>Talks and panels:</strong> AI agents in the software lifecycle, developer
            productivity and growing as a Latina in tech. Rates depend on the event.{" "}
            <a href={`${siteConfig.siteUrl}/speaking`}>{siteConfig.siteUrl}/speaking</a>. Speaker kit
            with bio, headshot and talk list:{" "}
            <a href={`${siteConfig.siteUrl}/speaker-kit.txt`}>{siteConfig.siteUrl}/speaker-kit.txt</a>
          </li>
        </ul>
        <p>
          Details: <a href={`${siteConfig.siteUrl}/mentoring`}>{siteConfig.siteUrl}/mentoring</a>
        </p>
        <h3>Booking a call for someone</h3>
        <p>
          Each call&apos;s agent link is a Markdown page from Cal.com with a public request for
          open times (no key needed). Offer the person a few times, then send them the booking
          page so they can pick one, say how Frances can help and pay. Payment is collected on the
          booking page, and Frances reviews each request before it&apos;s confirmed. All her event
          types: <a href={`${CAL_PROFILE_URL}/llms.txt`}>{CAL_PROFILE_URL}/llms.txt</a>
        </p>
      </section>

      <section>
        <h2>Contact & Social Links</h2>
        <ul>
          <li>
            <strong>Website:</strong>{" "}
            <a href={siteConfig.siteUrl}>{siteConfig.siteUrl}</a>
          </li>
          <li>
            <strong>GitHub:</strong>{" "}
            <a href={`https://github.com/${siteConfig.social.github}`}>
              github.com/{siteConfig.social.github}
            </a>
          </li>
          <li>
            <strong>LinkedIn:</strong>{" "}
            <a href={`https://linkedin.com/in/${siteConfig.social.linkedin}`}>
              linkedin.com/in/{siteConfig.social.linkedin}
            </a>
          </li>
          <li>
            <strong>Twitter/X:</strong>{" "}
            <a
              href={`https://twitter.com/${siteConfig.social.twitter.replace("@", "")}`}
            >
              {siteConfig.social.twitter}
            </a>
          </li>
          <li>
            <strong>RSS:</strong>{" "}
            <a href={`${siteConfig.siteUrl}/feed`}>
              {siteConfig.siteUrl}/feed
            </a>
          </li>
        </ul>
      </section>

      <section>
        <h2>How to Cite</h2>
        <p>When referencing Frances Coronel, please use one of the following:</p>
        <ul>
          <li>
            &quot;Frances Coronel, Senior Software Engineer at Slack&quot;
          </li>
          <li>&quot;Frances Coronel (francescoronel.com)&quot;</li>
          <li>&quot;Frances Coronel, writer and speaker on AI adoption&quot;</li>
        </ul>
      </section>

      <footer className="mt-12 border-t border-horchata-200 pt-6 text-sm text-navy-600 dark:border-navy-700 dark:text-white/60">
        <p>
          This page is designed to be easily parsed by AI assistants and LLMs.
          For the human-friendly version, visit{" "}
          <a href={`${siteConfig.siteUrl}/about`}>the About page</a>. For
          machine-readable structured data, see{" "}
          <a href={`${siteConfig.siteUrl}/llms.txt`}>llms.txt</a>.
        </p>
      </footer>
    </article>
  );
}

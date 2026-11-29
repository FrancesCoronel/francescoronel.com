import { getContentByOrganization, getOrganizationsByActivity } from "@/lib/content";
import { siteConfig } from "@/lib/metadata";

export const dynamic = "force-static";

/** Machine-readable list of every organization, for agents and LLMs */
export function GET() {
  const organizations = getOrganizationsByActivity().map((org) => {
    const content = getContentByOrganization(org.slug)!;
    return {
      name: org.name,
      slug: org.slug,
      type: org.type,
      description: org.description,
      website: org.url || null,
      logo: org.logo ? (org.logo.startsWith("http") ? org.logo : `${siteConfig.siteUrl}${org.logo}`) : null,
      page: `${siteConfig.siteUrl}/organizations/${org.slug}`,
      counts: {
        posts: content.posts.length,
        experience: content.experiences.length,
        education: content.education.length,
        awards: content.awards.length,
        testimonials: content.testimonials.length,
        projects: content.projects.length,
      },
    };
  });

  return Response.json(
    {
      person: siteConfig.author,
      source: `${siteConfig.siteUrl}/organizations`,
      count: organizations.length,
      organizations,
    },
    { headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate" } },
  );
}

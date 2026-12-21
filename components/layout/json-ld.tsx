import { HEADSHOT, siteConfig } from "@/lib/metadata";
import type { Organization } from "@/lib/types";
import { COACHING_CALLS, COACHING_SUMMARY } from "@/lib/offers";
import { speakingOffers, type TalkEvent } from "@/lib/speaking";
import { KIND_LABELS, type Idea } from "@/lib/ideas";

/** One id for Frances, so posts and the site point at the same Person entity */
export const PERSON_ID = `${siteConfig.siteUrl}/#person`;

/** A short reference to the site Person, for authors, performers and the like */
const PERSON_REF = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: siteConfig.author,
  url: siteConfig.siteUrl,
};

/** Frances's profiles elsewhere, shared by the Person and the About page's ProfilePage */
const PERSON_SAME_AS = [
  `https://github.com/${siteConfig.social.github}`,
  `https://linkedin.com/in/${siteConfig.social.linkedin}`,
  `https://twitter.com/${siteConfig.social.twitter.replace("@", "")}`,
  "https://www.youtube.com/c/FrancesVCoronel",
  "https://bsky.app/profile/francescoronel.bsky.social",
  "https://reddit.com/user/fvcproductions",
  "https://www.producthunt.com/@francescoronel",
  "https://discord.com/users/151169028696571904",
  "https://indieweb.org/User:Www.francescoronel.com",
  "https://www.instagram.com/fvcproductions",
  "https://medium.com/@francescoronel",
  "https://codepen.io/francescoronel",
  "https://www.codewars.com/users/fvcproductions",
  "https://www.deviantart.com/fvcproductions",
  "https://www.pixilart.com/fvcproductions",
  "https://forum.freecodecamp.org/u/francescoronel",
  "https://discourse.gohugo.io/u/fvcproductions",
];

export function PersonJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: siteConfig.author,
    givenName: "Frances",
    familyName: "Coronel",
    url: siteConfig.siteUrl,
    image: `${siteConfig.siteUrl}${HEADSHOT.src}`,
    jobTitle: "Senior Software Engineer, Agentic SDLC",
    worksFor: {
      "@type": "Organization",
      name: "Slack",
      url: "https://slack.com",
      parentOrganization: {
        "@type": "Organization",
        name: "Salesforce",
        url: "https://salesforce.com",
      },
    },
    alumniOf: [
      {
        "@type": "CollegeOrUniversity",
        name: "Cornell Tech",
        url: "https://tech.cornell.edu",
      },
      {
        "@type": "CollegeOrUniversity",
        name: "Hampton University",
        url: "https://www.hamptonu.edu",
      },
    ],
    memberOf: [
      {
        "@type": "Organization",
        name: "Techqueria",
        url: "https://techqueria.org",
      },
      {
        "@type": "Organization",
        name: "Latinas in Tech",
        url: "https://latinasintech.org",
      },
    ],
    knowsAbout: [
      "Agentic AI",
      "AI Adoption",
      "AI Agents",
      "AI Coding Agents",
      "Claude Code",
      "Model Context Protocol (MCP)",
      "Developer Experience",
      "Developer Productivity",
      "Software Engineering",
      "TypeScript",
      "React",
      "Public Speaking",
    ],
    makesOffer: [
      ...COACHING_CALLS.map((call) => ({
        "@type": "Offer",
        name: call.label,
        description: call.description,
        price: call.price,
        priceCurrency: "USD",
        url: `${siteConfig.siteUrl}/mentoring`,
        itemOffered: {
          "@type": "Service",
          name: `Career and AI coaching (${call.minutes} minutes)`,
          description: COACHING_SUMMARY,
          serviceType: "Career coaching",
        },
      })),
      // Talks and panels: no fixed price, so no price fields
      ...speakingOffers
        .filter((offer) => offer.kind !== "Judging")
        .map((offer) => ({
          "@type": "Offer",
          name: offer.title,
          description: offer.description,
          url: `${siteConfig.siteUrl}/speaking#invite-form`,
          itemOffered: {
            "@type": "Service",
            name: offer.title,
            description: offer.description,
            serviceType: "Public speaking",
          },
        })),
    ],
    nationality: {
      "@type": "Country",
      name: "Peru",
    },
    sameAs: PERSON_SAME_AS,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export function BlogPostJsonLd({
  title,
  description,
  date,
  updated,
  slug,
  image,
  keywords,
}: {
  title: string;
  description: string;
  date: string;
  updated?: string;
  slug: string;
  image?: string;
  keywords?: string[];
}) {
  const url = `${siteConfig.siteUrl}/posts/${slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    datePublished: date,
    dateModified: updated ?? date,
    url,
    author: {
      "@type": "Person",
      "@id": PERSON_ID,
      name: siteConfig.author,
      url: siteConfig.siteUrl,
    },
    publisher: {
      "@type": "Person",
      "@id": PERSON_ID,
      name: siteConfig.author,
      url: siteConfig.siteUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    ...(image && { image }),
    ...(keywords?.length && { keywords: keywords.join(", ") }),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export function BreadcrumbJsonLd({
  items,
}: {
  items: Array<{ name: string; url: string }>;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export function WebSiteJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.title,
    url: siteConfig.siteUrl,
    author: {
      "@type": "Person",
      "@id": PERSON_ID,
      name: siteConfig.author,
    },
    description: siteConfig.description,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

const ORG_SCHEMA_TYPES: Record<Organization["type"], string> = {
  employer: "Organization",
  community: "Organization",
  conference: "Organization",
  media: "NewsMediaOrganization",
  education: "EducationalOrganization",
};

/** Absolute URL for a site-relative path, unchanged when already absolute */
function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${siteConfig.siteUrl}${path}`;
}

export function OrganizationJsonLd({ org }: { org: Organization }) {
  const pageUrl = `${siteConfig.siteUrl}/organizations/${org.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ORG_SCHEMA_TYPES[org.type],
    "@id": `${pageUrl}#organization`,
    name: org.name,
    ...(org.description && { description: org.description }),
    ...(org.url && { url: org.url, sameAs: [org.url] }),
    ...(org.logo && { logo: absoluteUrl(org.logo) }),
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

/**
 * Google's ProfilePage markup for /about: the page is about Frances, the same
 * Person every other page points at. mainEntity repeats the fields Google reads
 * (name, image, description, sameAs) so it validates on its own.
 */
export function ProfilePageJsonLd({ description }: { description: string }) {
  const pageUrl = `${siteConfig.siteUrl}/about`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${pageUrl}#profile`,
    url: pageUrl,
    name: `About ${siteConfig.author}`,
    mainEntity: {
      ...PERSON_REF,
      givenName: "Frances",
      familyName: "Coronel",
      description,
      image: `${siteConfig.siteUrl}${HEADSHOT.src}`,
      jobTitle: "Senior Software Engineer, Agentic SDLC",
      sameAs: PERSON_SAME_AS,
    },
    isPartOf: { "@type": "WebSite", url: siteConfig.siteUrl, name: siteConfig.title },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

/** One schema.org Event per past talk, with Frances as the performer */
export function TalkEventsJsonLd({ events }: { events: TalkEvent[] }) {
  const jsonLd = events.map((event) => {
    const url = `${siteConfig.siteUrl}/posts/${event.postSlug}`;
    return {
      "@context": "https://schema.org",
      "@type": "Event",
      "@id": `${url}#event`,
      name: event.name,
      description: event.description,
      startDate: event.startDate,
      // Google recommends an end date; a one-day talk ends the day it starts
      endDate: event.endDate ?? event.startDate,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: event.venue.name,
        address: {
          "@type": "PostalAddress",
          streetAddress: event.venue.streetAddress,
          addressLocality: event.venue.addressLocality,
          addressRegion: event.venue.addressRegion,
          postalCode: event.venue.postalCode,
          addressCountry: event.venue.addressCountry,
        },
      },
      image: [absoluteUrl(event.image)],
      url,
      organizer: { "@type": "Organization", name: event.organizer.name, url: event.organizer.url },
      performer: PERSON_REF,
    };
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

/** The /ideas page as a CollectionPage whose ItemList points at each idea's anchor */
export function IdeasJsonLd({ ideas, description }: { ideas: Idea[]; description: string }) {
  const url = `${siteConfig.siteUrl}/ideas`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#page`,
    url,
    name: "Ideas",
    description,
    author: PERSON_REF,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: ideas.length,
      itemListElement: ideas.map((idea, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "CreativeWork",
          "@id": `${url}#${idea.slug}`,
          url: `${url}#${idea.slug}`,
          name: idea.title,
          genre: KIND_LABELS[idea.kind].singular,
          ...(idea.blurb ? { abstract: idea.blurb } : {}),
          ...(idea.year ? { dateCreated: String(idea.year) } : {}),
          creativeWorkStatus: "Idea",
          author: PERSON_REF,
        },
      })),
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

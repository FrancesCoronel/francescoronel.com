import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { siteConfig } from "@/lib/metadata";
import { COACHING_CALLS } from "@/lib/offers";
import { talkEvents } from "@/lib/speaking";
import { BlogPostJsonLd, BreadcrumbJsonLd, OrganizationJsonLd, PersonJsonLd, ProfilePageJsonLd, TalkEventsJsonLd, WebSiteJsonLd } from "./json-ld";

function readJsonLd(element: ReactElement) {
  const html = renderToStaticMarkup(element);
  const match = html.match(/^<script type="application\/ld\+json">(.*)<\/script>$/);
  expect(match).not.toBeNull();
  return JSON.parse(match![1]);
}

describe("PersonJsonLd", () => {
  it("describes Frances as a Person with employer, alumni and profiles", () => {
    const data = readJsonLd(<PersonJsonLd />);
    expect(data).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": "https://francescoronel.com/#person",
      name: "Frances Coronel",
      url: "https://francescoronel.com",
      image: "https://francescoronel.com/images/frances-coronel-headshot-square.jpg",
      jobTitle: "Senior Software Engineer, Agentic SDLC",
      worksFor: { name: "Slack", parentOrganization: { name: "Salesforce" } },
    });
    expect(data.alumniOf.map((a: { name: string }) => a.name)).toEqual(["Cornell Tech", "Hampton University"]);
    expect(data.memberOf.map((m: { name: string }) => m.name)).toEqual(["Techqueria", "Latinas in Tech"]);
    expect(data.sameAs).toEqual(
      expect.arrayContaining([
        "https://github.com/FrancesCoronel",
        "https://linkedin.com/in/francescoronel",
        "https://twitter.com/FrancesCoronel",
        "https://medium.com/@francescoronel",
        "https://codepen.io/francescoronel",
      ]),
    );
  });

  it("lists the paid coaching calls as offers", () => {
    const data = readJsonLd(<PersonJsonLd />);
    expect(data.makesOffer.slice(0, COACHING_CALLS.length)).toEqual(
      COACHING_CALLS.map((call) =>
        expect.objectContaining({
          "@type": "Offer",
          price: call.price,
          priceCurrency: "USD",
          url: "https://francescoronel.com/mentoring",
          itemOffered: expect.objectContaining({ "@type": "Service" }),
        }),
      ),
    );
  });

  it("lists the talks as offers, without judging", () => {
    const data = readJsonLd(<PersonJsonLd />);
    const talks = data.makesOffer.slice(COACHING_CALLS.length);
    expect(talks.length).toBeGreaterThan(0);
    for (const talk of talks) {
      expect(talk).toMatchObject({ "@type": "Offer", url: "https://francescoronel.com/speaking#invite-form" });
      expect(talk.itemOffered.serviceType).toBe("Public speaking");
    }
    expect(talks.map((t: { name: string }) => t.name)).not.toContain("Hackathon judge");
  });

  it("keeps llms.txt prices in step with the coaching calls", () => {
    const llms = readFileSync(join(process.cwd(), "content/llms.md"), "utf8");
    for (const call of COACHING_CALLS) expect(llms).toContain(`$${call.price}`);
  });
});

describe("BlogPostJsonLd", () => {
  it("describes a blog post with its image", () => {
    const data = readJsonLd(
      <BlogPostJsonLd title="Hello" description="Desc" date="2024-01-01" slug="hello" image="https://x.y/a.png" />,
    );
    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: "Hello",
      description: "Desc",
      datePublished: "2024-01-01",
      dateModified: "2024-01-01",
      url: "https://francescoronel.com/posts/hello",
      author: { "@type": "Person", "@id": "https://francescoronel.com/#person", name: "Frances Coronel", url: "https://francescoronel.com" },
      publisher: { "@type": "Person", "@id": "https://francescoronel.com/#person", name: "Frances Coronel", url: "https://francescoronel.com" },
      mainEntityOfPage: { "@type": "WebPage", "@id": "https://francescoronel.com/posts/hello" },
      image: "https://x.y/a.png",
    });
  });

  it("omits the image and keywords when none are given", () => {
    const data = readJsonLd(<BlogPostJsonLd title="Hi" description="D" date="2024-01-01" slug="hi" keywords={[]} />);
    expect(data).not.toHaveProperty("image");
    expect(data).not.toHaveProperty("keywords");
  });

  it("uses the updated date for dateModified and joins keywords", () => {
    const data = readJsonLd(
      <BlogPostJsonLd title="Hi" description="D" date="2024-01-01" updated="2024-06-01" slug="hi" keywords={["ai", "career"]} />,
    );
    expect(data).toMatchObject({ datePublished: "2024-01-01", dateModified: "2024-06-01", keywords: "ai, career" });
  });
});

describe("BreadcrumbJsonLd", () => {
  it("numbers breadcrumb items from 1", () => {
    const data = readJsonLd(
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://francescoronel.com" },
          { name: "Posts", url: "https://francescoronel.com/posts" },
        ]}
      />,
    );
    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://francescoronel.com" },
        { "@type": "ListItem", position: 2, name: "Posts", item: "https://francescoronel.com/posts" },
      ],
    });
  });
});

describe("WebSiteJsonLd", () => {
  it("describes the website", () => {
    expect(readJsonLd(<WebSiteJsonLd />)).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Frances Coronel",
      url: "https://francescoronel.com",
      author: { "@type": "Person", "@id": "https://francescoronel.com/#person", name: "Frances Coronel" },
      description: siteConfig.description,
    });
  });
});

describe("OrganizationJsonLd", () => {
  it("describes an organization with absolute logo, website and page", () => {
    const data = readJsonLd(
      <OrganizationJsonLd
        org={{ name: "Acme", slug: "acme", logo: "/images/organizations/acme.png", url: "https://acme.test", type: "education", description: "A school." }}
      />,
    );
    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      "@id": "https://francescoronel.com/organizations/acme#organization",
      name: "Acme",
      description: "A school.",
      url: "https://acme.test",
      sameAs: ["https://acme.test"],
      logo: "https://francescoronel.com/images/organizations/acme.png",
      mainEntityOfPage: { "@type": "WebPage", "@id": "https://francescoronel.com/organizations/acme" },
    });
  });

  it("omits missing fields and keeps remote logos as they are", () => {
    const data = readJsonLd(
      <OrganizationJsonLd org={{ name: "Bare", slug: "bare", logo: "https://cdn.test/b.svg", url: "", type: "community", description: "" }} />,
    );
    expect(data["@type"]).toBe("Organization");
    expect(data.logo).toBe("https://cdn.test/b.svg");
    expect(data).not.toHaveProperty("url");
    expect(data).not.toHaveProperty("description");
  });
});

describe("ProfilePageJsonLd", () => {
  it("makes the About page a ProfilePage about the site Person", () => {
    const data = readJsonLd(<ProfilePageJsonLd description="About Frances" />);
    const person = readJsonLd(<PersonJsonLd />);
    expect(data).toMatchObject({
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url: "https://francescoronel.com/about",
      mainEntity: {
        "@type": "Person",
        "@id": "https://francescoronel.com/#person",
        name: "Frances Coronel",
        description: "About Frances",
        image: person.image,
        jobTitle: person.jobTitle,
      },
    });
    expect(data.mainEntity.sameAs).toEqual(person.sameAs);
  });
});

describe("TalkEventsJsonLd", () => {
  it("marks up each talk as an in-person Event with Frances as performer", () => {
    const data = readJsonLd(<TalkEventsJsonLd events={talkEvents} />);
    expect(data).toHaveLength(talkEvents.length);
    for (const event of data) {
      expect(event).toMatchObject({
        "@context": "https://schema.org",
        "@type": "Event",
        name: expect.any(String),
        startDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}/),
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        url: expect.stringMatching(/^https:\/\/francescoronel\.com\/posts\//),
        location: {
          "@type": "Place",
          name: expect.any(String),
          address: { "@type": "PostalAddress", streetAddress: expect.any(String), addressCountry: "US" },
        },
        performer: { "@type": "Person", "@id": "https://francescoronel.com/#person" },
      });
      expect(event.endDate >= event.startDate).toBe(true);
      expect(event.image[0]).toMatch(/^https:\/\//);
    }
  });

  it("only links to posts that exist", () => {
    for (const event of talkEvents) {
      expect(() => readFileSync(join(process.cwd(), `content/posts/${event.postSlug}.mdx`))).not.toThrow();
    }
  });
});

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { getAwards, getExperiences, getOrganizations, getTestimonials } from "@/lib/content";
import { ActionCards } from "./action-cards";
import { AwardsSection } from "./awards-section";
import { BioSection } from "./bio-section";
import { OnStageSection } from "./on-stage-section";
import { ConnectCTA } from "./connect-cta";
import { CredentialsMarquee } from "./credentials-marquee";
import { Hero } from "./hero";
import { LanguagesSection } from "./languages-section";
import { MemojiSection } from "./memoji-section";
import { NewsletterCTA } from "./newsletter-cta";
import { OrganizationsPreview } from "./organizations-preview";
import { PressSection } from "./press-section";
import { TestimonialsPreview } from "./testimonials-preview";
import { TimelineSection } from "./timeline-section";

afterEach(cleanup);

describe("ActionCards", () => {
  it("renders the four default cards linking to the main pages", () => {
    render(<ActionCards />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/essays", "/speaking?ref=home#invite", "/mentoring", "/#newsletter"]);
    expect(screen.queryByText("Book a 1:1 session with me")).not.toBeInTheDocument();
  });

  it("renders custom cards", () => {
    render(
      <ActionCards
        cards={[{ label: "Uses", description: "My setup", href: "/uses", image: "/images/x.png" }]}
      />
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/uses");
    expect(screen.getByText("My setup")).toBeInTheDocument();
  });
});

describe("AwardsSection", () => {
  it("renders nothing without awards", () => {
    const { container } = render(<AwardsSection awards={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links to blog posts, external URLs or award pages", () => {
    render(
      <AwardsSection
        awards={[
          { slug: "blogged", title: "Blogged Award", date: "2024-03-05", url: "https://x.org" },
          { slug: "external", title: "External Award", date: "2023-01-10", url: "https://award.org", organization: "Award Org" },
          { slug: "local", title: "Local Award", date: "2022-07-04" },
        ]}
        blogPostMap={{ blogged: "my-award-post" }}
      />
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Awards 🏆");

    const blogged = screen.getByRole("link", { name: /Blogged Award/ });
    expect(blogged).toHaveAttribute("href", "/posts/my-award-post");
    expect(blogged).not.toHaveAttribute("target");
    expect(blogged.querySelector("svg")).toBeNull();

    const external = screen.getByRole("link", { name: /External Award/ });
    expect(external).toHaveAttribute("href", "https://award.org");
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
    expect(external.querySelector("svg")).not.toBeNull();
    expect(within(external).getByText("2023")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /Local Award/ })).toHaveAttribute(
      "href",
      "/awards/local"
    );
  });

  it("features the chosen awards as picture cards and lists the rest behind Show more", () => {
    render(
      <AwardsSection
        awards={[
          { slug: "old", title: "Old Award", date: "2012-05-01" },
          { slug: "big", title: "Big Award", date: "2025-05-15", image: "/images/big.png" },
          { slug: "mid", title: "Mid Award", date: "2019-03-21" },
        ]}
        featured={["big"]}
      />
    );
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Big Award");
    expect(screen.getByRole("button", { name: /Show 2 more awards/ })).toHaveAttribute("aria-expanded", "false");
    const rest = screen.getAllByRole("listitem", { hidden: true }).map((li) => li.textContent);
    expect(rest[0]).toContain("Mid Award");
    expect(rest[1]).toContain("Old Award");
  });

  it("uses a fallback picture, and a plain img for hosts next/image doesn't optimize", () => {
    const { container } = render(
      <AwardsSection
        awards={[
          { slug: "a", title: "A", date: "2024-01-01", image: "https://example.com/a.png" },
          { slug: "b", title: "B", date: "2023-01-01" },
          { slug: "c", title: "C", date: "2022-01-01" },
        ]}
        featured={["a", "b", "c"]}
        imageFallbacks={{ b: "/images/b.png" }}
      />
    );
    const imgs = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    expect(imgs[0]).toBe("https://example.com/a.png");
    expect(imgs[1]).toContain("b.png");
    expect(imgs).toHaveLength(2);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders real awards from content", () => {
    const awards = getAwards();
    render(<AwardsSection awards={awards} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(awards.length);
  });
});

describe("BioSection", () => {
  it("shows one bio at a time and switches with the tabs", () => {
    render(
      <BioSection
        variants={[
          { label: "Short", content: <p>Short bio</p> },
          { label: "Long", content: <p>Long bio</p> },
        ]}
      />
    );
    expect(screen.getByRole("tab", { name: "Short" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Short bio")).toBeVisible();
    expect(screen.getByText("Long bio")).not.toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Long" }));
    expect(screen.getByRole("tab", { name: "Long" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Long bio")).toBeVisible();
    expect(screen.getByText("Short bio")).not.toBeVisible();
  });

  it("renders nothing without variants", () => {
    const { container } = render(<BioSection variants={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("moves between tabs with the arrow keys", () => {
    render(
      <BioSection
        variants={[
          { label: "Short", content: <p>Short bio</p> },
          { label: "Long", content: <p>Long bio</p> },
        ]}
      />
    );
    fireEvent.keyDown(screen.getByRole("tab", { name: "Short" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Long" })).toHaveFocus();
    expect(screen.getByText("Long bio")).toBeVisible();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Long" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Short" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Short" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Long" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Long" }), { key: "Enter" });
    expect(screen.getByRole("tab", { name: "Long" })).toHaveAttribute("aria-selected", "true");
  });
});

describe("ConnectCTA", () => {
  it("renders the default variant with internal links and a LinkedIn follow link", () => {
    const { container } = render(<ConnectCTA />);
    expect(screen.getByRole("heading")).toHaveTextContent("Let’s Connect 👋🏽");
    expect(screen.getByRole("link", { name: /Get in Touch/ })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: /Get in Touch/ })).not.toHaveAttribute("target");
    expect(screen.getByRole("link", { name: /Read the Essays/ })).toHaveAttribute(
      "href",
      "/essays"
    );
    expect(screen.queryByRole("link", { name: /Book Mentoring/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Follow on LinkedIn" })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/francescoronel"
    );
    expect(container.querySelector("section")).toHaveClass("bg-horchata-50");
  });

  it("opens external primary links in a new tab and hides the extra LinkedIn link", () => {
    render(<ConnectCTA variant="mentoring" sectionClassName="custom-bg" />);
    const primary = screen.getByRole("link", { name: /Book a Session/ });
    expect(primary).toHaveAttribute("href", "https://cal.com/francescoronel/mentoring");
    expect(primary).toHaveAttribute("target", "_blank");
    expect(screen.queryByRole("link", { name: "Follow on LinkedIn" })).toBeNull();
    expect(document.querySelector("section")).toHaveClass("custom-bg");
  });

  it("opens external secondary links in a new tab", () => {
    render(<ConnectCTA variant="projects" />);
    const secondary = screen.getByRole("link", { name: /View on GitHub/ });
    expect(secondary).toHaveAttribute("href", "https://github.com/FrancesCoronel");
    expect(secondary).toHaveAttribute("target", "_blank");
  });

  it("points the invite variant at the invite section and past events", () => {
    render(<ConnectCTA variant="invite" />);
    expect(screen.getByRole("link", { name: /Invite Me/ })).toHaveAttribute("href", "/speaking?ref=post#invite");
    expect(screen.getByRole("link", { name: /See Past Events/ })).toHaveAttribute("href", "/speaking#past-events");
  });

  it.each([
    ["speaking", "Want Me to Speak? 🎤"],
    ["invite", "Want Me at Your Event? 🎤"],
    ["follow", "Stay in the Loop ✍🏽"],
    ["hire", "Let’s Work Together 💼"],
    ["contact", "Let's Connect 📨"],
  ] as const)("renders the %s variant heading", (variant, heading) => {
    render(<ConnectCTA variant={variant} />);
    expect(screen.getByRole("heading")).toHaveTextContent(heading);
  });
});

describe("CredentialsMarquee", () => {
  it("renders the credential links twice for a seamless loop", () => {
    render(<CredentialsMarquee />);
    const slack = screen.getAllByRole("link", { name: "Agentic SDLC @ Slack" });
    expect(slack).toHaveLength(2);
    expect(slack[0]).toHaveAttribute("href", "/experience/senior-software-engineer-agentic-sdlc");
    expect(screen.getAllByRole("link")).toHaveLength(16);
  });
});

describe("Hero", () => {
  it("renders the heading, descriptors, photo and action cards", () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hi, I'm Frances! 👋🏽");
    // The last word and emoji sit in their own nowrap span, so match the whole line
    expect(
      screen.getByText((_, el) => el?.tagName === "P" && el.textContent?.startsWith("Proud Peruvian-American") === true),
    ).toBeInTheDocument();
    expect(screen.getByAltText("Frances Coronel")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });
});

describe("LanguagesSection", () => {
  it("renders the default languages", () => {
    render(<LanguagesSection />);
    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.getByText("Spanish")).toBeInTheDocument();
  });

  it("renders custom languages", () => {
    render(<LanguagesSection languages={[{ flag: "🇫🇷", name: "French", level: "Basic" }]} />);
    expect(screen.getByText("French")).toBeInTheDocument();
    expect(screen.getByText("Basic")).toBeInTheDocument();
    expect(screen.queryByText("English")).toBeNull();
  });
});

describe("MemojiSection", () => {
  it("renders downloadable default memojis", () => {
    render(<MemojiSection />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(10);
    expect(links[0]).toHaveAttribute("href", "/images/assets/memoji-wave.png");
    expect(links[0]).toHaveAttribute("download");
    expect(links[0]).toHaveAttribute("title", "Download: Waving 👋🏽");
  });

  it("renders custom memojis", () => {
    render(<MemojiSection memojis={[{ src: "/m.png", alt: "Custom", mood: "Calm" }]} />);
    expect(screen.getByRole("link")).toHaveAttribute("title", "Download: Calm");
    expect(screen.getByAltText("Custom")).toBeInTheDocument();
  });
});

describe("NewsletterCTA", () => {
  it("renders the newsletter pitch and form", () => {
    render(<NewsletterCTA />);
    expect(screen.getByRole("heading")).toHaveTextContent("🦄 The Unicorn Engineer ✨");
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.getByText("No spam. Unsubscribe anytime.")).toBeInTheDocument();
  });
});

describe("OrganizationsPreview", () => {
  it("renders nothing without organizations", () => {
    const { container } = render(<OrganizationsPreview organizations={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links to each organization page", () => {
    const orgs = getOrganizations().slice(0, 3);
    render(<OrganizationsPreview organizations={orgs} />);
    expect(screen.getByRole("link", { name: "View all →" })).toHaveAttribute(
      "href",
      "/organizations"
    );
    for (const org of orgs) {
      expect(screen.getByRole("link", { name: org.name })).toHaveAttribute(
        "href",
        `/organizations/${org.slug}`
      );
    }
  });
});

describe("TestimonialsPreview", () => {
  it("renders nothing without testimonials", () => {
    const { container } = render(<TestimonialsPreview testimonials={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders testimonial cards with the default heading and background", () => {
    const testimonials = getTestimonials().slice(0, 3);
    const { container } = render(<TestimonialsPreview testimonials={testimonials} />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("What People Say");
    expect(screen.getByRole("link", { name: "See all testimonials →" })).toHaveAttribute(
      "href",
      "/testimonials"
    );
    expect(
      container.querySelectorAll(`a[href^="/testimonials/"]`)
    ).toHaveLength(3);
    expect(container.querySelector("section")).toHaveClass("bg-horchata-100");
  });

  it("accepts a custom heading and section class", () => {
    const { container } = render(
      <TestimonialsPreview
        testimonials={getTestimonials().slice(0, 1)}
        heading="Kind Words"
        sectionClassName="bg-white"
      />
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Kind Words");
    expect(container.querySelector("section")).toHaveAttribute("class", "bg-white");
  });
});

describe("TimelineSection", () => {
  const items = getExperiences()
    .slice(0, 2)
    .map((e) => ({
      title: e.title,
      subtitle: e.company,
      logo: e.companyLogo,
      slug: e.slug,
      startDate: e.startDate,
      endDate: e.endDate,
      description: e.description,
      linkPrefix: "/experience",
    }));

  it("renders nothing without items", () => {
    const { container } = render(
      <TimelineSection id="work" label="Career" heading="Experience" items={[]} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders a light section by default", () => {
    const { container } = render(
      <TimelineSection id="work" label="Career" heading="Experience 💼" items={items} />
    );
    const section = container.querySelector("section")!;
    expect(section).toHaveAttribute("id", "work");
    expect(section).not.toHaveClass("bg-horchata-100");
    expect(screen.getByText("Career")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Experience 💼");
    expect(screen.getByRole("link", { name: items[0].title })).toHaveAttribute(
      "href",
      `/experience/${items[0].slug}`
    );
  });

  it("renders a dark section when requested", () => {
    const { container } = render(
      <TimelineSection id="edu" label="School" heading="Education" items={items} dark />
    );
    expect(container.querySelector("section")).toHaveClass("bg-horchata-100");
  });
});

describe("PressSection", () => {
  const post = {
    slug: "featured-somewhere",
    title: "Featured Somewhere",
    date: "2026-01-01",
    excerpt: "A feature.",
    featuredImage: "",
    categories: ["press"],
    tags: [],
    organizations: [],
    skills: [],
    readingTime: "1 min read",
  } as unknown as Parameters<typeof PressSection>[0]["posts"][number];

  it("renders nothing without press posts", () => {
    const { container } = render(<PressSection posts={[]} total={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders its own section with the posts and a link to the Press category", () => {
    const { container } = render(<PressSection posts={[post]} total={30} />);
    expect(container.querySelector("section")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /In the Press/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all 30 →" })).toHaveAttribute("href", "/categories/press");
    expect(screen.getByRole("link", { name: "Featured Somewhere" })).toHaveAttribute("href", "/posts/featured-somewhere");
  });

  it("renders without a section when bare", () => {
    const { container } = render(<PressSection posts={[post]} total={1} bare />);
    expect(container.querySelector("section")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all 1 →" })).toBeInTheDocument();
  });
});

describe("TimelineSection collapse", () => {
  const items = getExperiences().map((e) => ({
    title: e.title,
    subtitle: e.company,
    logo: e.companyLogo,
    slug: e.slug,
    startDate: e.startDate,
    endDate: e.endDate,
    description: e.description,
    linkPrefix: "/experience",
  }));

  it("hides items after collapseAfter behind a button", () => {
    render(<TimelineSection id="work" label="Career" heading="Experience 💼" items={items} collapseAfter={2} noun="roles" />);
    expect(screen.getByRole("button", { name: new RegExp(`Show ${items.length - 2} earlier roles`) })).toBeInTheDocument();
    expect(screen.getByText(items[0].title).closest("[hidden]")).toBeNull();
    expect(screen.getAllByText(items[items.length - 1].title)[0].closest("[hidden]")).not.toBeNull();
  });

  it("shows everything when there are few items", () => {
    render(<TimelineSection id="work" label="Career" heading="Experience 💼" items={items.slice(0, 2)} collapseAfter={5} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("OnStageSection", () => {
  it("renders nothing without photos", () => {
    const { container } = render(<OnStageSection photos={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links photos that have a post and captions the rest", () => {
    render(
      <OnStageSection
        photos={[
          { src: "/images/a.jpg", alt: "On stage", caption: "Conf A", talk: "Talk A", href: "/posts/a" },
          { src: "/images/b.jpg", alt: "Crowd", caption: "Conf B" },
        ]}
      />
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("On Stage 🎤");
    expect(screen.getByRole("link", { name: /Conf A/ })).toHaveAttribute("href", "/posts/a");
    expect(screen.queryByRole("link", { name: /Conf B/ })).toBeNull();
    expect(screen.getByText("Talk A")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Crowd" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All talks/ })).toHaveAttribute("href", "/speaking");
  });
});

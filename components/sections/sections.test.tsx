// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { getAwards, getExperiences, getOrganizations, getTestimonials } from "@/lib/content";
import { ActionCards } from "./action-cards";
import { AwardsSection } from "./awards-section";
import { BioSection } from "./bio-section";
import { ConnectCTA } from "./connect-cta";
import { CredentialsMarquee } from "./credentials-marquee";
import { Hero } from "./hero";
import { LanguagesSection } from "./languages-section";
import { LIFE_PHOTOS, LifeSection } from "./life-section";
import { MemojiSection } from "./memoji-section";
import { NewsletterCTA } from "./newsletter-cta";
import { OrganizationsPreview } from "./organizations-preview";
import { PressSection } from "./press-section";
import { TestimonialsPreview } from "./testimonials-preview";
import { TimelineSection } from "./timeline-section";

afterEach(cleanup);

describe("ActionCards", () => {
  it("renders the speaking and coaching cards, since essays and the newsletter have their own sections", () => {
    render(<ActionCards />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/speaking?ref=home#invite", "/mentoring"]);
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
    expect(within(external).getByText("Award Org")).toBeInTheDocument();
    expect(within(external).getByText("January 10, 2023")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /Local Award/ })).toHaveAttribute(
      "href",
      "/awards/local"
    );
  });

  it("renders real awards from content", () => {
    const awards = getAwards();
    render(<AwardsSection awards={awards} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(awards.length);
  });
});

describe("BioSection", () => {
  it("renders each variant and widens colSpan=2 cards", () => {
    render(
      <BioSection
        variants={[
          { label: "Short", content: <p>Short bio</p> },
          { label: "Long", content: <p>Long bio</p>, colSpan: 2 },
        ]}
      />
    );
    const short = screen.getByRole("heading", { name: "Short" }).parentElement!;
    const long = screen.getByRole("heading", { name: "Long" }).parentElement!;
    expect(short).not.toHaveClass("md:col-span-2");
    expect(long).toHaveClass("md:col-span-2");
    expect(within(long).getByText("Long bio")).toBeInTheDocument();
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
    const speaker = screen.getAllByRole("link", { name: "GitHub Universe Speaker" });
    expect(speaker).toHaveLength(2);
    expect(speaker[0]).toHaveAttribute("href", "/speaking");
    expect(screen.getAllByRole("link")).toHaveLength(12);
    // The hero already says these, so the marquee doesn't repeat them
    expect(screen.queryByRole("link", { name: "Agentic SDLC @ Slack" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Peruvian-American" })).not.toBeInTheDocument();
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
    // 2 action cards (desktop) plus the phone-only Book a call and Invite me buttons
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "Book a call" })).toHaveAttribute("href", "/mentoring#book");
    expect(screen.getByRole("link", { name: "Invite me to speak" })).toHaveAttribute("href", "/speaking?ref=home_hero#invite");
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

describe("LifeSection", () => {
  it("renders every photo of Frances and Andrew with a caption, in a scrollable list keyboard users can reach", () => {
    render(<LifeSection />);
    const list = screen.getByRole("list", { name: "Photos of Frances and Andrew" });
    expect(list).toHaveAttribute("tabindex", "0");
    expect(within(list).getAllByRole("listitem")).toHaveLength(LIFE_PHOTOS.length);
    expect(screen.getByText("Pride with Luna 🏳️‍🌈")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Andrew & Me ❤️" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Andrew" })).toHaveAttribute("href", "https://andrewtrodriguez.com/");
  });

  it("only sets an object position when a photo has a focus point", () => {
    render(
      <LifeSection
        photos={[
          { src: "/a.jpg", alt: "A", caption: "A", width: 10, height: 10, focus: "10% 20%" },
          { src: "/b.jpg", alt: "B", caption: "B", width: 10, height: 10 },
        ]}
      />,
    );
    expect(screen.getByAltText("A")).toHaveStyle({ objectPosition: "10% 20%" });
    expect(screen.getByAltText("B").getAttribute("style") ?? "").not.toContain("object-position");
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

  it("leaves the Press category off the cards but keeps the others", () => {
    render(<PressSection posts={[{ ...post, categories: ["press", "podcast"] }]} total={1} />);
    expect(screen.queryByText("Press", { selector: "span" })).not.toBeInTheDocument();
    expect(screen.getByText("Podcast", { selector: "span" })).toBeInTheDocument();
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

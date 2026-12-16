// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Idea } from "@/lib/ideas";

const trackEvent = vi.fn();
vi.mock("@/lib/analytics", () => ({ trackEvent: (...args: unknown[]) => trackEvent(...args) }));

import { IdeasBoard } from "./ideas-board";

const ideas: Idea[] = [
  { slug: "robot-story", kind: "story", title: "Robot Story", year: 2023, emoji: "🤖", topics: ["ai"], blurb: "An AI runs everything." },
  {
    slug: "dog-app",
    kind: "startup",
    title: "Dog App",
    year: 2021,
    emoji: "🐕",
    topics: ["dogs"],
    blurb: "An app that matches dog walkers with pups nearby, tracks every walk on a map and sends the owner a photo of a happy dog at the end.",
  },
  { slug: "ai-tools", kind: "post", title: "My AI tools", emoji: "🧰", topics: ["ai"] },
  { slug: "erg-talk", kind: "talk", title: "ERG talk", emoji: "📊", topics: ["community"] },
];

function titles() {
  return screen.queryAllByRole("article").map((a) => within(a).getByRole("link").textContent);
}

afterEach(() => {
  cleanup();
  trackEvent.mockReset();
});

describe("IdeasBoard", () => {
  it("shows every idea with a count per kind", () => {
    render(<IdeasBoard ideas={ideas} />);
    expect(titles()).toEqual(["Robot Story", "Dog App", "My AI tools", "ERG talk"]);
    expect(screen.getByRole("button", { name: /All 4/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Stories 1/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Robot Story" })).toHaveAttribute("href", "#robot-story");
  });

  it("filters by kind and by topic, and the topic tags on a card set the topic", async () => {
    const user = userEvent.setup();
    render(<IdeasBoard ideas={ideas} />);

    await user.click(screen.getByRole("button", { name: /Startups 1/ }));
    expect(titles()).toEqual(["Dog App"]);

    await user.click(screen.getByRole("button", { name: /All 4/ }));
    await user.click(screen.getAllByRole("button", { name: "Show AI ideas" })[0]);
    expect(titles()).toEqual(["Robot Story", "My AI tools"]);
    expect(screen.getByRole("group", { name: "Topic" }).querySelector('[aria-pressed="true"]')).toHaveTextContent("AI");
    expect(screen.getByText("2 ideas")).toBeInTheDocument();

    const topics = screen.getByRole("group", { name: "Topic" });
    await user.click(within(topics).getByRole("button", { name: /^Dogs/ }));
    expect(titles()).toEqual(["Dog App"]);
    await user.click(within(topics).getByRole("button", { name: "Any topic" }));
    expect(titles()).toHaveLength(4);
  });

  it("searches titles, blurbs and topics, and clears from the empty state", async () => {
    const user = userEvent.setup();
    render(<IdeasBoard ideas={ideas} />);

    await user.type(screen.getByLabelText("Search ideas"), "runs everything");
    expect(titles()).toEqual(["Robot Story"]);

    await user.clear(screen.getByLabelText("Search ideas"));
    await user.type(screen.getByLabelText("Search ideas"), "zzz");
    expect(screen.getByText("No ideas match that yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Surprise me/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(titles()).toHaveLength(4);
  });

  it("Surprise me picks a visible idea, scrolls to it, focuses it and tracks it", async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    render(<IdeasBoard ideas={ideas} />);

    await user.click(screen.getByRole("button", { name: /Startups 1/ }));
    await user.click(screen.getByRole("button", { name: /Surprise me/ }));

    const card = document.getElementById("dog-app")!;
    expect(card).toHaveFocus();
    expect(screen.getByText(/Picked: Dog App/)).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith("idea_surprise", { idea: "dog-app", kind: "startup" });
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    vi.mocked(Math.random).mockRestore();
  });

  it("does not pick the same idea twice in a row, and jumps without animation for reduced motion", async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    render(<IdeasBoard ideas={ideas} />);

    await user.click(screen.getByRole("button", { name: /Surprise me/ }));
    await user.click(screen.getByRole("button", { name: /Surprise me/ }));
    expect(trackEvent.mock.calls.map((c) => (c[1] as { idea: string }).idea)).toEqual(["robot-story", "dog-app"]);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "auto", block: "center" });
    vi.mocked(Math.random).mockRestore();
  });

  it("cuts long blurbs on phones and expands them with Read more", async () => {
    const user = userEvent.setup();
    render(<IdeasBoard ideas={ideas} />);

    expect(screen.getAllByRole("button", { name: /Read more/ })).toHaveLength(1);
    const more = screen.getByRole("button", { name: "Read more about Dog App" });
    const blurb = document.getElementById("dog-app-blurb")!;
    expect(more).toHaveAttribute("aria-controls", "dog-app-blurb");
    expect(blurb).toHaveClass("line-clamp-3");

    await user.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(more).toHaveTextContent("Show less");
    expect(blurb).not.toHaveClass("line-clamp-3");

    await user.click(more);
    expect(blurb).toHaveClass("line-clamp-3");
  });

  it("shows phones 12 cards at a time, and reveals a Surprise pick further down", async () => {
    const user = userEvent.setup();
    const many: Idea[] = Array.from({ length: 30 }, (_, n) => ({
      slug: `idea-${n}`,
      kind: "post",
      title: `Idea ${n}`,
      emoji: "💡",
      topics: ["writing"],
    }));
    render(<IdeasBoard ideas={many} />);

    const hiddenOnPhones = () => document.querySelectorAll("li.hidden").length;
    expect(titles()).toHaveLength(30);
    expect(hiddenOnPhones()).toBe(18);

    await user.click(screen.getByRole("button", { name: "Show more ideas (18 left)" }));
    expect(hiddenOnPhones()).toBe(6);

    vi.spyOn(Math, "random").mockReturnValue(0.99);
    await user.click(screen.getByRole("button", { name: /Surprise me/ }));
    expect(hiddenOnPhones()).toBe(0);
    expect(screen.queryByRole("button", { name: /Show more ideas/ })).not.toBeInTheDocument();
    vi.mocked(Math.random).mockRestore();
  });

  it("counts each chip against the other filter and hides chips with nothing to show", async () => {
    const user = userEvent.setup();
    render(<IdeasBoard ideas={ideas} />);
    const kinds = screen.getByRole("group", { name: "Kind" });
    const topics = screen.getByRole("group", { name: "Topic" });
    expect(within(topics).getByRole("button", { name: "AI 2" })).toBeInTheDocument();

    await user.click(within(kinds).getByRole("button", { name: /Startups 1/ }));
    expect(within(topics).queryByRole("button", { name: /^AI/ })).not.toBeInTheDocument();
    expect(within(topics).getByRole("button", { name: "Dogs 1" })).toBeInTheDocument();

    await user.click(within(kinds).getByRole("button", { name: /All 4/ }));
    await user.click(within(topics).getByRole("button", { name: "AI 2" }));
    expect(within(kinds).getByRole("button", { name: /All 2/ })).toBeInTheDocument();
    expect(within(kinds).queryByRole("button", { name: /Startups/ })).not.toBeInTheDocument();
    // The picked chip stays even when the search leaves it empty
    await user.type(screen.getByLabelText("Search ideas"), "zzz");
    expect(within(topics).getByRole("button", { name: "AI 0" })).toHaveAttribute("aria-pressed", "true");
    await user.clear(screen.getByLabelText("Search ideas"));
    await user.click(within(topics).getByRole("button", { name: "Any topic" }));
    await user.click(within(kinds).getByRole("button", { name: /Talks 1/ }));
    await user.type(screen.getByLabelText("Search ideas"), "zzz");
    expect(within(kinds).getByRole("button", { name: /Talks 0/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("brings the results back into view after a filter tap from further down", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    render(<IdeasBoard ideas={ideas} />);
    const results = screen.getByText("4 ideas");
    const kinds = screen.getByRole("group", { name: "Kind" });

    // Results still on screen: no jump
    await user.click(within(kinds).getByRole("button", { name: /Stories 1/ }));
    expect(scrollIntoView).not.toHaveBeenCalled();

    // Results scrolled above the screen: jump back to them
    vi.spyOn(results, "getBoundingClientRect").mockReturnValue({ top: -500 } as DOMRect);
    await user.click(within(kinds).getByRole("button", { name: /All/ }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });

    // Reduced motion jumps without animating
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    await user.click(within(kinds).getByRole("button", { name: /Posts/ }));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "auto", block: "start" });

    // Typing in search does not jump
    scrollIntoView.mockClear();
    await user.type(screen.getByLabelText("Search ideas"), "a");
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

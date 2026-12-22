import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { cardEmojiKey, cardEmojiSrc } from "./card-emoji";
import { getAllPosts } from "./content";
import { FEATURED_PROJECTS } from "@/components/sections/featured-projects";
import { AI_WORK_ITEMS } from "@/components/sections/ai-work";
import { WORK_AI_PROJECTS } from "@/app/work/work-content";

describe("cardEmojiKey", () => {
  it("drops variation selectors and skin tones", () => {
    expect(cardEmojiKey("🔔")).toBe("1f514");
    expect(cardEmojiKey("⚙️")).toBe("2699");
    expect(cardEmojiKey("✍🏽")).toBe("270d");
    expect(cardEmojiKey("👩🏽‍💻")).toBe("1f469-200d-1f4bb");
  });

  it("builds the public path", () => {
    expect(cardEmojiSrc("🦉")).toBe("/images/emoji/1f989.webp");
  });
});

describe("card emoji pictures", () => {
  const exists = (emoji: string) => existsSync(path.join(process.cwd(), "public", cardEmojiSrc(emoji)));

  it("exist for every post and project with a card emoji", () => {
    const missing = getAllPosts()
      .filter((p) => p.cardEmoji && !exists(p.cardEmoji))
      .map((p) => `${p.slug}: ${p.cardEmoji}`);
    expect(missing).toEqual([]);
  });

  it("exist for every homepage and Work page card with an emoji", () => {
    const emojis = [...FEATURED_PROJECTS, ...AI_WORK_ITEMS, ...WORK_AI_PROJECTS].flatMap((item) => (item.emoji ? [item.emoji] : []));
    expect(emojis.filter((e) => !exists(e))).toEqual([]);
  });
});

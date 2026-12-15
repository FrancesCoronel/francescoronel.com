import { describe, expect, it } from "vitest";
import { SHARE_CARD_SIZE, shareCardLabel, shareCardTitle, shareCardTitleSize } from "./share-card";

describe("share card helpers", () => {
  it("is the 1200x630 size LinkedIn and X show uncropped", () => {
    expect(SHARE_CARD_SIZE).toEqual({ width: 1200, height: 630 });
  });

  it("strips emoji (with skin tones and joiners) from the title", () => {
    expect(shareCardTitle("Shipping Slack's Sidebar Indentation 💅🏽")).toBe("Shipping Slack's Sidebar Indentation");
    expect(shareCardTitle("HR DevFest - Web Design Talk 🎨️")).toBe("HR DevFest - Web Design Talk");
    expect(shareCardTitle("Team 👩🏽‍💻 night 🇵🇪")).toBe("Team night");
    expect(shareCardTitle("🎉")).toBe("Frances Coronel");
  });

  it("keeps accents and punctuation", () => {
    expect(shareCardTitle("¡Hola! Raquel Vélez — 2024")).toBe("¡Hola! Raquel Vélez — 2024");
  });

  it("shrinks long titles", () => {
    expect(shareCardTitleSize("Short")).toBe(76);
    expect(shareCardTitleSize("x".repeat(45))).toBe(66);
    expect(shareCardTitleSize("x".repeat(70))).toBe(56);
    expect(shareCardTitleSize("x".repeat(110))).toBe(48);
  });

  it("labels with the category and year", () => {
    expect(shareCardLabel("Speaking", "2024-05-01")).toBe("Speaking · 2024");
    expect(shareCardLabel(undefined, "2013-01-01")).toBe("Blog · 2013");
    expect(shareCardLabel("Essays", "")).toBe("Essays");
  });
});

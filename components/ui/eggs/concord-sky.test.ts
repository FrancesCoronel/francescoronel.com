import { describe, expect, it } from "vitest";
import { HILLS, SKIES, contrast, scene, season, skyTone, type Season, type Tone } from "./concord-sky";

describe("concord sky", () => {
  it("names the time of day through the whole clock", () => {
    expect([5, 6.5, 9, 13, 16, 18, 19.5, 23, 2].map(skyTone)).toEqual([
      "predawn", "dawn", "morning", "midday", "golden", "sunset", "dusk", "night", "night",
    ]);
  });

  it("turns the hills green in the wet months and gold in the dry ones", () => {
    expect([12, 1, 2, 3, 5, 6, 8, 9, 11].map(season)).toEqual([
      "winter", "winter", "winter", "spring", "spring", "summer", "summer", "fall", "fall",
    ]);
  });

  it("captions the scene", () => {
    expect(scene("golden", "summer").caption).toBe("Summer golden hour in Concord, CA");
  });

  // The hills and Mount Diablo are what make the window read as a sky, so each
  // must stand out from the horizon at 3:1 (WCAG's bar for graphics) in every
  // season and at every hour.
  it.each((Object.keys(SKIES) as Tone[]).flatMap((t) => (Object.keys(HILLS) as Season[]).map((s) => [t, s] as const)))(
    "keeps %s in %s at 3:1 or more",
    (tone, when) => {
      const view = scene(tone, when);
      expect(contrast(view.hill, view.horizon)).toBeGreaterThanOrEqual(3);
      expect(contrast(view.diablo, view.horizon)).toBeGreaterThanOrEqual(3);
    },
  );

  it("measures contrast like WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#ffffff", "#ffffff")).toBe(1);
  });
});

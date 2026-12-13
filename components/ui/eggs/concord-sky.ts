/**
 * The look of the sky clock's little window onto Concord, CA: the sky for the
 * time of day, Mount Diablo's twin peaks behind the hills, and hills that are
 * green in the wet months and gold in the dry ones. No React here, so the
 * palette can be checked for contrast in tests.
 */

export type Tone = "predawn" | "dawn" | "morning" | "midday" | "golden" | "sunset" | "dusk" | "night";
export type Season = "winter" | "spring" | "summer" | "fall";

export const HOME_TOWN = "Concord, CA";

/** Time-of-day names for the caption, in Frances's hours (0 to 24). */
export const TONE_LABEL: Record<Tone, string> = {
  predawn: "before dawn",
  dawn: "sunrise",
  morning: "morning",
  midday: "midday",
  golden: "golden hour",
  sunset: "sunset",
  dusk: "dusk",
  night: "night",
};

/** Sky gradient (top to the horizon) and Mount Diablo's color for each time of day. */
export const SKIES: Record<Tone, { top: string; horizon: string; diablo: string }> = {
  predawn: { top: "#141c42", horizon: "#5a6aa6", diablo: "#171b36" },
  dawn: { top: "#5d78c2", horizon: "#f7cba8", diablo: "#5a4a6e" },
  morning: { top: "#3d97dc", horizon: "#c4e6f8", diablo: "#4b5f80" },
  midday: { top: "#2b86d6", horizon: "#b3dcf6", diablo: "#46597a" },
  golden: { top: "#4a86c8", horizon: "#f8d592", diablo: "#5b4b5e" },
  sunset: { top: "#3a3577", horizon: "#f39463", diablo: "#3c2a4a" },
  dusk: { top: "#1f2456", horizon: "#b2708a", diablo: "#251c3a" },
  night: { top: "#0a1636", horizon: "#4d63a0", diablo: "#0d1329" },
};

/** The near hills: daytime and after-dark colors for each season. */
export const HILLS: Record<Season, { day: string; dark: string }> = {
  winter: { day: "#2f5f37", dark: "#08120b" },
  spring: { day: "#2c6a32", dark: "#08130a" },
  summer: { day: "#8a6420", dark: "#140e05" },
  fall: { day: "#7a5524", dark: "#120c06" },
};

const DARK_TONES = new Set<Tone>(["predawn", "sunset", "dusk", "night"]);

export function skyTone(hours: number): Tone {
  if (hours >= 4.5 && hours < 6) return "predawn";
  if (hours >= 6 && hours < 7.5) return "dawn";
  if (hours >= 7.5 && hours < 11) return "morning";
  if (hours >= 11 && hours < 15) return "midday";
  if (hours >= 15 && hours < 17.5) return "golden";
  if (hours >= 17.5 && hours < 19.25) return "sunset";
  if (hours >= 19.25 && hours < 20) return "dusk";
  return "night";
}

/** Bay Area seasons as the hills see them: month is 1 to 12. */
export function season(month: number): Season {
  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "fall";
}

export function scene(tone: Tone, when: Season) {
  const sky = SKIES[tone];
  const hill = DARK_TONES.has(tone) ? HILLS[when].dark : HILLS[when].day;
  const name = when[0].toUpperCase() + when.slice(1);
  return { ...sky, hill, caption: `${name} ${TONE_LABEL[tone]} in ${HOME_TOWN}` };
}

/** WCAG contrast ratio between two #rrggbb colors. */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Blend two #rrggbb colors: t = 0 gives a, t = 1 gives b. Used for shading. */
export function mix(a: string, b: string, t: number) {
  const ch = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, "0"))
    .join("")}`;
}

export const isDark = (tone: Tone) => DARK_TONES.has(tone);

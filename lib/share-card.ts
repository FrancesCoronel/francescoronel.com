/**
 * Helpers for the generated 1200x630 share card every post gets
 * (`app/posts/[slug]/opengraph-image.tsx`). Kept free of React so they're easy to test.
 */

export const SHARE_CARD_SIZE = { width: 1200, height: 630 } as const;

// Emoji and their joiners/variation selectors. The card's font has no emoji
// glyphs, and fetching emoji images at build time would add a network call per post.
const EMOJI = /(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|‍|️|⃣)+/gu;

/** The post title as the card shows it: emoji removed, whitespace tidied. */
export function shareCardTitle(title: string): string {
  return title.replace(EMOJI, "").replace(/\s+/g, " ").trim() || "Frances Coronel";
}

/** Title size in px, smaller for longer titles so up to ~110 characters fit in four lines. */
export function shareCardTitleSize(title: string): number {
  const length = title.length;
  if (length <= 30) return 76;
  if (length <= 50) return 66;
  if (length <= 75) return 56;
  return 48;
}

/** The small label above the title, e.g. "Speaking · 2024". */
export function shareCardLabel(categoryName: string | undefined, date: string): string {
  const year = /^\d{4}/.exec(date)?.[0];
  return [categoryName ?? "Blog", year].filter(Boolean).join(" · ");
}

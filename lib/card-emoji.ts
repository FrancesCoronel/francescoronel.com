/**
 * Emoji tiles stand in for card images that aren't photos (flyers, screenshots,
 * title covers, logos), so post and project cards show a picture without text.
 * A post opts in with `cardEmoji` frontmatter; its featuredImage still feeds the
 * post page, share cards and cross-posts.
 *
 * Tiles use Microsoft's Fluent 3D emoji (MIT, github.com/microsoft/fluentui-emoji),
 * saved as public/images/emoji/<code points>.webp. People and hands use the
 * Medium skin tone file, matching the site's 🏽 rule.
 */

const VARIATION_SELECTOR = /️/g;
const SKIN_TONES = /[\u{1F3FB}-\u{1F3FF}]/gu;

/** Code points of the emoji without variation selectors or skin tones, like "1f469-200d-1f4bb" */
export function cardEmojiKey(emoji: string): string {
  return Array.from(emoji.trim().replace(VARIATION_SELECTOR, "").replace(SKIN_TONES, ""))
    .map((char) => char.codePointAt(0)!.toString(16))
    .join("-");
}

/** Public path of the 3D picture for an emoji */
export function cardEmojiSrc(emoji: string): string {
  return `/images/emoji/${cardEmojiKey(emoji)}.webp`;
}

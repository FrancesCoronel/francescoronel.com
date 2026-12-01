/**
 * Logos whose ink is too dark to read on the dark theme's surfaces. Each one
 * has a light companion next to it named `<file>-dark.<ext>`, which
 * `<LogoImage>` swaps in when the site is in dark mode.
 */
const LOGOS_WITH_DARK_VARIANT = new Set([
  "/images/organizations/anthropic.svg",
  "/images/organizations/aspen-institute.png",
  "/images/organizations/aspen-institute-latinos-and-society-program-ailas.png",
  "/images/organizations/athenahealth.png",
  "/images/organizations/bootup.png",
  "/images/organizations/cmx-academy.png",
  "/images/organizations/deep-atlas.svg",
  "/images/organizations/doximity.png",
  "/images/organizations/github.png",
  "/images/organizations/hack-reactor.png",
  "/images/organizations/leland.svg",
  "/images/organizations/notion.svg",
  "/images/organizations/sabio.png",
  "/images/organizations/sierra-club.png",
  "/images/organizations/tidewater-community-college.png",
  "/images/organizations/times-up.png",
  "/images/organizations/unidos-us.png",
  "/images/organizations/virginia-zoo.png",
  "/images/organizations/women-who-code.png",
  "/images/organizations/wwf.png",
]);

/** The dark-mode version of a logo, or null when the logo reads fine on dark surfaces as is. */
export function getDarkLogoSrc(src: string | null | undefined): string | null {
  if (!src || !LOGOS_WITH_DARK_VARIANT.has(src)) return null;
  return src.replace(/(\.[a-z]+)$/, "-dark$1");
}

import { track } from "@vercel/analytics";

export type EventProps = Record<string, string | number | boolean | null | undefined>;

/**
 * Sends one custom event to Vercel Analytics.
 *
 * Never throws: analytics must not break the page, and the script may be
 * missing (not on Vercel, an ad blocker).
 */
export function trackEvent(name: string, props: EventProps = {}) {
  const clean: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined) clean[key] = value;
  }

  // The same queue @vercel/analytics sets up when its component mounts.
  // Creating it here keeps events fired before then (a 404 logged on load)
  // until the script arrives, instead of dropping them.
  window.va ??= (event, properties) => {
    (window.vaq ??= []).push([event, properties]);
  };
  try {
    track(name, clean);
  } catch {
    // Vercel Analytics not loaded
  }
}

const DOWNLOAD_EXT = /\.(pdf|zip|docx?|xlsx?|pptx?|csv|key|dmg|epub)$/i;

/**
 * Works out what a click on a link means for analytics, or null if it's an
 * ordinary internal navigation (pageviews already cover those).
 */
export function classifyLink(
  href: string,
  origin: string,
  { download = false }: { download?: boolean } = {},
): { name: string; props: EventProps } | null {
  if (href.startsWith("mailto:")) {
    return { name: "contact_click", props: { method: "email" } };
  }
  if (href.startsWith("tel:")) {
    return { name: "contact_click", props: { method: "phone" } };
  }

  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  if (download || DOWNLOAD_EXT.test(url.pathname)) {
    const file = url.pathname.slice(url.pathname.lastIndexOf("/") + 1);
    return { name: "file_download", props: { file_name: file, url: url.href } };
  }
  if (url.origin !== origin) {
    return { name: "outbound_click", props: { domain: url.hostname, url: url.href } };
  }
  return null;
}

/** Elements a click on counts as an interaction, beyond links (see classifyLink) */
export const CLICKABLE =
  'button, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], summary, [data-track], a[href^="#"]';

/**
 * The name an interaction is logged under: `data-track` when the element
 * sets one, else what a screen reader would call it (aria-label, its <label>,
 * its text), else its placeholder, name or id. Never a field's value.
 */
export function interactionLabel(el: Element): string | undefined {
  const tidy = (s: string | null | undefined) => s?.replace(/\s+/g, " ").trim().slice(0, 100) || undefined;
  const labelledBy = el.getAttribute("aria-labelledby");
  const fieldLabels = "labels" in el ? (el as HTMLInputElement).labels : null;
  return (
    tidy(el.getAttribute("data-track")) ??
    tidy(el.getAttribute("aria-label")) ??
    tidy(labelledBy && el.ownerDocument.getElementById(labelledBy)?.textContent) ??
    tidy(fieldLabels?.[0]?.textContent) ??
    (/^(INPUT|SELECT|TEXTAREA|FORM)$/.test(el.tagName) ? undefined : tidy(el.textContent)) ??
    tidy(el.getAttribute("placeholder")) ??
    tidy(el.getAttribute("title")) ??
    tidy(el.getAttribute("name")) ??
    tidy(el.id)
  );
}

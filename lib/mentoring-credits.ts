// Prepaid mentoring packages for the mentee portal (/mentoring/portal): how
// many calls a mentee bought through Stripe payment links, and how many they
// have left. Nothing is stored: purchases are read live from Stripe's
// Checkout Sessions with STRIPE_READ_KEY (a restricted key that can only read
// Checkout Sessions), and calls used are the prepaid Cal.com bookings the
// portal already loaded.

import type { MenteeSession } from "./mentee-sessions";

const STRIPE_SESSIONS_API = "https://api.stripe.com/v1/checkout/sessions";
// Checkout Sessions are listed 100 at a time. All of them are read and matched
// here rather than with Stripe's email filter, which is case sensitive.
const MAX_PAGES = 10;

export type CallLength = "hour" | "half-hour";

/** Every Stripe payment link that ever sold prepaid calls, and how many calls one purchase is */
export const PACKAGE_LINKS: Record<string, { calls: number; length: CallLength }> = {
  plink_1QvPnbJOE15tvMHYLh2vRdgo: { calls: 3, length: "hour" }, // 3 x 1-Hour Mentoring Calls
  plink_1QvPpCJOE15tvMHYKP5LdkZ0: { calls: 6, length: "hour" }, // 6 x 1-Hour Mentoring Calls
  plink_1PpgCdJOE15tvMHYCxpDKN2g: { calls: 6, length: "hour" }, // 6 x 1-Hour (2024, inactive)
  plink_1PpgBVJOE15tvMHYK6aAqeBD: { calls: 3, length: "hour" }, // 3 x 1-Hour (2024, inactive)
  plink_1Ppg78JOE15tvMHYRYAT3pzz: { calls: 1, length: "hour" }, // 1-Hour (2024, inactive)
  plink_1PpfvFJOE15tvMHY0raSGLyL: { calls: 1, length: "hour" }, // 1-Hour (2024, inactive)
  plink_1OYfonJOE15tvMHYtFSdCp2U: { calls: 1, length: "half-hour" }, // 1 Mentoring Call (inactive)
  plink_1OYfhXJOE15tvMHYIGpg3114: { calls: 1, length: "half-hour" }, // 1 Mentoring Call (inactive)
  plink_1MMFuWJOE15tvMHYbYoWn77I: { calls: 1, length: "half-hour" }, // 1 Mentoring Call (inactive)
};

/** The hidden Cal.com event types prepaid calls are booked on, and their booking pages */
export const PREPAID_EVENT_TYPES: Record<number, { length: CallLength; bookUrl: string }> = {
  995711: { length: "hour", bookUrl: "https://cal.com/francescoronel/mentoring-hour-prepaid" },
  995648: { length: "half-hour", bookUrl: "https://cal.com/francescoronel/mentoring-prepaid" },
};

export interface PackageCredits {
  length: CallLength;
  bought: number;
  used: number;
  left: number;
  bookUrl: string;
}

interface CheckoutSession {
  status?: string;
  payment_status?: string;
  payment_link?: string | null;
  customer_details?: { email?: string | null } | null;
  line_items?: { data?: { quantity?: number | null }[] } | null;
}

/** Calls bought per call length from the paid package checkouts that belong to `email` */
export function callsBought(sessions: CheckoutSession[], email: string): Map<CallLength, number> {
  const bought = new Map<CallLength, number>();
  for (const session of sessions) {
    if (session.status !== "complete" || session.payment_status !== "paid") continue;
    if (session.customer_details?.email?.trim().toLowerCase() !== email) continue;
    const pack = session.payment_link ? PACKAGE_LINKS[session.payment_link] : undefined;
    if (!pack) continue;
    const quantity = session.line_items?.data?.reduce((sum, item) => sum + (item.quantity ?? 1), 0) || 1;
    bought.set(pack.length, (bought.get(pack.length) ?? 0) + pack.calls * quantity);
  }
  return bought;
}

/**
 * Credits for each call length the mentee bought. A prepaid booking that isn't
 * cancelled uses one call, whether it's coming up, waiting for Frances to
 * confirm, or done.
 */
export function packageCredits(bought: Map<CallLength, number>, sessions: MenteeSession[]): PackageCredits[] {
  const credits: PackageCredits[] = [];
  // Hour calls first: they're the package on sale now
  for (const { length, bookUrl } of [PREPAID_EVENT_TYPES[995711], PREPAID_EVENT_TYPES[995648]]) {
    const total = bought.get(length) ?? 0;
    if (!total) continue;
    const used = sessions.filter(
      (s) => s.status !== "cancelled" && s.eventTypeId !== null && PREPAID_EVENT_TYPES[s.eventTypeId]?.length === length
    ).length;
    credits.push({ length, bought: total, used, left: Math.max(0, total - used), bookUrl });
  }
  return credits;
}

/**
 * Calls `email` bought in prepaid packages, by call length. Returns null when
 * Stripe isn't configured or doesn't answer, so the portal can leave the
 * package panel out instead of showing a wrong count.
 */
export async function fetchCallsBought(
  email: string,
  apiKey = process.env.STRIPE_READ_KEY
): Promise<Map<CallLength, number> | null> {
  if (!apiKey) return null;
  const sessions: CheckoutSession[] = [];
  let startingAfter: string | undefined;
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const url = new URL(STRIPE_SESSIONS_API);
      url.searchParams.set("status", "complete");
      url.searchParams.set("limit", "100");
      url.searchParams.append("expand[]", "data.line_items");
      if (startingAfter) url.searchParams.set("starting_after", startingAfter);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" });
      if (!res.ok) return null;
      const body = (await res.json()) as { data?: (CheckoutSession & { id?: string })[]; has_more?: boolean };
      const data = Array.isArray(body.data) ? body.data : [];
      sessions.push(...data);
      startingAfter = data.at(-1)?.id;
      if (!body.has_more || !startingAfter) break;
    }
  } catch {
    return null;
  }
  return callsBought(sessions, email);
}

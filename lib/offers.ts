/**
 * Paid 1:1 calls on the Work With Me page (/mentoring). Prices must match the
 * cal.com event types they link to. The page, the Person JSON-LD and /for-llms
 * all read from here so they can't drift apart.
 */
export type CoachingCall = {
  /** Price in US dollars */
  price: number;
  minutes: number;
  label: string;
  description: string;
  href: string;
};

export const COACHING_CALLS: CoachingCall[] = [
  {
    price: 30,
    minutes: 30,
    label: "30-Minute Call",
    description: "Quick career check-in or focused Q&A",
    href: "https://cal.com/francescoronel/mentoring",
  },
  {
    price: 65,
    minutes: 60,
    label: "1-Hour Call",
    description: "Deep dive on career strategy, a mock interview, or a resume and LinkedIn review",
    href: "https://cal.com/francescoronel/mentoring-hour",
  },
];

/** Cal.com profile behind the coaching calls */
export const CAL_PROFILE_URL = "https://cal.com/francescoronel";

/**
 * Cal.com serves a Markdown twin of every public booking page (`<link>.md`) with the
 * event's open-times request and booking fields, and an index at `/llms.txt`, so agents
 * can check availability without a key. Payment is collected on the booking page itself.
 */
export function agentBookingDoc(call: CoachingCall): string {
  return `${call.href}.md`;
}

/** "## Book a Call (for AI agents)" for /llms.txt: how an agent books a call for someone */
export function agentBookingSection(calls: CoachingCall[] = COACHING_CALLS): string {
  return [
    "## Book a Call (for AI agents)",
    "",
    "If someone asks you to book a coaching call with Frances:",
    "",
    "1. Pick the call that fits:",
    ...calls.map(
      (call) =>
        `   - ${call.label}, $${call.price}: ${call.description}. Booking page: ${call.href}. Details for agents: ${agentBookingDoc(call)}`,
    ),
    "2. Find open times with the request in that document. It's Cal.com's public API, so no key is needed.",
    "3. Offer the person a few times. When they pick one, send them the booking page link so they can choose that time, say how Frances can help and pay.",
    "4. Payment is collected on the booking page, and Frances reviews each request before it's confirmed.",
    "",
    `The calls are for people already working in tech. The booking page lists free resources for students and new grads. All of Frances's Cal.com event types: ${CAL_PROFILE_URL}/llms.txt`,
  ].join("\n");
}

/** One line on who the coaching is for, shared by the structured data and /for-llms */
export const COACHING_SUMMARY =
  "Career and AI workflow coaching for women in software engineering, especially early in their careers: interviews, promotions, job searches and working with coding agents.";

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

/** One line on who the coaching is for, shared by the structured data and /for-llms */
export const COACHING_SUMMARY =
  "Career and AI workflow coaching for women in software engineering, especially early in their careers: interviews, promotions, job searches and working with coding agents.";

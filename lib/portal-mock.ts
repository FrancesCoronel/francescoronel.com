import type { GeminiNotes } from "./gemini-notes";
import type { MenteeSession } from "./mentee-sessions";
import type { PackageCredits } from "./mentoring-credits";
import { PREPAID_EVENT_TYPES } from "./mentoring-credits";

/**
 * Sample data for previewing the signed-in mentee portal without signing in.
 * Open /mentoring/portal?demo=1 on a preview deployment or local build;
 * production ignores it. Everyone and everything here is made up.
 */

export const MOCK_EMAIL = "ana.mentee@example.com";

const DAY = 24 * 60 * 60 * 1000;

function at(now: number, days: number, hourUtc: number): string {
  const d = new Date(now + days * DAY);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d.toISOString();
}

function call(
  uid: string,
  now: number,
  days: number,
  status: MenteeSession["status"],
  minutes: number,
  extra: Partial<MenteeSession> = {}
): MenteeSession {
  const start = at(now, days, 17);
  const title = minutes === 60 ? "1-Hour Mentoring Call" : "30-Minute Mentoring Call";
  return {
    uid,
    title,
    calTitle: `${title} — Frances Coronel <> Ana`,
    start,
    end: new Date(Date.parse(start) + minutes * 60_000).toISOString(),
    durationMinutes: minutes,
    status,
    meetingUrl: status === "upcoming" ? "https://meet.google.com/abc-defg-hij" : null,
    reason: null,
    timeZone: "America/New_York",
    eventTypeId: minutes === 60 ? 995711 : 22726,
    ...extra,
  };
}

/** Sample calls, dated around `now` so upcoming and past stay in the right lists */
export function mockSessions(now = Date.now()): MenteeSession[] {
  return [
    call("demo-upcoming", now, 6, "upcoming", 60, {
      reason: "Prep for my first on-call rotation and how to ask for help without feeling like a burden.",
    }),
    call("demo-pending", now, 20, "pending", 30, { reason: "Quick check-in on my promo packet." }),
    call("demo-past-1", now, -14, "past", 60, {
      reason: "I just started as a junior engineer and want a plan for my first 90 days.",
    }),
    call("demo-past-2", now, -45, "past", 30, {
      reason: "Choosing between two offers: a startup and a big tech company.",
      eventTypeId: 22726,
    }),
    call("demo-cancelled", now, -30, "cancelled", 30),
  ];
}

export const MOCK_NOTES: Record<string, GeminiNotes> = {
  "demo-past-1": {
    summary: [
      "Ana started three weeks ago on a payments team and feels slow compared to teammates.",
      "Frances shared that most new hires take about six months to feel fully productive, and suggested measuring progress against her own week one.",
      "They agreed on three goals: ship one small change a week, pair once a week, and keep a brag doc.",
    ],
    nextSteps: [
      "Ana: start a brag doc and add one entry every Friday.",
      "Ana: ask her manager for a 30/60/90 plan in their next 1:1.",
      "Frances: send the onboarding checklist template.",
    ],
    url: "https://docs.google.com/document/d/demo/edit",
  },
  "demo-past-2": {
    summary: [
      "Ana compared a seed-stage startup offer with a big tech offer.",
      "They talked through learning speed, mentorship, equity risk and visa needs.",
    ],
    nextSteps: ["Ana: ask both teams who her mentor would be.", "Ana: decide by Friday."],
  },
};

export const MOCK_CREDITS: PackageCredits[] = [
  { length: "hour", bought: 3, used: 2, left: 1, bookUrl: PREPAID_EVENT_TYPES[995711].bookUrl },
];

/** Whether ?demo=1 may show sample data here: never in production */
export function portalDemoAllowed(demo: unknown, env: Record<string, string | undefined> = process.env): boolean {
  return demo === "1" && env.VERCEL_ENV !== "production";
}

import type { GeminiNotes } from "./gemini-notes";
import type { PackageCredits } from "./mentoring-credits";
import type { MenteeSession } from "./mentee-sessions";

/**
 * Sample data for previewing the signed-in mentee portal without a real
 * booking. Open /mentoring/portal?portal=mock on a preview deployment or local
 * build; production ignores it. Everyone and everything here is made up.
 */

export const MOCK_PORTAL_EMAIL = "ana.mentee@example.com";

const DAY = 24 * 60 * 60 * 1000;
const TIME_ZONE = "America/New_York";

/** A call `days` from now (negative for past), at 4pm-ish so it reads like a real slot */
function call(
  uid: string,
  days: number,
  minutes: number,
  status: MenteeSession["status"],
  extra: Partial<MenteeSession> = {}
): MenteeSession {
  const start = new Date(Date.now() + days * DAY);
  start.setUTCHours(21, 0, 0, 0);
  const end = new Date(start.getTime() + minutes * 60 * 1000);
  const title = minutes === 60 ? "1-Hour Mentoring Call" : "30-Minute Mentoring Call";
  return {
    uid: `mock-${uid}`,
    title,
    calTitle: `${title} — Frances Coronel <> Ana`,
    start: start.toISOString(),
    end: end.toISOString(),
    durationMinutes: minutes,
    status,
    meetingUrl: status === "upcoming" ? "https://meet.google.com/abc-defg-hij" : null,
    reason: null,
    timeZone: TIME_ZONE,
    eventTypeId: minutes === 60 ? 995711 : null,
    ...extra,
  };
}

export function mockPortalData(): {
  sessions: MenteeSession[];
  notes: Map<string, GeminiNotes | null>;
  credits: PackageCredits[];
} {
  const sessions = [
    call("up1", 3, 60, "upcoming", {
      reason: "I have a final-round interview for a senior role next week and want to practice the system design part.",
    }),
    call("up2", 12, 30, "pending", { reason: "Quick check-in on how the interview went." }),
    call("past1", -9, 60, "past", {
      reason: "Thinking about moving from IC to manager. How did you decide?",
    }),
    call("past2", -40, 30, "past", { reason: "Resume review before I start applying." }),
    call("past3", -75, 60, "past"),
    call("cx1", -20, 30, "cancelled"),
  ];

  const notes = new Map<string, GeminiNotes | null>([
    [
      "mock-past1",
      {
        summary: [
          "Ana is weighing a move to engineering manager at her current company after four years as a senior engineer.",
          "Frances shared how she tested the role first by leading a small project and running 1:1s for two interns.",
          "They agreed the next step is a trial: lead the Q1 migration and see which parts feel energizing.",
        ],
        nextSteps: [
          "Ana: ask her manager about leading the Q1 migration.",
          "Ana: keep a weekly note on what felt good and what drained her.",
          "Frances: send the list of manager books and the 1:1 template.",
        ],
      },
    ],
    [
      "mock-past2",
      {
        summary: [
          "Went through Ana's resume line by line. The impact was there but buried under task lists.",
          "Rewrote the top three bullets to lead with outcomes and numbers.",
        ],
        nextSteps: ["Ana: rewrite the remaining bullets the same way and share the new draft."],
      },
    ],
    // Shows what a past call looks like when Gemini notes aren't found
    ["mock-past3", null],
  ]);

  const credits: PackageCredits[] = [
    {
      length: "hour",
      bought: 4,
      used: 3,
      left: 1,
      bookUrl: "https://cal.com/francescoronel/mentoring-hour-prepaid",
    },
  ];

  return { sessions, notes, credits };
}

import { describe, expect, it } from "vitest";
import mentoringData from "@/content/mentoring-sessions.json";

const { _meta, sessions } = mentoringData as {
  _meta: {
    totalSessions: number;
    totalMinutes: number;
    totalHours: number;
    uniqueMentees: number;
    byYear: Record<string, number>;
    byType: Record<string, number>;
  };
  sessions: { date: string; name: string; type: string; eventTypeName: string; durationMinutes?: number }[];
};

function countBy(keys: string[]) {
  const counts: Record<string, number> = {};
  for (const key of keys) counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}

describe("content/mentoring-sessions.json", () => {
  // The site shows _meta, so it has to change whenever a session is added or removed
  it("has totals that match its sessions", () => {
    const minutes = sessions.reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);
    expect(_meta.totalSessions).toBe(sessions.length);
    expect(_meta.totalMinutes).toBe(minutes);
    expect(_meta.totalHours).toBe(Math.round(minutes / 6) / 10);
    // Rows with no name ("Formation Client") count as one person per source, so the site shows this as "N+"
    expect(_meta.uniqueMentees).toBe(new Set(sessions.map((s) => s.name.toLowerCase())).size);
    expect(_meta.byYear).toEqual(countBy(sessions.map((s) => s.date.slice(0, 4))));
    expect(_meta.byType).toEqual(countBy(sessions.map((s) => s.type)));
  });

  // Booking titles like "Call — Frances Coronel <> Ada Lovelace" carry a mentee's full name
  it("keeps mentees' full names out of event names", () => {
    expect(sessions.filter((s) => /<>|Frances Coronel/.test(s.eventTypeName))).toEqual([]);
  });
});

import { test, expect } from "@playwright/test";
import mentoringData from "../content/mentoring-sessions.json";

/**
 * Checks the live mentoring sessions feed on the deployed site: /api/mentoring-sessions
 * reaches Cal.com without an error and returns real sessions, the response never
 * carries a mentee's full name or booking notes, and /mentoring/sessions shows
 * the Cal.com sessions newer than the saved history. The feed quietly fell back
 * to the saved list for three months when Cal.com started rejecting the request,
 * so this runs on a schedule from .github/workflows/mentoring-sessions-live.yml
 * with playwright.mentoring.config.ts; the normal e2e run ignores this file.
 */

interface LiveSession {
  date: string;
  name: string;
  type: string;
  eventTypeName: string;
  topic: string | null;
  source: string;
}

const siteUrl = process.env.MENTORING_E2E_URL;
const savedUntil = mentoringData._meta.dateRange.end;

test.skip(!siteUrl, "Set MENTORING_E2E_URL to run the live mentoring sessions check");

test("the live feed returns Cal.com sessions without exposing mentees", async ({ request }) => {
  const res = await request.get("/api/mentoring-sessions");
  expect(res.ok()).toBe(true);
  const body = (await res.json()) as { sessions: LiveSession[]; error?: string };

  // The route answers 200 with an error field when Cal.com fails, so check it directly
  expect(body.error, "Cal.com request failed; see the function logs for Cal.com's message").toBeUndefined();
  expect(body.sessions.length).toBeGreaterThan(0);

  for (const s of body.sessions) {
    expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(s.source).toBe("cal.com");
    // First name plus last initial at most
    expect(s.name).toMatch(/^\S+( \S\.)?$|^Anonymous$/);
    expect(s.eventTypeName).not.toContain("<>");
    expect(s.topic).toBeNull();
  }
});

test("the sessions page shows live sessions newer than the saved history", async ({ page }) => {
  const live = page.waitForResponse((r) => r.url().endsWith("/api/mentoring-sessions"));
  await page.goto("/mentoring/sessions");
  const { sessions } = (await (await live).json()) as { sessions: LiveSession[] };
  const newer = sessions.filter((s) => s.date > savedUntil);
  test.skip(newer.length === 0, "No Cal.com sessions since the saved history ends");

  const table = page.getByRole("region", { name: "Mentoring sessions table" });
  await expect(table.getByRole("row").nth(1)).toContainText(newer[0].name);
});

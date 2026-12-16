import { test, expect } from "@playwright/test";
import mentoringData from "../content/mentoring-sessions.json";

// The local build has no Cal.com key, so the live feed is stubbed here; the
// scheduled check in mentoring-sessions-live.spec.ts covers the real API.
const LIVE = [
  { date: "2099-01-05", name: "Zed Q.", type: "mentoring", eventTypeName: "30-Minute Mentoring Call", topic: null, source: "cal.com", durationMinutes: 30 },
];

test("live Cal.com sessions are merged into the sessions table and the totals", async ({ page }) => {
  await page.route("**/api/mentoring-sessions", (route) => route.fulfill({ json: { sessions: LIVE } }));
  await page.goto("/mentoring/sessions");

  const table = page.getByRole("region", { name: "Mentoring sessions table" });
  await expect(table.getByRole("row").nth(1)).toContainText("Zed Q.");
  await expect(page.getByText(`${mentoringData.sessions.length + 1} sessions`, { exact: true })).toBeVisible();
});

test("the sessions table keeps the saved history when the live feed fails", async ({ page }) => {
  await page.route("**/api/mentoring-sessions", (route) =>
    route.fulfill({ json: { sessions: [], error: "Failed to fetch cal.com data" } }),
  );
  await page.goto("/mentoring/sessions");
  await expect(page.getByText(`${mentoringData.sessions.length} sessions`, { exact: true })).toBeVisible();
});

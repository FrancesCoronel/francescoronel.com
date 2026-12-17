import { defineConfig, devices } from "@playwright/test";

/**
 * Live mentoring sessions check (e2e/mentoring-sessions-live.spec.ts). It runs
 * against a deployed site, so there's no webServer here, and it reads real
 * Cal.com bookings through the site's own API. See
 * .github/workflows/mentoring-sessions-live.yml.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/mentoring-sessions-live.spec.ts",
  forbidOnly: !!process.env.CI,
  // One retry for a slow cold start; Cal.com errors fail both attempts
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  reporter: process.env.CI
    ? [["github"], ["html", { outputFolder: "playwright-report", open: "never" }]]
    : [["list"]],
  use: {
    baseURL: process.env.MENTORING_E2E_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  outputDir: "test-results",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});

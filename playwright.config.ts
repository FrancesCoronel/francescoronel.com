import { defineConfig, devices } from "@playwright/test";

// Run against the live site with their own configs (playwright.newsletter.config.ts,
// playwright.mentoring.config.ts)
const LIVE_ONLY = ["**/newsletter-live.spec.ts", "**/mentoring-sessions-live.spec.ts"];

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { outputFolder: "playwright-report", open: "never" }]]
    : [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  outputDir: "test-results",
  // Visual baselines carry no OS suffix: they're always made in CI's Docker image
  snapshotPathTemplate: "{testDir}/{testFileName}-snapshots/{arg}-{projectName}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide" },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      // Exclude visual tests from default run; run them explicitly
      testIgnore: process.env.VISUAL ? LIVE_ONLY : [...LIVE_ONLY, "**/visual.spec.ts"],
    },
    {
      name: "Mobile Chrome",
      use: { ...devices["Pixel 5"] },
      testIgnore: process.env.VISUAL ? LIVE_ONLY : [...LIVE_ONLY, "**/visual.spec.ts"],
    },
    // Dedicated project for visual screenshots — desktop 1280×800
    {
      name: "visual-desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
      testMatch: "**/visual.spec.ts",
    },
    // Dedicated project for visual screenshots — mobile 390×844
    {
      name: "visual-mobile",
      use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } },
      testMatch: "**/visual.spec.ts",
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run start",
        url: "http://localhost:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});

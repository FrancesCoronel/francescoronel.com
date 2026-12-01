/**
 * Theme: the site follows the device's light/dark setting, and the toggle
 * never pins the site against it (PR #269).
 */

import { test, expect, type Page } from "@playwright/test";

test.skip(({ isMobile }) => isMobile, "the toggle sits in the menu on phones; the logic is the same");

const isDark = (page: Page) => page.locator("html").evaluate((el) => el.classList.contains("dark"));
const savedTheme = (page: Page) => page.evaluate(() => localStorage.getItem("theme"));

for (const scheme of ["light", "dark"] as const) {
  test(`follows a ${scheme} device with nothing saved`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    await expect.poll(() => isDark(page)).toBe(scheme === "dark");
  });
}

test("switching to the other look sticks across reloads", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect.poll(() => isDark(page)).toBe(true);
  expect(await savedTheme(page)).toBe("dark");

  await page.reload();
  await expect.poll(() => isDark(page)).toBe(true);
});

test("switching back to the device's look follows the device again", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  expect(await savedTheme(page)).toBe("system");

  // The device flips to dark later: the site should follow it
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => isDark(page)).toBe(true);
});

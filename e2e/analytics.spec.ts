import { test, expect, type Page } from "@playwright/test";

/**
 * Custom analytics events reach Vercel Analytics in a real browser. Off Vercel
 * (local builds, CI) its script isn't loaded, so events wait in the queue
 * trackEvent sets up, window.vaq, which is what the script reads once it loads.
 * The tests read that queue.
 */

type Queued = [string, { name: string; data?: Record<string, unknown> }];

async function events(page: Page, name: string) {
  const queued = await page.evaluate(() => (window as unknown as { vaq?: Queued[] }).vaq ?? []);
  return queued.filter(([kind, e]) => kind === "event" && e.name === name).map(([, e]) => e.data ?? {});
}

test("404 pages log the missing path", async ({ page }) => {
  await page.goto("/posts/this-post-does-not-exist");
  await expect.poll(() => events(page, "page_not_found")).toEqual([
    { path: "/posts/this-post-does-not-exist" },
  ]);
});

test("searching and picking a result logs one search", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Toggle menu" });
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(async () => {
    if ((await menu.isVisible()) && (await menu.getAttribute("aria-expanded")) !== "true") {
      await menu.click();
    }
    await page.getByRole("button", { name: /^Search/ }).locator("visible=true").click();
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  await dialog.getByRole("searchbox").fill("mentoring");
  const first = dialog.getByRole("link").first();
  await expect(first).toBeVisible({ timeout: 15_000 });
  const href = await first.getAttribute("href");
  await first.click();
  await expect(page).toHaveURL(href!);

  const searches = await events(page, "search");
  expect(searches).toHaveLength(1);
  expect(searches[0]).toMatchObject({ search_term: "mentoring", selected_url: href, selected_position: 1 });
  expect(searches[0].results).toBeGreaterThan(0);
});

test("outbound links are logged", async ({ page }) => {
  await page.goto("/contact");
  // Keep the browser on the page; only the click matters here
  await page.evaluate(() =>
    document.addEventListener("click", (e) => {
      if ((e.target as Element).closest("a[href^='http']")) e.preventDefault();
    }),
  );
  const outbound = page.locator("main a[href^='https://']:visible").first();
  await outbound.click();
  const domain = new URL((await outbound.getAttribute("href"))!).hostname;
  await expect.poll(() => events(page, "outbound_click")).toContainEqual(
    expect.objectContaining({ domain, page: "/contact" }),
  );
});

test("reading a post to the end logs it once", async ({ page }) => {
  // Every essay is an article. The newest item on /posts can be a project page, which doesn't count as a read
  await page.goto("/essays");
  await page.locator("a[href^='/posts/']").first().click();
  await page.waitForURL(/\/posts\/.+/);
  const path = new URL(page.url()).pathname;
  // Lazy images can grow the page after the first jump, so keep going to the bottom
  await expect
    .poll(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      return events(page, "post_read");
    })
    .toEqual([{ page: path }]);
});

test("project pages under /posts don't count as reads", async ({ page }) => {
  await page.goto("/posts/latina-dev");
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(250);
  }
  expect(await events(page, "post_read")).toEqual([]);
});

test("sending an event invite logs it with where the visitor came from", async ({ page }) => {
  // Answer for the API so the test never sends email
  await page.route("**/api/invite", (route) => route.fulfill({ status: 200, json: { success: true } }));
  await page.goto("/speaking?ref=footer#invite-form");
  const form = page.locator("#invite-form");
  await form.getByLabel(/^Your name/).fill("Ada Lovelace");
  await form.getByLabel(/^Email/).fill("ada@example.com");
  await form.getByLabel(/^Organization/).fill("Cal Hacks");
  await form.getByLabel(/^Event name/).fill("Cal Hacks 12");
  await form.getByLabel(/^Event date/).fill("March 14, 2027");
  await form.getByLabel("Travel only").check();
  await form.getByRole("button", { name: "Send my invite" }).click();
  await expect(form.getByRole("heading", { name: /Invite sent/ })).toBeVisible();
  await expect.poll(() => events(page, "invite_submit")).toEqual([
    { status: "success", ask_type: "talk", format: "in-person", audience: "unknown", travel: "travel", ref: "footer" },
  ]);
  // Choices inside the form travel with the submit, not as separate changes
  expect(await events(page, "ui_change")).toEqual([]);
  // Every form also logs a plain submit, and its submit button isn't counted twice
  expect(await events(page, "form_submit")).toEqual([{ form: "Send my invite", page: "/speaking" }]);
  expect(await events(page, "ui_click")).not.toContainEqual(expect.objectContaining({ label: "Send my invite" }));
});

test("every button click is logged by default, under its name", async ({ page }) => {
  await page.goto("/posts");
  const button = page.locator("main button:visible").first();
  const label = ((await button.getAttribute("aria-label")) ?? (await button.innerText())).replace(/\s+/g, " ").trim();
  expect(label).not.toBe("");
  await button.click();
  await expect.poll(() => events(page, "ui_click")).toContainEqual({ label, element: "button", page: "/posts" });
});

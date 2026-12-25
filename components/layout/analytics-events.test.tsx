// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));

vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  trackEvent,
}));

import { AnalyticsEvents } from "./analytics-events";

function click(html: string) {
  document.body.innerHTML = html;
  const target = document.querySelector("[data-target]") ?? document.body.firstElementChild!;
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

describe("AnalyticsEvents", () => {
  beforeEach(() => {
    render(<AnalyticsEvents />);
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
    trackEvent.mockReset();
  });

  it("renders nothing", () => {
    cleanup();
    const { container } = render(<AnalyticsEvents />);
    expect(container.innerHTML).toBe("");
  });

  it("tracks outbound link clicks with their text and page", () => {
    // jsdom has no layout; stop it trying to navigate
    document.addEventListener("click", (e) => e.preventDefault(), { once: true });
    click('<a href="https://github.com/FrancesCoronel"><span data-target> GitHub </span></a>');
    expect(trackEvent).toHaveBeenCalledWith("outbound_click", {
      domain: "github.com",
      url: "https://github.com/FrancesCoronel",
      link_text: "GitHub",
      page: "/",
    });
  });

  it("tracks downloads marked with the download attribute, without empty link text", () => {
    document.addEventListener("click", (e) => e.preventDefault(), { once: true });
    click('<a href="/images/photo.png" download><img alt="" /></a>');
    expect(trackEvent).toHaveBeenCalledWith("file_download", {
      file_name: "photo.png",
      url: "http://localhost:3000/images/photo.png",
      link_text: undefined,
      page: "/",
    });
  });

  it("ignores internal links and clicks on plain content", () => {
    document.addEventListener("click", (e) => e.preventDefault(), { once: true });
    click('<a href="/about">About</a>');
    click("<p>Just text</p>");
    document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it.each([
    ['<button><span data-target>  Show   all </span></button>', "Show all", "button"],
    ['<button aria-label="Toggle menu"><svg data-target></svg></button>', "Toggle menu", "button"],
    ['<button data-track="Open sky clock" aria-label="Time">3:04 PM</button>', "Open sky clock", "button"],
    ['<span role="button" aria-label="Zoom: Luna">img</span>', "Zoom: Luna", "button"],
    ['<img data-track="Zoom in photo" alt="" />', "Zoom in photo", "img"],
    ["<details><summary data-target>More</summary></details>", "More", "summary"],
    ['<a href="#why">Why it matters</a>', "Why it matters", "link"],
  ])("logs every button-like click: %s", (html, label, element) => {
    click(html);
    expect(trackEvent).toHaveBeenCalledWith("ui_click", { label, element, page: "/" });
  });

  it("names things by aria-labelledby, title, name or id when they have no text", () => {
    document.body.innerHTML = `
      <h2 id="sessions-heading">Mentoring sessions</h2>
      <button aria-labelledby="sessions-heading"></button>
      <button title="Close"></button>
      <button name="next"></button>
      <button id="prev"></button>
      <button aria-labelledby="missing"></button>`;
    for (const b of document.querySelectorAll("button")) b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(trackEvent.mock.calls.map(([, props]) => props.label)).toEqual([
      "Mentoring sessions",
      "Close",
      "next",
      "prev",
      undefined,
    ]);
  });

  it("ignores change events from things that aren't fields", () => {
    document.body.innerHTML = "<div contenteditable>Hi</div>";
    document.querySelector("div")!.dispatchEvent(new Event("change", { bubbles: true }));
    document.dispatchEvent(new Event("submit", { bubbles: true }));
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("still logs a form with no name at all", () => {
    document.body.innerHTML = "<form></form>";
    document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true }));
    expect(trackEvent).toHaveBeenCalledWith("form_submit", { form: undefined, page: "/" });
  });

  it("skips disabled buttons, and leaves submit buttons to the form's submit", () => {
    click("<button disabled>Send</button>");
    click('<form><button data-target type="submit">Send</button></form>');
    expect(trackEvent).not.toHaveBeenCalledWith("ui_click", expect.anything());
  });

  it("logs a submit button the browser's validation stops, since no submit follows", () => {
    click('<form><input type="email" required /><button data-target type="submit">Subscribe</button></form>');
    click('<form novalidate><input required /><button data-target type="submit">Send</button></form>');
    click('<form><input required /><button data-target type="submit" formnovalidate>Save</button></form>');
    const clicks = trackEvent.mock.calls.filter(([name]) => name === "ui_click");
    expect(clicks).toEqual([["ui_click", { label: "Subscribe", element: "button", page: "/" }]]);
  });

  it("logs form submits by label, without field values", () => {
    document.body.innerHTML =
      '<form aria-label="Newsletter signup"><input name="email" value="a@b.co" /></form><form><button>Send my invite</button></form><form action="/api/newsletter/confirm"></form>';
    for (const form of document.querySelectorAll("form")) {
      form.addEventListener("submit", (e) => e.preventDefault());
      form.dispatchEvent(
        new SubmitEvent("submit", { bubbles: true, cancelable: true, submitter: form.querySelector("button") }),
      );
    }
    expect(trackEvent).toHaveBeenCalledWith("form_submit", { form: "Send my invite", page: "/" });
    expect(trackEvent).toHaveBeenCalledWith("form_submit", { form: "Newsletter signup", page: "/" });
    expect(trackEvent).toHaveBeenCalledWith("form_submit", { form: "/api/newsletter/confirm", page: "/" });
    expect(JSON.stringify(trackEvent.mock.calls)).not.toContain("a@b.co");
  });

  it("logs filter changes with the picked option, never typed text or fields inside a form", () => {
    document.body.innerHTML = `
      <label for="topic">Topic</label>
      <select id="topic"><option>All</option><option selected>Career</option></select>
      <input type="search" placeholder="Filter posts" value="secret words" />
      <input type="checkbox" aria-label="Only GitHub" checked />
      <form>
        <input name="email" value="a@b.co" />
        <input type="radio" name="format" aria-label="Talk" checked />
        <select aria-label="Audience"><option selected>Students</option></select>
      </form>`;
    for (const el of document.querySelectorAll("select, input")) {
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    expect(trackEvent.mock.calls).toEqual([
      ["ui_change", { label: "Topic", value: "Career", page: "/" }],
      ["ui_change", { label: "Filter posts", value: undefined, page: "/" }],
      ["ui_change", { label: "Only GitHub", value: true, page: "/" }],
    ]);
  });

  it("stops listening after unmount", () => {
    cleanup();
    click('<a href="mailto:hello@francescoronel.com">Email</a>');
    click("<button>Menu</button>");
    document.body.innerHTML = "<form></form>";
    document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true }));
    expect(trackEvent).not.toHaveBeenCalled();
  });
});

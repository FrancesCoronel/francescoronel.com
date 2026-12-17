// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "./contact-form";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ trackEvent }));

const GENERIC_ERROR = /Something went wrong and your message didn't send/;

function stubFetch(impl: () => Promise<unknown>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const json = (status: number, body: unknown) => ({ ok: status < 300, status, json: () => Promise.resolve(body) });

async function fillForm(user: ReturnType<typeof userEvent.setup>, topic = "Just saying hi") {
  await user.type(screen.getByLabelText(/^Name/), "Test Sender");
  await user.type(screen.getByLabelText(/^Email address/), "sender@example.com");
  await user.click(screen.getByRole("radio", { name: topic }));
  await user.type(screen.getByLabelText(/^Message/), "Hello there");
}

const send = () => screen.getByRole("button", { name: "Send Message" });

/** The error summary: focused rather than a live region, so it's read once */
const findSummary = () =>
  waitFor(() => {
    const title = document.getElementById("contact-error-title");
    if (!title?.parentElement) throw new Error("no error summary");
    return title.parentElement;
  });

beforeEach(() => {
  // Past the server's 3 second minimum without waiting in tests
  let now = 1_000_000;
  vi.spyOn(Date, "now").mockImplementation(() => (now += 5_000));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  trackEvent.mockReset();
});

describe("ContactForm", () => {
  it("shows the topics in order as a labelled radio group", () => {
    render(<ContactForm />);
    const group = screen.getByRole("group", { name: /What's this about\?/ });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole("radio").map((r) => r.closest("label")?.textContent)).toEqual([
      "Speaking, panel or podcast",
      "Coaching or a booked session",
      "Press",
      "A job or role",
      "Something on my site",
      "Just saying hi",
      "Cofounder, project or referral",
      "Guest post, link or sponsorship",
    ]);
    expect(document.querySelector('input[name="website"]')).toBeInTheDocument();
  });

  it("announces the speaking and coaching notes and keeps Send on", async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    const note = document.getElementById("topic-note")!;
    expect(note).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("group")).toHaveAttribute("aria-describedby", "topic-note");

    await user.click(screen.getByRole("radio", { name: "Speaking, panel or podcast" }));
    expect(note).toHaveTextContent("My invite form gets you a faster answer.");
    expect(screen.getByRole("link", { name: "invite form" })).toHaveAttribute("href", "/speaking?ref=contact#invite");
    expect(send()).toBeEnabled();

    await user.click(screen.getByRole("radio", { name: "Coaching or a booked session" }));
    expect(note).toHaveTextContent("New here? Book a call on my Work With Me page. Already booked? Send me a note.");
    expect(screen.getByRole("link", { name: "Work With Me page" })).toHaveAttribute("href", "/mentoring");
    expect(send()).toBeEnabled();

    await user.click(screen.getByRole("radio", { name: "Press" }));
    expect(note).toBeEmptyDOMElement();
  });

  it.each([
    ["Cofounder, project or referral", "I'm not taking on cofounder roles, side projects or referral requests right now."],
    ["Guest post, link or sponsorship", "Thanks for asking, but I don't publish guest posts, sponsored posts or paid links."],
  ])("turns Send off for %s", async (topic, text) => {
    const fetchMock = stubFetch(() => Promise.resolve(json(200, {})));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillForm(user, topic);
    expect(document.getElementById("topic-note")).toHaveTextContent(text);
    expect(send()).toBeDisabled();
    // Enter in a field can't send it either
    await user.type(screen.getByLabelText(/^Name/), "{enter}");
    expect(fetchMock).not.toHaveBeenCalled();
    // Nor a script submitting the form directly
    fireEvent.submit(send().closest("form")!);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(trackEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole("radio", { name: "Press" }));
    expect(send()).toBeEnabled();
  });

  it("checks fields before sending and names the bad ones", async () => {
    const fetchMock = stubFetch(() => Promise.resolve(json(200, {})));
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.type(screen.getByLabelText(/^Email address/), "sender@example");
    await user.click(send());

    const alert = await findSummary();
    expect(alert).toHaveTextContent("Please fix the fields below.");
    expect(alert).toHaveTextContent("Email address: That email doesn't look right. Please check it.");
    expect(alert).toHaveTextContent("What's this about?: Please pick what this is about.");
    expect(alert).toHaveFocus();
    expect(screen.getByLabelText(/^Email address/)).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(trackEvent).toHaveBeenLastCalledWith("contact_form_submit", {
      status: "invalid",
      topic: "none",
      reason: "email,message,name,topic",
    });

    // Fixing a field clears its error
    await user.type(screen.getByLabelText(/^Email address/), ".com");
    expect(screen.getByLabelText(/^Email address/)).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute("aria-invalid", "true");
  });

  it("waits out the spam timer when someone sends faster than it", async () => {
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const fetchMock = stubFetch(async () => json(200, { success: true }));
    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Test Sender" } });
    fireEvent.change(screen.getByLabelText(/^Email address/), { target: { value: "sender@example.com" } });
    fireEvent.click(screen.getByRole("radio", { name: "Just saying hi" }));
    fireEvent.change(screen.getByLabelText(/^Message/), { target: { value: "Hello there" } });
    now += 1_000;
    fireEvent.click(send());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    now += 2_250;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).fillMs).toBe(3_250);
    vi.useRealTimers();
  });

  it("posts to /api/contact with the honeypot and fill time, then shows the success message", async () => {
    let resolve!: (v: unknown) => void;
    const fetchMock = stubFetch(() => new Promise((r) => (resolve = r)));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillForm(user);
    await user.click(send());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      name: "Test Sender",
      email: "sender@example.com",
      topic: "hi",
      message: "Hello there",
      website: "",
    });
    expect(body.fillMs).toBeGreaterThanOrEqual(3_000);
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();

    await act(async () => resolve(json(200, { success: true })));
    expect(screen.getByText("Message sent! 🎉")).toHaveFocus();
    expect(screen.getByText("Thanks for writing. I read every message and reply when I can help.")).toBeInTheDocument();
    expect(trackEvent).toHaveBeenLastCalledWith("contact_form_submit", { status: "success", topic: "hi" });

    await user.click(screen.getByRole("button", { name: "Send another message" }));
    expect(screen.getByLabelText(/^Name/)).toHaveValue("");
    expect(screen.getByLabelText(/^Message/)).toHaveValue("");
  });

  it("sends what a bot typed into the honeypot so the server can drop it", async () => {
    const fetchMock = stubFetch(() => Promise.resolve(json(200, { success: true })));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillForm(user);
    await user.type(document.querySelector<HTMLInputElement>('input[name="website"]')!, "spam.example");
    await user.click(send());
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.website).toBe("spam.example");
  });

  it.each([
    ["server field errors", json(400, { fields: { email: "That email doesn't look right. Please check it." } }), /That email doesn't look right/, { status: "invalid", topic: "hi", reason: "email" }],
    ["rate limiting", json(429, { reason: "rate_limited" }), /sent a few messages in a row/, { status: "rate_limited", topic: "hi", reason: "rate_limited" }],
    ["a failed send", json(502, { reason: "send_failed" }), GENERIC_ERROR, { status: "error", topic: "hi", reason: "send_failed" }],
    ["a response without JSON", { ok: false, status: 504, json: () => Promise.reject(new Error("html")) }, GENERIC_ERROR, { status: "error", topic: "hi", reason: "http_504" }],
  ])("shows %s and keeps the input", async (_label, response, expected, event) => {
    stubFetch(() => Promise.resolve(response));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillForm(user);
    await user.click(send());

    expect((await findSummary()).textContent).toMatch(expected);
    expect(trackEvent).toHaveBeenLastCalledWith("contact_form_submit", event);
    expect(screen.getByLabelText(/^Name/)).toHaveValue("Test Sender");
    expect(send()).toBeEnabled();
  });

  it("shows the server's message when it refuses a blocked topic", async () => {
    stubFetch(() => Promise.resolve(json(422, { reason: "blocked_topic", error: "I don't take these requests, so this message wasn't sent." })));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillForm(user);
    await user.click(send());
    expect(await findSummary()).toHaveTextContent("I don't take these requests");
  });

  it("shows a generic error when the request fails", async () => {
    stubFetch(() => Promise.reject(new Error("offline")));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillForm(user);
    await user.click(send());
    expect((await findSummary()).textContent).toMatch(GENERIC_ERROR);
    expect(trackEvent).toHaveBeenLastCalledWith("contact_form_submit", { status: "error", topic: "hi", reason: "network" });
  });
});

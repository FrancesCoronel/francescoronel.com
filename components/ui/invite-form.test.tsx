// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InviteForm } from "./invite-form";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ trackEvent }));

function stubFetch(impl: () => Promise<unknown>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const jsonResponse = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
});

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Your name/), "Ada Lovelace");
  await user.type(screen.getByLabelText(/^Email/), "ada@example.com");
  await user.type(screen.getByLabelText(/^Organization/), "Cal Hacks");
  await user.type(screen.getByLabelText(/^Event name/), "Cal Hacks 12");
  await user.type(screen.getByLabelText(/^Event date/), "March 14, 2027");
}

beforeEach(() => {
  window.history.replaceState(null, "", "/speaking?ref=home");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  trackEvent.mockClear();
});

describe("InviteForm", () => {
  it("defaults to an in-person talk and hides the honeypot", () => {
    render(<InviteForm />);
    expect(screen.getByRole("radio", { name: "Talk or keynote" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "In person" })).toBeChecked();
    expect(document.querySelector('input[name="website"]')?.closest("div")).toHaveClass("hidden");
  });

  it("lists missing required fields without calling the API", async () => {
    const fetchMock = stubFetch(() => Promise.resolve(jsonResponse(200, {})));
    const user = userEvent.setup();
    render(<InviteForm />);
    await user.click(screen.getByRole("button", { name: "Send my invite" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Please fix the fields below.");
    expect(screen.getByLabelText(/^Your name/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please add your name.")).toHaveAttribute("id", "invite-name-error");
    expect(trackEvent).toHaveBeenCalledWith("invite_submit", expect.objectContaining({ status: "invalid", ref: "home" }));
  });

  it("posts the invite with spam fields and shows the success state", async () => {
    let resolve!: (v: unknown) => void;
    const fetchMock = stubFetch(() => new Promise((r) => (resolve = r)));
    const user = userEvent.setup();
    render(<InviteForm />);
    await fillRequired(user);
    await user.click(screen.getByRole("radio", { name: "Workshop" }));
    await user.click(screen.getByRole("button", { name: "Send my invite" }));

    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/invite");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ name: "Ada Lovelace", askType: "workshop", format: "in-person", website: "", ref: "home" });
    expect(typeof body.fillMs).toBe("number");

    await act(async () => resolve(jsonResponse(200, { success: true })));
    expect(screen.getByRole("heading", { name: "Invite sent 🎉" })).toHaveFocus();
    expect(trackEvent).toHaveBeenLastCalledWith("invite_submit", {
      status: "success",
      ask_type: "workshop",
      format: "in-person",
      audience: "unknown",
      travel: "unknown",
      ref: "home",
    });

    await user.click(screen.getByRole("button", { name: "Send another invite" }));
    expect(screen.getByLabelText(/^Your name/)).toHaveValue("");
  });

  it("shows field errors the server returns", async () => {
    stubFetch(() => Promise.resolve(jsonResponse(400, { error: "Please fix the fields below.", fields: { email: "Bad email." } })));
    const user = userEvent.setup();
    render(<InviteForm />);
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Send my invite" }));
    expect(await screen.findByText("Bad email.")).toBeInTheDocument();
    expect(trackEvent).toHaveBeenLastCalledWith("invite_submit", expect.objectContaining({ status: "invalid" }));
  });

  it("clears a field's error once it's edited", async () => {
    const user = userEvent.setup();
    render(<InviteForm />);
    await user.click(screen.getByRole("button", { name: "Send my invite" }));
    expect(screen.getByText("Please add your name.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveFocus());
    await user.type(screen.getByLabelText(/^Your name/), "A");
    expect(screen.queryByText("Please add your name.")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Your name/)).not.toHaveAttribute("aria-invalid");
  });

  it("sends the honeypot and a direct ref when there's no ref, and copes with a non-JSON reply", async () => {
    window.history.replaceState(null, "", "/speaking");
    const fetchMock = stubFetch(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.reject(new Error("html")) }));
    const user = userEvent.setup();
    render(<InviteForm />);
    await fillRequired(user);
    const trap = document.querySelector<HTMLInputElement>('input[name="website"]')!;
    await act(async () => {
      trap.focus();
    });
    await user.type(trap, "bot");
    await user.click(screen.getByRole("button", { name: "Send my invite" }));
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body).toMatchObject({ website: "bot", ref: "direct" });
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(trackEvent).toHaveBeenLastCalledWith("invite_submit", expect.objectContaining({ status: "error", ref: "direct" }));
  });

  it.each([
    [429, "rate_limited", /wait a few minutes/],
    [502, "error", /didn't send/],
  ])("handles a %i response", async (code, status, text) => {
    stubFetch(() => Promise.resolve(jsonResponse(code, { error: "x" })));
    const user = userEvent.setup();
    render(<InviteForm />);
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Send my invite" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(text);
    expect(trackEvent).toHaveBeenLastCalledWith("invite_submit", expect.objectContaining({ status }));
    expect(screen.getByRole("button", { name: "Send my invite" })).toBeEnabled();
  });

  it("shows an error when the network fails, and moves focus to it", async () => {
    stubFetch(() => Promise.reject(new Error("offline")));
    const user = userEvent.setup();
    render(<InviteForm />);
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Send my invite" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/hello@francescoronel.com/);
    await waitFor(() => expect(alert).toHaveFocus());
    expect(trackEvent).toHaveBeenLastCalledWith("invite_submit", expect.objectContaining({ status: "error" }));
  });
});

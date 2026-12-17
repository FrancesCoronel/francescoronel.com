// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NewsletterForm } from "./newsletter-form";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ trackEvent }));

const GENERIC_ERROR = "Something went wrong. Please try again.";

function stubFetch(impl: () => Promise<unknown>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function respond(ok: boolean, body: unknown, status = ok ? 200 : 400) {
  return () => Promise.resolve({ ok, status, json: () => Promise.resolve(body) });
}

const variants = [
  { variant: "section", inputId: "newsletter-email-section", loadingLabel: "Subscribing…" },
  { variant: "footer", inputId: "newsletter-email-footer", loadingLabel: "Subscribing…" },
  { variant: "dark", inputId: "newsletter-email-dark", loadingLabel: "Subscribing…" },
] as const;

async function subscribe(email = "ada@example.com") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email address"), email);
  await user.click(screen.getByRole("button", { name: "Subscribe" }));
  return user;
}

// Each call to Date.now() moves on 5 seconds, so the fill time is always human
beforeEach(() => {
  let now = 1_000_000;
  vi.spyOn(Date, "now").mockImplementation(() => (now += 5_000));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  trackEvent.mockClear();
});

describe("NewsletterForm", () => {
  it("defaults to the section variant", () => {
    render(<NewsletterForm />);
    expect(screen.getByLabelText("Email address")).toHaveAttribute("id", "newsletter-email-section");
  });

  describe.each(variants)("$variant variant", ({ variant, inputId, loadingLabel }) => {
    it("subscribes, showing a loading state, then a confirmation", async () => {
      let resolve!: (v: unknown) => void;
      const fetchMock = stubFetch(() => new Promise((r) => (resolve = r)));
      render(<NewsletterForm variant={variant} />);
      const input = screen.getByLabelText("Email address");
      expect(input).toHaveAttribute("id", inputId);
      expect(input).toBeRequired();

      await subscribe();
      expect(fetchMock).toHaveBeenCalledWith("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: expect.any(String),
      });
      // The honeypot stays empty and the fill time goes along for the server's bot check
      const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
      expect(sent).toEqual({ email: "ada@example.com", website: "", fillMs: expect.any(Number) });
      expect(sent.fillMs).toBeGreaterThanOrEqual(2_000);
      expect(screen.getByRole("button", { name: loadingLabel })).toBeDisabled();
      expect(input).toBeDisabled();

      await act(async () => resolve({ ok: true, json: () => Promise.resolve({}) }));
      // The form is gone, so focus moves to the message and it gets read out
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("Almost there! Check your inbox to confirm. 🎉");
      expect(status).toHaveFocus();
      expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
      expect(trackEvent).toHaveBeenLastCalledWith("newsletter_signup", { status: "success", form: variant });
    });

    it("says to check spam when a link went to that address moments ago", async () => {
      stubFetch(respond(true, { success: true, pending: true, alreadySent: true }));
      render(<NewsletterForm variant={variant} />);
      await subscribe();
      expect(await screen.findByRole("status")).toHaveTextContent(
        "I just sent a link to that address. Check your spam folder, or try again in a few minutes.",
      );
      expect(trackEvent).toHaveBeenLastCalledWith("newsletter_signup", { status: "already_sent", form: variant });
    });

    it("shows the API error and keeps the email for a retry", async () => {
      stubFetch(respond(false, { error: "Please enter a valid email address.", reason: "invalid" }));
      render(<NewsletterForm variant={variant} />);
      await subscribe();
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Please enter a valid email address.");
      expect(trackEvent).toHaveBeenLastCalledWith("newsletter_signup", { status: "error", form: variant, reason: "invalid" });
      const input = screen.getByLabelText("Email address");
      expect(input).toHaveValue("ada@example.com");
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", alert.id);
      expect(screen.getByRole("button", { name: "Subscribe" })).toBeEnabled();
    });

    it("falls back to a generic error without an API message or JSON", async () => {
      stubFetch(() => Promise.resolve({ ok: false, status: 504, json: () => Promise.reject(new Error("not json")) }));
      render(<NewsletterForm variant={variant} />);
      await subscribe();
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(GENERIC_ERROR);
      expect(trackEvent).toHaveBeenLastCalledWith("newsletter_signup", { status: "error", form: variant, reason: "http_504" });
      // The address wasn't the problem, so the field isn't marked invalid, but still points at the message
      const input = screen.getByLabelText("Email address");
      expect(input).not.toHaveAttribute("aria-invalid");
      expect(input).toHaveAttribute("aria-describedby", alert.id);
    });

    it("shows a generic error when the request fails", async () => {
      stubFetch(() => Promise.reject(new Error("offline")));
      render(<NewsletterForm variant={variant} />);
      await subscribe();
      expect(await screen.findByText(GENERIC_ERROR)).toBeInTheDocument();
      expect(trackEvent).toHaveBeenLastCalledWith("newsletter_signup", { status: "error", form: variant, reason: "network" });
    });

    it("sends what a bot typed into the hidden field so the server can drop it", async () => {
      const fetchMock = stubFetch(respond(true, {}));
      const { container } = render(<NewsletterForm variant={variant} />);
      const trap = container.querySelector<HTMLInputElement>(`#newsletter-website-${variant}`)!;
      expect(trap.closest("[aria-hidden]")).toHaveClass("hidden");
      expect(trap).toHaveAttribute("tabindex", "-1");
      const user = userEvent.setup();
      await user.type(trap, "spam.example");
      await subscribe();
      const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
      expect(sent.website).toBe("spam.example");
    });
  });
});

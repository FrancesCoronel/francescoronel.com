"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { trackEvent } from "@/lib/analytics";

interface NewsletterFormProps {
  variant?: "footer" | "section" | "dark";
}

// Declarative WebMCP: lets browser agents find this signup form (the person still submits it).
// Only the footer form registers it, since a page can show both the footer and a section form
// and tool names must be unique per page.
const WEBMCP_TOOL = {
  toolname: "subscribe_newsletter",
  tooldescription: "Subscribe an email address to Frances Coronel's newsletter.",
};

export function NewsletterForm({ variant = "section" }: NewsletterFormProps) {
  const toolProps = variant === "footer" ? WEBMCP_TOOL : {};
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  // Only an error about the address marks the field invalid; a network or
  // server error says nothing about what was typed
  const [badEmail, setBadEmail] = useState(false);
  const startedAt = useRef(0);
  const successRef = useRef<HTMLDivElement>(null);
  const errorId = useId();

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // The form is replaced by the message, so move focus there and it gets read
  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    setBadEmail(false);

    // Never the address: only whether it worked and why not
    const fail = (reason: string, text?: string) => {
      setStatus("error");
      setBadEmail(reason === "invalid");
      trackEvent("newsletter_signup", { status: "error", form: variant, reason });
      setMessage(text || "Something went wrong. Please try again.");
    };

    let res: Response;
    try {
      res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website: honeypot, fillMs: Date.now() - startedAt.current }),
      });
    } catch {
      fail("network");
      return;
    }
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // Double opt-in: the API emails a confirmation link, and the
      // subscription only starts once it's opened
      setStatus("success");
      trackEvent("newsletter_signup", { status: data?.alreadySent ? "already_sent" : "success", form: variant });
      setMessage(
        data?.alreadySent
          ? "I just sent a link to that address. Check your spam folder, or try again in a few minutes."
          : "Almost there! Check your inbox to confirm. 🎉",
      );
      setEmail("");
    } else {
      fail(typeof data?.reason === "string" ? data.reason : `http_${res.status}`, typeof data?.error === "string" ? data.error : "");
    }
  }

  // Hidden from people and screen readers; bots that fill every field fill this too
  const honeypotField = (
    <div className="hidden" aria-hidden="true">
      <label htmlFor={`newsletter-website-${variant}`}>Website</label>
      <input
        id={`newsletter-website-${variant}`}
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
      />
    </div>
  );

  const inputProps = {
    type: "email",
    inputMode: "email" as const,
    autoComplete: "email",
    value: email,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value),
    placeholder: "your@email.com",
    required: true,
    disabled: status === "loading",
    "aria-invalid": badEmail || undefined,
    "aria-describedby": status === "error" ? errorId : undefined,
  };

  const successProps = { ref: successRef, role: "status", tabIndex: -1 };
  const errorProps = { id: errorId, role: "alert" };

  if (variant === "dark") {
    return (
      <div>
        {status === "success" ? (
          <div {...successProps} className="flex items-center gap-3 focus:outline-none">
            <Image src="/images/assets/memoji-wave.png" alt="" width={48} height={48} className="h-12 w-12 object-contain" aria-hidden="true" />
            <p className="text-sm text-horchata-400">{message}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row" {...toolProps}>
            {honeypotField}
            <label htmlFor="newsletter-email-dark" className="sr-only">Email address</label>
            <input
              id="newsletter-email-dark"
              {...inputProps}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-horchata-400 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full flex-shrink-0 rounded-xl bg-accent-light px-6 py-3 text-sm font-semibold text-navy-950 transition-colors hover:bg-accent-pale dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover disabled:opacity-60 sm:w-auto"
            >
              {status === "loading" ? "Subscribing…" : "Subscribe"}
            </button>
          </form>
        )}
        {status === "error" && (
          <p {...errorProps} className="mt-2 text-sm text-accent-light">{message}</p>
        )}
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div>
        {status === "success" ? (
          <div {...successProps} className="flex items-center gap-2 focus:outline-none">
            <Image src="/images/assets/memoji-wave.png" alt="" width={36} height={36} className="h-9 w-9 object-contain" aria-hidden="true" />
            <p className="text-sm text-horchata-700 dark:text-horchata-400">{message}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row" {...toolProps}>
            {honeypotField}
            <label htmlFor="newsletter-email-footer" className="sr-only">Email address</label>
            <input
              id="newsletter-email-footer"
              {...inputProps}
              className="min-w-0 flex-1 rounded-lg border border-horchata-200 bg-white px-3 py-2.5 text-sm text-navy-900 placeholder-navy-400 focus:outline-none focus:ring-2 focus:ring-horchata-400 disabled:opacity-60 dark:border-navy-600 dark:bg-navy-800 dark:text-white dark:placeholder-white/40 dark:focus:ring-horchata-500"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full rounded-lg bg-horchata-700 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-horchata-800 disabled:opacity-60 dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover sm:w-auto"
            >
              {status === "loading" ? "Subscribing…" : "Subscribe"}
            </button>
          </form>
        )}
        {status === "error" && (
          <p {...errorProps} className="mt-1 text-xs text-danger">{message}</p>
        )}
      </div>
    );
  }

  return (
    <div>
      {status === "success" ? (
        <div {...successProps} className="flex items-center gap-3 focus:outline-none">
          <Image src="/images/assets/memoji-wave.png" alt="" width={48} height={48} className="h-12 w-12 object-contain" aria-hidden="true" />
          <p className="text-base text-navy-700 dark:text-horchata-300">{message}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row" {...toolProps}>
          {honeypotField}
          <label htmlFor="newsletter-email-section" className="sr-only">Email address</label>
          <input
            id="newsletter-email-section"
            {...inputProps}
            className="min-w-0 flex-1 rounded-xl border border-horchata-200 bg-white px-4 py-3 text-sm text-navy-900 placeholder-navy-400 focus:outline-none focus:ring-2 focus:ring-horchata-400 disabled:opacity-60 dark:border-navy-600 dark:bg-navy-800 dark:text-white dark:placeholder-white/40 dark:focus:ring-horchata-500"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-xl bg-horchata-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-horchata-800 disabled:opacity-60 dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover sm:w-auto"
          >
            {status === "loading" ? "Subscribing…" : "Subscribe"}
          </button>
        </form>
      )}
      {status === "error" && (
        <p {...errorProps} className="mt-2 text-sm text-danger">{message}</p>
      )}
    </div>
  );
}

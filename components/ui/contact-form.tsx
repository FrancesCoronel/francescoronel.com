"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import {
  LABELS,
  MAX_LENGTHS,
  MIN_FILL_MS,
  TOPICS,
  findTopic,
  validateContact,
  type ContactErrors,
  type ContactField,
} from "@/lib/contact";
import { Button } from "@/components/ui/button";

const inputClass =
  "mt-1 block w-full rounded-lg border border-horchata-300 bg-white px-4 py-3 text-navy-900 placeholder-navy-400 focus:border-horchata-500 focus:outline-none focus:ring-1 focus:ring-horchata-500 aria-[invalid=true]:border-danger dark:border-navy-600 dark:bg-navy-800 dark:text-horchata-100 dark:placeholder-navy-400 dark:focus:border-horchata-400 dark:focus:ring-horchata-400 disabled:opacity-60";
const labelClass = "block text-sm font-medium text-navy-700 dark:text-white/70";
const errorClass = "mt-1 text-sm text-danger";

const GENERIC_ERROR =
  "Something went wrong and your message didn't send. Please try again, or email hello@francescoronel.com.";

type Values = Record<ContactField, string>;
const EMPTY: Values = { name: "", email: "", topic: "", message: "" };
const FIELD_ORDER: ContactField[] = ["name", "email", "topic", "message"];

function Required() {
  return (
    <>
      {" "}
      <span className="text-danger" aria-hidden="true">*</span>
    </>
  );
}

export function ContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const startedAt = useRef(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  // Bumped on every failed send, so focus moves to the error summary once it renders
  const [errorFocus, setErrorFocus] = useState(0);
  useEffect(() => {
    if (errorFocus) summaryRef.current?.focus();
  }, [errorFocus]);

  const topic = findTopic(values.topic);
  const blocked = Boolean(topic?.blocked);

  const set = (field: ContactField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const fieldProps = (field: Exclude<ContactField, "topic">) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: set(field),
    maxLength: MAX_LENGTHS[field],
    disabled: status === "loading",
    required: true,
    "aria-required": true,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  const fieldError = (field: ContactField) =>
    errors[field] ? (
      <p id={`${field}-error`} className={errorClass}>
        {errors[field]}
      </p>
    ) : null;

  function fail(message: string, fieldErrors: ContactErrors = {}) {
    setErrors(fieldErrors);
    setStatus("error");
    setErrorMessage(message);
    setErrorFocus((n) => n + 1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Never the visitor's text: only the topic and why a send failed
    const track = (result: string, reason?: string) =>
      trackEvent("contact_form_submit", {
        status: result,
        topic: values.topic || "none",
        ...(reason ? { reason } : {}),
      });

    if (blocked) return;

    const check = validateContact(values);
    if (!check.ok) {
      track("invalid", Object.keys(check.errors).sort().join(","));
      fail("Please fix the fields below.", check.errors);
      return;
    }

    setStatus("loading");
    setErrors({});
    setErrorMessage("");
    try {
      // A fast typist or autofill can beat the server's spam timer: wait out the rest
      // rather than send early, since an early message is dropped as a bot's
      const wait = MIN_FILL_MS + 250 - (Date.now() - startedAt.current);
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...check.contact, website: honeypot, fillMs: Date.now() - startedAt.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        track("success");
        setStatus("success");
        setValues(EMPTY);
        return;
      }
      if (res.status === 400 && data?.fields) {
        track("invalid", Object.keys(data.fields).sort().join(","));
        fail("Please fix the fields below.", data.fields);
        return;
      }
      if (res.status === 429) {
        track("rate_limited", "rate_limited");
        fail("You've sent a few messages in a row. Please wait a few minutes and try again.");
        return;
      }
      track("error", typeof data?.reason === "string" ? data.reason : `http_${res.status}`);
      fail(res.status === 422 && typeof data?.error === "string" ? data.error : GENERIC_ERROR);
    } catch {
      track("error", "network");
      fail(GENERIC_ERROR);
    }
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-horchata-200 bg-horchata-50 px-8 py-12 text-center dark:border-navy-700 dark:bg-navy-800">
        <Image src="/images/assets/memoji-wave.png" alt="" width={72} height={72} className="h-18 w-18 object-contain" aria-hidden="true" />
        <p ref={successRef} tabIndex={-1} className="text-lg font-bold text-navy-900 focus:outline-none dark:text-horchata-100">
          Message sent! 🎉
        </p>
        <p className="text-sm text-navy-600 dark:text-white/60">Thanks for writing. I read every message and reply when I can help.</p>
        <button
          onClick={() => {
            setStatus("idle");
            startedAt.current = Date.now();
          }}
          className="mt-2 rounded-full border border-horchata-300 px-6 py-2 text-sm font-medium text-navy-700 transition-colors hover:bg-horchata-100 dark:border-navy-600 dark:text-horchata-200 dark:hover:bg-navy-700"
        >
          Send another message
        </button>
      </div>
    );
  }

  const errorList = FIELD_ORDER.filter((f) => errors[f]);

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
      noValidate
      toolname="contact_frances"
      tooldescription="Send Frances Coronel a message about speaking, coaching, press, a job or something on her site. She doesn't take guest posts, sponsored posts, paid links, cofounder roles or side projects. The person must review and submit it."
    >
      {/* Honeypot: hidden from people and screen readers, bots fill it */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          toolparamdescription="Spam trap. Always leave empty."
        />
      </div>

      {status === "error" && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="contact-error-title"
          className="rounded-xl border border-danger bg-danger-soft px-4 py-3 text-danger focus:outline-none focus:ring-2 focus:ring-danger"
        >
          <p id="contact-error-title" className="font-bold">{errorMessage}</p>
          {errorList.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {errorList.map((f) => (
                <li key={f}>
                  <a href={f === "topic" ? "#topic-speaking" : `#${f}`} className="underline">
                    {LABELS[f]}: {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="text-xs text-navy-600 dark:text-white/60">
        Fields marked with <span className="text-danger" aria-hidden="true">*</span> are required.
      </p>

      <div>
        <label htmlFor="name" className={labelClass}>
          {LABELS.name}
          <Required />
        </label>
        <input type="text" autoComplete="name" className={inputClass} placeholder="Your name" {...fieldProps("name")} />
        {fieldError("name")}
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          {LABELS.email}
          <Required />
        </label>
        <input
          type="email"
          autoComplete="email"
          inputMode="email"
          className={inputClass}
          placeholder="your@email.com"
          {...fieldProps("email")}
        />
        {fieldError("email")}
      </div>

      <fieldset aria-describedby={errors.topic ? "topic-error topic-note" : "topic-note"}>
        <legend className={labelClass}>
          {LABELS.topic}
          <Required />
        </legend>
        {/* One choice per line on phones, wrapping pills from sm up */}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {TOPICS.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface-raised px-4 py-2 text-sm text-ink has-[:checked]:border-horchata-700 has-[:checked]:bg-horchata-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-horchata-500 dark:has-[:checked]:border-accent-light dark:has-[:checked]:bg-navy-700"
            >
              <input
                type="radio"
                id={`topic-${opt.value}`}
                name="topic"
                value={opt.value}
                checked={values.topic === opt.value}
                onChange={set("topic")}
                disabled={status === "loading"}
                required
                className="accent-horchata-700"
              />
              {opt.label}
            </label>
          ))}
        </div>
        {fieldError("topic")}
        {/* Always rendered so screen readers announce the note when it changes */}
        <div id="topic-note" aria-live="polite" aria-atomic="true">
          {topic && "note" in topic && topic.note && (
            <p
              className={`mt-3 rounded-xl border px-4 py-3 text-sm ${
                blocked
                  ? "border-line bg-surface-muted text-ink"
                  : "border-line bg-info-soft text-ink"
              }`}
            >
              {topic.note.before}
              {topic.note.link && (
                <Link
                  href={topic.note.link.href}
                  className="font-medium text-horchata-700 underline hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300"
                >
                  {topic.note.link.text}
                </Link>
              )}
              {topic.note.after}
            </p>
          )}
        </div>
      </fieldset>

      <div>
        <label htmlFor="message" className={labelClass}>
          {LABELS.message}
          <Required />
        </label>
        <textarea rows={5} className={inputClass} placeholder="What would you like to chat about?" {...fieldProps("message")} />
        {fieldError("message")}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={blocked || status === "loading"}>
        {status === "loading" ? "Sending…" : "Send Message"}
      </Button>
    </form>
  );
}

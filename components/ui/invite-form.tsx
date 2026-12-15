"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { trackEvent } from "@/lib/analytics";
import {
  ASK_TYPES,
  AUDIENCES,
  FORMATS,
  LABELS,
  MAX_LENGTHS,
  TRAVEL_OPTIONS,
  validateInvite,
  type InviteErrors,
  type InviteField,
} from "@/lib/invite";
import { Button } from "@/components/ui/button";

const inputClass =
  "mt-1 block w-full rounded-lg border border-horchata-300 bg-white px-4 py-3 text-navy-900 placeholder-navy-400 focus:border-horchata-500 focus:outline-none focus:ring-1 focus:ring-horchata-500 aria-[invalid=true]:border-danger dark:border-navy-600 dark:bg-navy-800 dark:text-horchata-100 dark:placeholder-navy-400 dark:focus:border-horchata-400 dark:focus:ring-horchata-400 disabled:opacity-60";
const labelClass = "block text-sm font-medium text-ink";
const hintClass = "mt-1 text-xs text-ink-muted";
const errorClass = "mt-1 text-sm text-danger";

type Values = Record<InviteField, string>;

const EMPTY: Values = {
  name: "",
  email: "",
  organization: "",
  eventName: "",
  askType: "talk",
  dates: "",
  format: "in-person",
  city: "",
  audience: "",
  audienceSize: "",
  travel: "",
  eventUrl: "",
  notes: "",
};

const FIELD_ORDER = Object.keys(LABELS) as InviteField[];

function Required() {
  return (
    <>
      {" "}
      <span className="text-danger" aria-hidden="true">*</span>
    </>
  );
}

export function InviteForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<InviteErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const startedAt = useRef(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  // Bumped on every failed send. Focusing in an effect waits for React to
  // render the error summary; a requestAnimationFrame could run before it
  // exists on a slow device and drop focus on the page.
  const [errorFocus, setErrorFocus] = useState(0);
  useEffect(() => {
    if (errorFocus) summaryRef.current?.focus();
  }, [errorFocus]);

  const set = (field: InviteField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const fieldProps = (field: InviteField) => ({
    id: `invite-${field}`,
    name: field,
    value: values[field],
    onChange: set(field),
    maxLength: MAX_LENGTHS[field],
    disabled: status === "sending",
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `invite-${field}-error` : undefined,
  });

  const fieldError = (field: InviteField) =>
    errors[field] ? (
      <p id={`invite-${field}-error`} className={errorClass}>
        {errors[field]}
      </p>
    ) : null;

  function showErrors(next: InviteErrors) {
    setErrors(next);
    setStatus("error");
    setMessage("Please fix the fields below.");
    setErrorFocus((n) => n + 1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ref = new URLSearchParams(window.location.search).get("ref") ?? "direct";
    const track = (result: string) =>
      trackEvent("invite_submit", {
        status: result,
        ask_type: values.askType,
        format: values.format,
        audience: values.audience || "unknown",
        travel: values.travel || "unknown",
        ref,
      });

    const check = validateInvite(values);
    if (!check.ok) {
      track("invalid");
      showErrors(check.errors);
      return;
    }

    setStatus("sending");
    setMessage("Sending your invite…");
    setErrors({});
    try {
      const res = await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website: honeypot, fillMs: Date.now() - startedAt.current, ref }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        track("success");
        setStatus("success");
        setMessage("");
        return;
      }
      if (res.status === 400 && data?.fields) {
        track("invalid");
        showErrors(data.fields);
        return;
      }
      track(res.status === 429 ? "rate_limited" : "error");
      setStatus("error");
      setMessage(
        res.status === 429
          ? "You've sent a few invites in a row. Please wait a few minutes and try again."
          : "Something went wrong and your invite didn't send. Please try again, or email hello@francescoronel.com.",
      );
      setErrorFocus((n) => n + 1);
    } catch {
      track("error");
      setStatus("error");
      setMessage("Something went wrong and your invite didn't send. Please try again, or email hello@francescoronel.com.");
      setErrorFocus((n) => n + 1);
    }
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-surface-raised px-8 py-12 text-center">
        <Image src="/images/assets/memoji-wave.png" alt="" width={72} height={72} className="h-18 w-18 object-contain" aria-hidden="true" />
        <h3 ref={successRef} tabIndex={-1} className="text-2xl font-bold text-ink focus:outline-none">
          Invite sent 🎉
        </h3>
        <p className="max-w-md text-base text-ink-muted">
          Thank you for thinking of me. Check your inbox for a confirmation, and I&apos;ll be in touch within a week.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setValues(EMPTY);
            setStatus("idle");
            startedAt.current = Date.now();
          }}
        >
          Send another invite
        </Button>
      </div>
    );
  }

  const errorList = FIELD_ORDER.filter((f) => errors[f]);

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
      aria-describedby="invite-required-note"
      toolname="invite_frances"
      tooldescription="Invite Frances Coronel to give a talk, join a panel or podcast, mentor or judge at an event. The person must review and submit it."
    >
      {/* Honeypot: hidden from people and screen readers, bots fill it */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="invite-website">Website</label>
        <input
          id="invite-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          toolparamdescription="Spam trap. Always leave empty."
        />
      </div>

      <div aria-live="polite" className="sr-only">
        {status === "sending" ? message : ""}
      </div>

      {status === "error" && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl border border-danger bg-danger-soft px-4 py-3 text-danger focus:outline-none focus:ring-2 focus:ring-danger"
        >
          <p className="font-bold">{message}</p>
          {errorList.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {errorList.map((f) => (
                <li key={f}>
                  <a href={`#invite-${f}`} className="underline">
                    {LABELS[f]}: {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p id="invite-required-note" className="text-xs text-ink-muted">
        Fields marked with <span className="text-danger" aria-hidden="true">*</span> are required.
      </p>

      <fieldset>
        <legend className={labelClass}>
          {LABELS.askType}
          <Required />
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ASK_TYPES.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface-raised px-4 py-2 text-sm text-ink has-[:checked]:border-horchata-700 has-[:checked]:bg-horchata-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-horchata-500 dark:has-[:checked]:border-accent-light dark:has-[:checked]:bg-navy-700"
            >
              <input
                type="radio"
                name="askType"
                value={opt.value}
                checked={values.askType === opt.value}
                onChange={set("askType")}
                disabled={status === "sending"}
                className="accent-horchata-700"
              />
              {opt.label}
            </label>
          ))}
        </div>
        {fieldError("askType")}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="invite-name" className={labelClass}>
            {LABELS.name}
            <Required />
          </label>
          <input type="text" autoComplete="name" required aria-required="true" className={inputClass} {...fieldProps("name")} />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor="invite-email" className={labelClass}>
            {LABELS.email}
            <Required />
          </label>
          <input
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            aria-required="true"
            className={inputClass}
            {...fieldProps("email")}
          />
          {fieldError("email")}
        </div>
        <div>
          <label htmlFor="invite-organization" className={labelClass}>
            {LABELS.organization}
            <Required />
          </label>
          <input
            type="text"
            autoComplete="organization"
            required
            aria-required="true"
            className={inputClass}
            {...fieldProps("organization")}
          />
          {fieldError("organization")}
        </div>
        <div>
          <label htmlFor="invite-eventName" className={labelClass}>
            {LABELS.eventName}
            <Required />
          </label>
          <input type="text" required aria-required="true" className={inputClass} {...fieldProps("eventName")} />
          {fieldError("eventName")}
        </div>
        <div>
          <label htmlFor="invite-dates" className={labelClass}>
            {LABELS.dates}
            <Required />
          </label>
          <input
            type="text"
            required
            aria-required="true"
            placeholder="e.g. March 14 to 15, 2027"
            className={inputClass}
            {...fieldProps("dates")}
          />
          {fieldError("dates")}
        </div>
        <div>
          <label htmlFor="invite-city" className={labelClass}>
            {LABELS.city}
          </label>
          <input type="text" autoComplete="address-level2" placeholder="e.g. Berkeley" className={inputClass} {...fieldProps("city")} />
          {fieldError("city")}
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>
          {LABELS.format}
          <Required />
        </legend>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          {FORMATS.map((opt) => (
            <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="radio"
                name="format"
                value={opt.value}
                checked={values.format === opt.value}
                onChange={set("format")}
                disabled={status === "sending"}
                className="accent-horchata-700"
              />
              {opt.label}
            </label>
          ))}
        </div>
        {fieldError("format")}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="invite-audience" className={labelClass}>
            {LABELS.audience}
          </label>
          <select className={inputClass} {...fieldProps("audience")}>
            <option value="">Pick one</option>
            {AUDIENCES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {fieldError("audience")}
        </div>
        <div>
          <label htmlFor="invite-audienceSize" className={labelClass}>
            {LABELS.audienceSize}
          </label>
          <input type="text" placeholder="e.g. 300 students" className={inputClass} {...fieldProps("audienceSize")} />
          {fieldError("audienceSize")}
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>{LABELS.travel}</legend>
        <p className={hintClass}>What your event covers for speakers. Not sure is a fine answer.</p>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          {TRAVEL_OPTIONS.map((opt) => (
            <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="radio"
                name="travel"
                value={opt.value}
                checked={values.travel === opt.value}
                onChange={set("travel")}
                disabled={status === "sending"}
                className="accent-horchata-700"
              />
              {opt.label}
            </label>
          ))}
        </div>
        {fieldError("travel")}
      </fieldset>

      <div>
        <label htmlFor="invite-eventUrl" className={labelClass}>
          {LABELS.eventUrl}
        </label>
        <input type="url" inputMode="url" placeholder="https://" className={inputClass} {...fieldProps("eventUrl")} />
        {fieldError("eventUrl")}
      </div>

      <div>
        <label htmlFor="invite-notes" className={labelClass}>
          {LABELS.notes}
        </label>
        <textarea
          rows={5}
          placeholder="Theme, schedule, who's coming, what a great outcome looks like…"
          className={inputClass}
          {...fieldProps("notes")}
        />
        {fieldError("notes")}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send my invite"}
      </Button>
    </form>
  );
}

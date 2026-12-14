"use client";

import { useEffect } from "react";
import { CLICKABLE, classifyLink, interactionLabel, trackEvent } from "@/lib/analytics";

/**
 * Site-wide interaction tracking, so every interaction is logged without each
 * component wiring it up:
 * - outbound, email, phone and download links (`outbound_click`,
 *   `contact_click`, `file_download`), including links inside MDX posts
 * - every button, `role="button"`, `<summary>`, same-page `#` link and
 *   `[data-track]` element (`ui_click`)
 * - every form submit (`form_submit`)
 * - selects, checkboxes, radios, and text boxes outside a form, such as
 *   list filters (`ui_change`). Fields inside a form are covered by its submit
 *
 * Labels come from interactionLabel(): `data-track`, else the accessible name.
 * Components still send their own richer events (newsletter_signup, search,
 * easter_egg...) on top. Pageviews and Core Web Vitals come from Vercel
 * Analytics and Speed Insights themselves. lib/analytics-coverage.test.ts fails
 * CI when an element handles an interaction this can't see.
 */
export function AnalyticsEvents() {
  useEffect(() => {
    const page = () => window.location.pathname;

    function onClick(e: MouseEvent) {
      if (!(e.target instanceof Element)) return;
      const link = e.target.closest("a[href]");
      if (link) {
        const href = link.getAttribute("href")!;
        const event = classifyLink(href, window.location.origin, {
          download: link.hasAttribute("download"),
        });
        if (event) {
          trackEvent(event.name, {
            ...event.props,
            link_text: link.textContent!.trim().slice(0, 100) || undefined,
            page: page(),
          });
          return;
        }
      }

      const el = e.target.closest(CLICKABLE);
      if (!el || el.matches(":disabled")) return;
      // A submit button's click is logged as the form's submit instead, unless
      // the browser's validation will stop the submit (a blank required email)
      const button = el as HTMLButtonElement;
      if (button.type === "submit" && button.form) {
        if (button.form.noValidate || button.formNoValidate || button.form.checkValidity()) return;
      }
      trackEvent("ui_click", {
        label: interactionLabel(el),
        element: el.tagName === "A" ? "link" : (el.getAttribute("role") ?? el.tagName.toLowerCase()),
        page: page(),
      });
    }

    function onSubmit(e: SubmitEvent) {
      if (!(e.target instanceof HTMLFormElement)) return;
      const form = e.target;
      // form.action is always an absolute URL, so this can't throw
      const action = form.getAttribute("action") ? new URL(form.action).pathname : undefined;
      trackEvent("form_submit", {
        form: interactionLabel(form) ?? action ?? (e.submitter ? interactionLabel(e.submitter) : undefined),
        page: page(),
      });
    }

    function onChange(e: Event) {
      const el = e.target;
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) {
        return;
      }
      const choice = el instanceof HTMLSelectElement || el.type === "checkbox" || el.type === "radio";
      if (!choice && el.form) return;
      trackEvent("ui_change", {
        label: interactionLabel(el),
        // Only fixed choices, never what someone typed
        value:
          el instanceof HTMLSelectElement
            ? el.selectedOptions[0]?.textContent?.trim().slice(0, 100)
            : el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")
              ? el.checked
              : undefined,
        page: page(),
      });
    }

    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("submit", onSubmit, { capture: true });
    document.addEventListener("change", onChange, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("submit", onSubmit, { capture: true });
      document.removeEventListener("change", onChange, { capture: true });
    };
  }, []);

  return null;
}

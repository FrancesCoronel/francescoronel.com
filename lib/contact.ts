/**
 * The contact form: its topics, validation and pitch check. Shared by the
 * form (components/ui/contact-form.tsx) and POST /api/contact, so both check
 * the same rules.
 */

import { inviteHref } from "@/lib/speaking";

/** Real people take longer than this to fill the form; bots post at once. The form waits out the rest before sending */
export const MIN_FILL_MS = 3_000;

export interface TopicNote {
  /** Text before the link */
  before: string;
  link?: { text: string; href: string };
  /** Text after the link */
  after?: string;
}

export interface ContactTopic {
  value: string;
  label: string;
  /** Shown under the choices when this topic is picked */
  note?: TopicNote;
  /** Topics Frances doesn't take: the form won't send them, and neither will the server */
  blocked?: boolean;
}

export const TOPICS = [
  {
    value: "speaking",
    label: "Speaking, panel or podcast",
    note: { before: "My ", link: { text: "invite form", href: inviteHref("contact") }, after: " gets you a faster answer." },
  },
  {
    value: "coaching",
    label: "Coaching or a booked session",
    note: {
      before: "New here? Book a call on my ",
      link: { text: "Work With Me page", href: "/mentoring" },
      after: ". Already booked? Send me a note.",
    },
  },
  { value: "press", label: "Press" },
  { value: "job", label: "A job or role" },
  { value: "site", label: "Something on my site" },
  { value: "hi", label: "Just saying hi" },
  {
    value: "cofounder",
    label: "Cofounder, project or referral",
    note: { before: "I'm not taking on cofounder roles, side projects or referral requests right now." },
    blocked: true,
  },
  {
    value: "guest-post",
    label: "Guest post, link or sponsorship",
    note: { before: "Thanks for asking, but I don't publish guest posts, sponsored posts or paid links." },
    blocked: true,
  },
] as const satisfies readonly ContactTopic[];

export type TopicValue = (typeof TOPICS)[number]["value"];

export function findTopic(value: string): ContactTopic | undefined {
  return (TOPICS as readonly ContactTopic[]).find((t) => t.value === value);
}

export function isBlockedTopic(value: string): boolean {
  return Boolean(findTopic(value)?.blocked);
}

export interface ContactMessage {
  name: string;
  email: string;
  topic: TopicValue;
  message: string;
}

export type ContactField = keyof ContactMessage;
export type ContactErrors = Partial<Record<ContactField, string>>;

export const LABELS: Record<ContactField, string> = {
  name: "Name",
  email: "Email address",
  topic: "What's this about?",
  message: "Message",
};

export const MAX_LENGTHS: Record<ContactField, number> = {
  name: 100,
  email: 254,
  topic: 20,
  message: 5000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Checks a submitted message. Returns the cleaned message, or an error per
 * field. A blocked topic is valid here; callers decide what to do with it.
 */
export function validateContact(
  input: unknown,
): { ok: true; contact: ContactMessage } | { ok: false; errors: ContactErrors } {
  const body = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const raw = {
    name: str(body.name),
    email: str(body.email),
    topic: str(body.topic),
    message: str(body.message),
  };
  const errors: ContactErrors = {};

  if (!raw.name) errors.name = "Please add your name.";
  if (!raw.email) errors.email = "Please add your email so I can reply.";
  else if (!EMAIL_RE.test(raw.email)) errors.email = "That email doesn't look right. Please check it.";
  if (!findTopic(raw.topic)) errors.topic = "Please pick what this is about.";
  if (!raw.message) errors.message = "Please write a message.";
  for (const [key, max] of Object.entries(MAX_LENGTHS) as [ContactField, number][]) {
    if (!errors[key] && raw[key].length > max) errors[key] = `Please keep this under ${max} characters.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, contact: raw as ContactMessage };
}

// Phrases that mark a guest post, sponsorship or paid link pitch. "Article"
// alone is fine (people write about posts they read); it only counts next to
// a pitch verb, within a few words either way.
const PITCH_PATTERNS: RegExp[] = [
  /\bguest[\s-]*(?:post|posts|posting|blog|article|articles|contribution|contributions|contributor|author|writer)\b/i,
  /\bsponsored\b/i,
  /\blink[\s-]*(?:insert|inserts|insertion|insertions)\b/i,
  /\blink[\s-]*exchanges?\b/i,
  /\bdo[\s-]?follow\b/i,
];

const ARTICLE = String.raw`articles?`;
const PITCH_VERB = String.raw`(?:contribut\w*|publish\w*|featur\w*|ideas?|suggest\w*)`;
const NEAR = String.raw`(?:\W+\w+){0,4}?\W+`;
const ARTICLE_NEAR_VERB = new RegExp(String.raw`\b(?:${ARTICLE}${NEAR}${PITCH_VERB}|${PITCH_VERB}${NEAR}${ARTICLE})\b`, "i");

/** True when a message reads like a guest post, sponsorship or paid link pitch */
export function isLikelyPitch(text: string): boolean {
  return PITCH_PATTERNS.some((re) => re.test(text)) || ARTICLE_NEAR_VERB.test(text);
}

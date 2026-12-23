import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { Card } from "@/components/ui/card";
import { ConnectCTA } from "@/components/sections/connect-cta";

// Plain-language privacy policy. Google's OAuth consent screen links here.
// Keep the "Google data" section true to what lib/gemini-notes.ts does.
export const metadata: Metadata = buildMetadata({
  title: "Privacy",
  description: "What this site collects, why, and who it shares it with. Short version: very little, and never sold.",
  path: "/privacy",
});

const LAST_UPDATED = "December 23, 2026";

const linkClass =
  "font-medium text-horchata-600 underline hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300";

const sections: { emoji: string; title: string; items: React.ReactNode[] }[] = [
  {
    emoji: "📊",
    title: "Visiting the site",
    items: [
      "Vercel Analytics counts page views and clicks without cookies and without tracking you across other sites.",
      "If a page breaks, Sentry gets the error and the page it happened on, so I can fix it.",
      "There are no ads and no ad trackers.",
    ],
  },
  {
    emoji: "✉️",
    title: "Newsletter",
    items: [
      "Your email is stored with Resend once you confirm it, and is only used to send you new posts.",
      "Every email has an unsubscribe link, which removes you right away.",
    ],
  },
  {
    emoji: "💬",
    title: "Contact and invite forms",
    items: [
      "What you send is emailed to me through Resend so I can reply. The site doesn't keep a copy.",
    ],
  },
  {
    emoji: "🤝🏽",
    title: "Mentoring and the mentee portal",
    items: [
      "Calls are booked on Cal.com and paid through Stripe, under their own privacy policies.",
      "The mentee portal signs you in with a link sent to your email and keeps you signed in with a cookie for 7 days. It has no database: it reads your calls from Cal.com and your prepaid calls from Stripe each time you visit, and shows them only to you.",
    ],
  },
  {
    emoji: "📝",
    title: "Google data",
    items: [
      "The portal reads the Gemini notes Google Meet saves to my own Google Drive after our calls. It can only open the one folder where Google Meet saves them, which I share with it read-only, nothing else in my Drive, and it never touches your Google account.",
      "It shows each call's summary and next steps only to the person who booked that call. It never stores, sells or shares this data, and never uses it for ads or to train AI models.",
      <>
        Use of information received from Google APIs follows the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" className={linkClass}>
          Google API Services User Data Policy
        </a>
        , including its Limited Use requirements.
      </>,
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div>
      <PageHeader
        label="Privacy"
        heading="Privacy Policy 🔒"
        description="What this site collects, why, and who it shares it with. Short version: very little, and I never sell it."
      >
        <p className="mt-4 text-sm text-ink-muted">Last updated {LAST_UPDATED}</p>
      </PageHeader>

      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Details" title="What Happens to Your Data 🗂️" />
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {sections.map((s) => (
              <Card key={s.title} className="p-6">
                <h3 className="text-lg font-bold text-ink">
                  <span aria-hidden="true">{s.emoji}</span> {s.title}
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-muted">
                  {s.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
          <p className="mt-8 text-ink-muted">
            Want your data removed, or have a question?{" "}
            <Link href="/contact" className={linkClass}>
              Get in touch
            </Link>{" "}
            and I&apos;ll take care of it.
          </p>
        </div>
      </section>

      <ConnectCTA />
    </div>
  );
}

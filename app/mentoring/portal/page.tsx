import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { buildMetadata } from "@/lib/metadata";
import { PORTAL_COOKIE, portalKey, verifyPortalToken } from "@/lib/portal-auth";
import { fetchMenteeSessions, type MenteeSession } from "@/lib/mentee-sessions";
import { fetchGeminiNotes, type GeminiNotes } from "@/lib/gemini-notes";
import { fetchCallsBought, packageCredits, type PackageCredits } from "@/lib/mentoring-credits";
import { MOCK_CREDITS, MOCK_EMAIL, MOCK_NOTES, mockSessions, portalDemoAllowed } from "@/lib/portal-mock";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { SessionCard } from "@/components/portal/session-card";
import { ConnectCTA } from "@/components/sections/connect-cta";

// The mentee portal: people who booked a call on cal.com sign in with an
// emailed link (app/api/portal/*, lib/portal-auth.ts) and see their upcoming
// and past calls, with Gemini's notes for past ones (lib/gemini-notes.ts).
// Private to each mentee, so it's dynamic and stays out of search engines,
// the sitemap and site search.
export const metadata: Metadata = buildMetadata({
  title: "Your Mentoring Sessions",
  description: "Sign in to see your mentoring calls with Frances Coronel.",
  path: "/mentoring/portal",
  robots: { index: false, follow: false },
});

// Gemini notes are looked up for this many of the newest past calls
const NOTES_LIMIT = 10;

const MESSAGES: Record<string, { text: string; tone: "ok" | "problem" }> = {
  sent: {
    text: "If that email has booked a call with me, a sign-in link is on its way. It works for 30 minutes, so check your inbox (and spam) now.",
    tone: "ok",
  },
  invalid: {
    text: "That sign-in link is invalid or more than 30 minutes old. Ask for a new one below.",
    tone: "problem",
  },
  error: { text: "Something went wrong on my end. Please try again in a few minutes.", tone: "problem" },
  limited: { text: "Too many tries. Please wait 10 minutes and try again.", tone: "problem" },
  "signed-out": { text: "You're signed out.", tone: "ok" },
};

const darkSection =
  "border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950";
const lightSection = "bg-horchata-50 py-16 md:py-20 dark:bg-navy-900";
const container = "mx-auto max-w-[var(--container-max)] px-6";
const linkClass =
  "font-medium text-horchata-600 underline hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300";

async function signedInEmail(): Promise<string | null> {
  const key = portalKey();
  if (!key) return null;
  const store = await cookies();
  return verifyPortalToken(store.get(PORTAL_COOKIE)?.value, "session", key);
}

function StatusMessage({ status }: { status?: string }) {
  const message = status ? MESSAGES[status] : undefined;
  if (!message) return null;
  const colors = message.tone === "ok" ? "bg-success-soft text-success" : "bg-danger-soft text-danger";
  return (
    <p role="status" className={`mt-6 max-w-xl rounded-xl px-4 py-3 text-sm font-medium ${colors}`}>
      {message.text}
    </p>
  );
}

function headerImage(src: string, alt: string) {
  return (
    <Image
      src={src}
      alt={alt}
      width={420}
      height={420}
      className="h-auto w-[160px] object-contain drop-shadow-lg sm:w-[200px] md:w-[260px]"
      priority
      fetchPriority="high"
    />
  );
}

function SignIn({ status }: { status?: string }) {
  return (
    <div data-pagefind-ignore="all">
      <PageHeader
        label="Mentoring"
        heading="Your Sessions 🗓️"
        description="Sign in with the email you used to book on cal.com to see your upcoming and past calls with me, plus notes from each call."
        aside={headerImage("/images/assets/memoji-laptop.png", "Frances memoji working on a laptop")}
      >
        <StatusMessage status={status} />
        <form action="/api/portal/sign-in" method="post" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
          <label htmlFor="portal-email" className="sr-only">
            Email you booked with
          </label>
          <input
            id="portal-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="min-w-0 flex-1 rounded-full border border-line bg-surface-raised px-5 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
          <Button type="submit" size="lg">
            Email me a sign-in link
          </Button>
        </form>
      </PageHeader>

      <section className={darkSection}>
        <div className={container}>
          <SectionHeader label="How It Works" title="No Password Needed 🔑" />
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              ["📬", "Get a link", "Enter the email you booked with. I'll send a link that works for 30 minutes."],
              ["🗓️", "See your calls", "Upcoming calls have the video link and ways to reschedule or cancel."],
              ["📝", "Revisit the notes", "Past calls show the summary and next steps from that conversation."],
            ].map(([emoji, title, text]) => (
              <li key={title} className="rounded-2xl border border-line bg-surface-raised p-6">
                <span className="text-2xl leading-none" aria-hidden="true">
                  {emoji}
                </span>
                <h3 className="mt-3 text-lg font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm text-ink-muted">
            Haven&apos;t booked yet?{" "}
            <Link href="/mentoring" className={linkClass}>
              See coaching calls
            </Link>
            .
          </p>
        </div>
      </section>

      <ConnectCTA variant="mentoring" />
    </div>
  );
}

function SessionList({
  label,
  title,
  sessions,
  notes,
  empty,
  className,
}: {
  label: string;
  title: string;
  sessions: MenteeSession[];
  notes?: Map<string, GeminiNotes | null>;
  empty: React.ReactNode;
  className: string;
}) {
  return (
    <section className={className}>
      <div className={container}>
        <SectionHeader label={label} title={title} />
        {sessions.length ? (
          <ul className="mt-8 grid gap-6 lg:grid-cols-2">
            {sessions.map((s) => (
              <SessionCard key={s.uid} session={s} notes={notes?.get(s.uid)} />
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-base text-ink-muted">{empty}</p>
        )}
      </div>
    </section>
  );
}

function CallCounts({ booked, upcoming, credits }: { booked: number; upcoming: number; credits: PackageCredits[] }) {
  const stat = "rounded-2xl border border-line bg-surface-raised p-5";
  return (
    <dl className="mt-6 grid max-w-2xl gap-4 sm:grid-cols-2">
      <div className={stat}>
        <dt className="text-sm font-medium text-ink-muted">Calls booked</dt>
        <dd className="mt-1 text-3xl font-bold text-ink">{booked}</dd>
        <dd className="mt-1 text-sm text-ink-muted">{upcoming ? `${upcoming} coming up` : "None coming up"}</dd>
      </div>
      {credits.map((c) => (
        <div key={c.length} className={stat}>
          <dt className="text-sm font-medium text-ink-muted">
            Prepaid {c.length === "hour" ? "1-hour" : "30-minute"} calls left
          </dt>
          <dd className="mt-1 text-3xl font-bold text-ink">
            {c.left} <span className="text-base font-medium text-ink-muted">of {c.bought}</span>
          </dd>
          <dd className="mt-2">
            {c.left > 0 ? (
              <a href={c.bookUrl} className={linkClass}>
                Book a prepaid call
              </a>
            ) : (
              <span className="text-sm text-ink-muted">All used. Thank you!</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

async function Dashboard({ email }: { email: string }) {
  let sessions: MenteeSession[] = [];
  let failed = false;
  const [sessionsResult, bought] = await Promise.all([
    fetchMenteeSessions(email).catch(() => null),
    fetchCallsBought(email),
  ]);
  if (sessionsResult) sessions = sessionsResult;
  else failed = true;

  const past = sessions.filter((s) => s.status === "past").slice(0, NOTES_LIMIT);
  const notes = new Map(await Promise.all(past.map(async (s) => [s.uid, await fetchGeminiNotes(s, undefined, email)] as const)));
  // Prepaid credits need both Stripe and Cal.com, or "calls left" would be wrong
  const credits = bought && !failed ? packageCredits(bought, sessions) : [];
  return <DashboardView email={email} sessions={sessions} failed={failed} credits={credits} notes={notes} />;
}

/** Sample dashboard for /mentoring/portal?demo=1 on previews (lib/portal-mock.ts) */
function DemoDashboard() {
  return (
    <DashboardView
      email={MOCK_EMAIL}
      sessions={mockSessions()}
      failed={false}
      credits={MOCK_CREDITS}
      notes={new Map(Object.entries(MOCK_NOTES))}
      demo
    />
  );
}

function DashboardView({
  email,
  sessions,
  failed,
  credits,
  notes,
  demo = false,
}: {
  email: string;
  sessions: MenteeSession[];
  failed: boolean;
  credits: PackageCredits[];
  notes: Map<string, GeminiNotes | null>;
  demo?: boolean;
}) {
  const upcoming = sessions
    .filter((s) => s.status === "upcoming" || s.status === "pending")
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const past = sessions.filter((s) => s.status === "past");
  const cancelled = sessions.filter((s) => s.status === "cancelled");

  return (
    <div data-pagefind-ignore="all">
      <PageHeader
        label="Mentoring"
        heading="Your Sessions 🗓️"
        description="Your calls with me, newest first. Times are shown in the time zone you booked in."
        aside={headerImage("/images/assets/memoji-wave.png", "Frances memoji waving")}
        actions={
          <>
            <ButtonLink href="/mentoring" size="lg">
              Book another call
            </ButtonLink>
            <form action="/api/portal/sign-out" method="post">
              <Button type="submit" variant="secondary" size="lg" className="w-full sm:w-auto">
                Sign out
              </Button>
            </form>
          </>
        }
      >
        {demo && (
          <p role="status" className="mt-4 max-w-xl rounded-xl bg-warning-soft px-4 py-3 text-sm font-medium text-warning">
            Demo with made-up data. Only preview deployments show this.
          </p>
        )}
        <p className="mt-4 text-sm text-ink-muted">
          Signed in as <strong className="break-all font-bold text-ink">{email}</strong>
        </p>
        {!failed && (
          <CallCounts booked={upcoming.length + past.length} upcoming={upcoming.length} credits={credits} />
        )}
        {failed && (
          <p role="status" className="mt-6 max-w-xl rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            I couldn&apos;t load your calls from cal.com just now. Refresh in a few minutes.
          </p>
        )}
      </PageHeader>

      <SessionList
        label="Coming Up"
        title="Upcoming Calls 📅"
        sessions={upcoming}
        className={darkSection}
        empty={
          <>
            Nothing booked right now.{" "}
            <Link href="/mentoring" className={linkClass}>
              Book a follow-up
            </Link>{" "}
            when you&apos;re ready.
          </>
        }
      />
      <SessionList
        label="History"
        title="Past Calls 🗂️"
        sessions={past}
        notes={notes}
        className={lightSection}
        empty="Your past calls will show up here, with notes from each one."
      />
      <section className={darkSection}>
        <div className={container}>
          <SectionHeader label="Need a Hand" title="Questions About a Call 🤝🏽" />
          <p className="mt-4 max-w-2xl text-base text-ink-muted">
            Reschedule or cancel from the buttons on each call. For anything else, reply to your booking email or{" "}
            <Link href="/contact" className={linkClass}>
              get in touch
            </Link>
            .
          </p>
          {cancelled.length > 0 && (
            <>
              <h3 className="mt-10 text-lg font-bold text-ink">Cancelled calls</h3>
              <ul className="mt-4 grid gap-6 lg:grid-cols-2">
                {cancelled.map((s) => (
                  <SessionCard key={s.uid} session={s} />
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      <ConnectCTA variant="mentoring" />
    </div>
  );
}

export default async function MenteePortalPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; demo?: string | string[] }>;
}) {
  const { status, demo } = await searchParams;
  if (portalDemoAllowed(demo)) return <DemoDashboard />;
  const email = await signedInEmail();
  if (email) return Dashboard({ email });
  return <SignIn status={typeof status === "string" ? status : undefined} />;
}

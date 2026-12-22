import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { GeminiNotes } from "@/lib/gemini-notes";
import { bookingLinks, type MenteeSession, type MenteeSessionStatus } from "@/lib/mentee-sessions";

const STATUS: Record<MenteeSessionStatus, { label: string; tone: BadgeTone }> = {
  upcoming: { label: "Confirmed", tone: "success" },
  pending: { label: "Waiting for Frances to confirm", tone: "warning" },
  past: { label: "Done", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

const linkClass =
  "font-medium text-horchata-600 underline hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300";

/** "Thu, Dec 4, 2026 · 4:00 PM – 4:30 PM EST" in the mentee's own time zone */
export function formatWhen(session: Pick<MenteeSession, "start" | "end" | "timeZone">): string {
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: session.timeZone,
  }).format(new Date(session.start));
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: session.timeZone });
  const end = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: session.timeZone,
  });
  return `${date} · ${time.format(new Date(session.start))} to ${end.format(new Date(session.end))}`;
}

export function SessionCard({ session, notes }: { session: MenteeSession; notes?: GeminiNotes | null }) {
  const status = STATUS[session.status];
  const links = bookingLinks(session.uid);
  const canChange = session.status === "upcoming" || session.status === "pending";

  return (
    <Card as="li" className="p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={status.tone} size="md">
          {status.label}
        </Badge>
        <span className="text-sm text-ink-muted">{session.durationMinutes} min</span>
      </div>
      <h3 className="mt-3 text-lg font-bold text-ink">{session.title}</h3>
      <p className="mt-1 text-sm text-ink-muted">
        <time dateTime={session.start}>{formatWhen(session)}</time>
      </p>

      {session.reason && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-medium text-ink">What you asked about</summary>
          <p className="mt-2 whitespace-pre-line text-ink-muted">{session.reason}</p>
        </details>
      )}

      {notes && (
        <div className="mt-5 rounded-xl border border-line bg-surface-muted p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Notes from the call
          </p>
          {notes.summary.length > 0 && (
            <div className="mt-2 space-y-2 text-sm text-ink">
              {notes.summary.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}
          {notes.nextSteps.length > 0 && (
            <>
              <p className="mt-4 text-sm font-bold text-ink">Next steps</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
                {notes.nextSteps.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </>
          )}
          {notes.url && (
            <a href={notes.url} className={`${linkClass} mt-4 inline-block text-sm`}>
              Open the full notes in Google Docs
            </a>
          )}
          <p className="mt-4 text-xs text-ink-muted">Written by Gemini from the call, so it may get details wrong.</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {session.meetingUrl && (
          <ButtonLink href={session.meetingUrl} size="sm">
            Join the call
          </ButtonLink>
        )}
        {canChange ? (
          <>
            <ButtonLink href={links.reschedule} variant="secondary" size="sm">
              Reschedule
            </ButtonLink>
            <a href={links.cancel} className={`${linkClass} text-sm`}>
              Cancel
            </a>
          </>
        ) : (
          <a href={links.details} className={`${linkClass} text-sm`}>
            Booking details
          </a>
        )}
      </div>
    </Card>
  );
}

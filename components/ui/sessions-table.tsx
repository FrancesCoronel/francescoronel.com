"use client";

import { useEffect, useMemo, useState } from "react";
import mentoringData from "@/content/mentoring-sessions.json";
import { MentoringStats } from "@/components/ui/mentoring-stats";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Badge, type BadgeTone } from "@/components/ui/badge";

interface Session {
  date: string;
  name: string;
  type: string;
  eventTypeName: string;
  topic?: string | null;
  source?: string;
  durationMinutes?: number;
  cost?: number;
}

// Normalize raw types to 3 display categories
function normalizeType(raw: string): "mentoring" | "interview-prep" | "community" {
  if (raw === "interview") return "interview-prep";
  if (raw === "community" || raw === "partner" || raw === "podcast") return "community";
  return "mentoring";
}

const CATEGORY_LABELS: Record<string, string> = {
  mentoring: "Mentoring",
  "interview-prep": "Interview Prep",
  community: "Community",
};

const CATEGORY_TONES: Record<string, BadgeTone> = {
  mentoring: "success",
  "interview-prep": "info",
  community: "warning",
};

const SOURCE_LABELS: Record<string, string> = {
  "cal.com": "cal.com",
  formation: "Formation",
  calendly: "Calendly",
  leland: "Leland",
  springboard: "Springboard",
  slack: "Slack",
};

const SOURCE_TONES: Record<string, BadgeTone> = {
  "cal.com": "success",
  formation: "info",
  calendly: "neutral",
  leland: "warning",
  springboard: "neutral",
  slack: "info",
};

const SOURCE_LOGOS: Record<string, string> = {
  formation: "/images/organizations/formation.png",
  calendly:  "/images/organizations/calendly.png",
  leland:    "/images/organizations/leland.svg",
  "cal.com": "/images/organizations/cal-com.png",
  springboard: "/images/organizations/springboard.png",
  slack: "/images/organizations/slack.png",
};

function SourceLogo({ source }: { source: string }) {
  const src = SOURCE_LOGOS[source];
  if (!src) return null;
  return (
    <img
      src={src}
      // Decorative: the source's name is written right next to the logo
      alt=""
      data-source={source}
      className="h-5 w-5 rounded-sm object-contain"
    />
  );
}

function formatDate(dateStr: string) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const { _meta, sessions: historicalSessions } = mentoringData as {
  _meta: {
    totalSessions: number;
    totalMinutes: number;
    totalHours: number;
    uniqueMentees: number;
    byYear: Record<string, number>;
    byType: Record<string, number>;
    dateRange: { start: string; end: string };
  };
  sessions: Session[];
};

const YEAR_ORDER = Object.keys(_meta.byYear).sort();
const MAX_BY_YEAR = Math.max(...Object.values(_meta.byYear));

const ALL_YEARS = [...new Set(historicalSessions.map((s) => s.date.slice(0, 4)))].sort().reverse();

const PAGE_SIZE = 50;

export function SessionsTable() {
  const [liveSessions, setLiveSessions] = useState<Session[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/mentoring-sessions")
      .then((r) => r.json())
      .then((d) => {
        if (d.sessions?.length) setLiveSessions(d.sessions);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const allSessions = useMemo<Session[]>(() => {
    const merged = loaded
      ? [
          ...liveSessions,
          ...historicalSessions.filter(
            (h) => !liveSessions.some((l) => l.date === h.date && l.name === h.name)
          ),
        ]
      : [...historicalSessions];
    return merged.sort((a, b) => b.date.localeCompare(a.date));
  }, [loaded, liveSessions]);

  // Live sessions already in the history are counted once, as the chart does
  const totalCount = allSessions.length - historicalSessions.length + _meta.totalSessions;

  // Build byYear including live sessions
  const byYear = { ..._meta.byYear };
  for (const s of liveSessions) {
    const year = s.date.slice(0, 4);
    if (!historicalSessions.some((h) => h.date === s.date && h.name === s.name)) {
      byYear[year] = (byYear[year] ?? 0) + 1;
    }
  }
  const allYears = Object.keys(byYear).sort();
  const maxCount = Math.max(...Object.values(byYear));

  const filtered = useMemo(() => {
    return allSessions.filter((s) => {
      if (yearFilter !== "all" && !s.date.startsWith(yearFilter)) return false;
      if (categoryFilter !== "all" && normalizeType(s.type) !== categoryFilter) return false;
      if (sourceFilter !== "all") {
        const src = s.source ?? "calendly";
        if (src !== sourceFilter) return false;
      }
      return true;
    });
  }, [allSessions, yearFilter, categoryFilter, sourceFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function resetPage() {
    setPage(1);
  }

  const allYearsWithLive = loaded
    ? [...new Set([...ALL_YEARS, ...liveSessions.map((s) => s.date.slice(0, 4))])].sort().reverse()
    : ALL_YEARS;

  return (
    <div>
      {/* Stats row */}
      <MentoringStats totalSessions={totalCount} />

      {/* Activity bar chart by year */}
      <div className="mt-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-navy-600 dark:text-white/60">
          Sessions per year
        </p>
        <div className="flex items-end gap-1.5">
          {allYears.map((year) => {
            const count = byYear[year];
            const heightPct = Math.round((count / maxCount) * 100);
            return (
              <div key={year} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span className="text-xs text-navy-600 dark:text-white/60">
                  {count}
                </span>
                <div
                  className="w-full rounded-t bg-horchata-400 dark:bg-horchata-600"
                  style={{ height: `${Math.max(4, heightPct * 0.6)}px` }}
                />
                <span className="text-[10px] text-navy-600 dark:text-white/60">
                  <span className="sm:hidden">&rsquo;{year.slice(2)}</span>
                  <span className="hidden sm:inline">{year}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-wrap gap-3">
        <select
          aria-label="Filter by year"
          value={yearFilter}
          onChange={(e) => { setYearFilter(e.target.value); resetPage(); }}
          className="rounded-lg border border-horchata-200 bg-white px-3 py-1.5 text-sm text-navy-700 dark:border-navy-700 dark:bg-navy-800 dark:text-horchata-200"
        >
          <option value="all">All years</option>
          {allYearsWithLive.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); resetPage(); }}
          className="rounded-lg border border-horchata-200 bg-white px-3 py-1.5 text-sm text-navy-700 dark:border-navy-700 dark:bg-navy-800 dark:text-horchata-200"
        >
          <option value="all">All categories</option>
          <option value="mentoring">Mentoring</option>
          <option value="interview-prep">Interview Prep</option>
          <option value="community">Community</option>
        </select>

        <select
          aria-label="Filter by source"
          value={sourceFilter}
          onChange={(e) => { setSourceFilter(e.target.value); resetPage(); }}
          className="rounded-lg border border-horchata-200 bg-white px-3 py-1.5 text-sm text-navy-700 dark:border-navy-700 dark:bg-navy-800 dark:text-horchata-200"
        >
          <option value="all">All sources</option>
          <option value="calendly">Calendly</option>
          <option value="formation">Formation</option>
          <option value="cal.com">cal.com</option>
          <option value="leland">Leland</option>
          <option value="springboard">Springboard</option>
          <option value="slack">Slack</option>
        </select>

        <span className="ml-auto self-center text-sm text-navy-600 dark:text-white/60">
          {filtered.length} sessions
        </span>
      </div>

      {/* Table */}
      {/* Focusable so keyboard users can scroll the table sideways on small screens */}
      <div
        className="mt-4 overflow-x-auto rounded-xl border border-horchata-200 dark:border-navy-700"
        tabIndex={0}
        role="region"
        aria-label="Mentoring sessions table"
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-horchata-200 bg-horchata-50 text-left dark:border-navy-700 dark:bg-navy-800">
              <th className="px-4 py-3 font-semibold text-navy-700 dark:text-horchata-200">Date</th>
              <th className="px-4 py-3 font-semibold text-navy-700 dark:text-horchata-200">Name</th>
              <th className="px-4 py-3 font-semibold text-navy-700 dark:text-horchata-200">Duration</th>
              <th className="px-4 py-3 font-semibold text-navy-700 dark:text-horchata-200">Category</th>
              <th className="px-4 py-3 font-semibold text-navy-700 dark:text-horchata-200">Source</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((session, i) => {
              const src = session.source ?? "calendly";
              const displayName = session.name === "Formation Client" ? session.eventTypeName : session.name;
              const category = normalizeType(session.type);
              return (
                <tr
                  key={`${session.date}-${i}`}
                  className="border-b border-horchata-100 last:border-0 odd:bg-white even:bg-horchata-50/50 dark:border-navy-700 dark:odd:bg-navy-900 dark:even:bg-navy-800/50"
                >
                  <td className="whitespace-nowrap px-4 py-2.5 text-navy-600 dark:text-white/60">
                    {formatDate(session.date)}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-navy-900 dark:text-horchata-100">
                    {displayName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-navy-600 dark:text-white/60">
                    {session.durationMinutes ? `${session.durationMinutes}m` : <span className="text-navy-600 dark:text-white/60">—</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone={CATEGORY_TONES[category]} size="md" className="whitespace-nowrap">
                      {CATEGORY_LABELS[category]}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone={SOURCE_TONES[src]} size="md" className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <SourceLogo source={src} />
                      {SOURCE_LABELS[src] ?? src}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <PaginationNav page={page} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}

import { NextResponse } from "next/server";

export const revalidate = 300; // revalidate every 5 minutes

// Only fetch these specific mentoring event type IDs
const MENTORING_EVENT_TYPE_IDS = new Set([22726, 995648, 1195730, 995707, 995711]);

interface CalPayment {
  amount: number;        // in cents
  currency: string;
  success: boolean;
  refunded?: boolean;
}

interface CalBooking {
  id: number;
  title: string;
  start: string;
  end: string;
  status: string;
  eventTypeId?: number;
  eventType?: { id: number; slug?: string };
  attendees?: Array<{ name: string; email: string; absent?: boolean }>;
  payment?: CalPayment[];
}

interface CalBookingsPage {
  data?: CalBooking[];
  pagination?: { hasNextPage?: boolean };
}

// Cal.com API v2 bookings list, version 2024-08-13. Its `status` filter only takes
// upcoming, recurring, past, cancelled or unconfirmed (anything else is a 400), and
// `past` already means confirmed bookings that have ended.
const CAL_BOOKINGS_URL = "https://api.cal.com/v2/bookings";
const CAL_API_VERSION = "2024-08-13";
const PAGE_SIZE = 100;
// Stops a paging bug from looping forever; 20 pages is 2,000 sessions
const MAX_PAGES = 20;

function bookingsUrl(skip: number): string {
  const params = new URLSearchParams({
    status: "past",
    eventTypeIds: [...MENTORING_EVENT_TYPE_IDS].join(","),
    sortStart: "desc",
    take: String(PAGE_SIZE),
    skip: String(skip),
  });
  return `${CAL_BOOKINGS_URL}?${params}`;
}

async function fetchPastBookings(apiKey: string): Promise<CalBooking[]> {
  const bookings: CalBooking[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(bookingsUrl(page * PAGE_SIZE), {
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "cal-api-version": CAL_API_VERSION,
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      // Cal.com says what was wrong with the request in error.message
      const body = await res.json().catch(() => null);
      const detail = body?.error?.message ? ` ${body.error.message}` : "";
      throw new Error(`Cal.com API error: ${res.status}${detail}`);
    }

    const data: CalBookingsPage = await res.json();
    bookings.push(...(data.data ?? []));
    if (!data.pagination?.hasNextPage) break;
  }
  return bookings;
}

// "30-Minute Mentoring Call — Frances Coronel <> Ada Lovelace" -> "30-Minute Mentoring Call",
// so the public response never carries a mentee's full name
function eventName(title: string): string {
  return title.split(/\s+[—–-]\s+|\s+<>\s+/)[0].trim();
}

function obfuscateName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0);
  return `${first} ${lastInitial}.`;
}

function categorizeTitle(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("interview")) return "interview";
  if (t.includes("mentor")) return "mentoring";
  if (t.includes("60") || t.includes("hour") || t.includes("45")) return "chat-long";
  if (t.includes("30")) return "chat-30";
  if (t.includes("15")) return "chat-15";
  return "chat-30";
}

export async function GET() {
  const apiKey = process.env.CAL_COM_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ sessions: [], error: "Cal.com API key not configured" });
  }

  try {
    const bookings = await fetchPastBookings(apiKey);

    const sessions = bookings
      .filter(
        (b) =>
          b.status === "accepted" &&
          b.start &&
          MENTORING_EVENT_TYPE_IDS.has(b.eventType?.id ?? b.eventTypeId ?? -1) &&
          // Skip no-shows: every attendee marked absent
          !(b.attendees?.length && b.attendees.every((a) => a.absent))
      )
      .map((b) => {
        const attendeeName =
          b.attendees?.find((a) => a.email !== process.env.NEXT_PUBLIC_CAL_EMAIL)?.name ??
          b.attendees?.[0]?.name ??
          "Anonymous";

        // Extract cost from cal.com payment (Stripe integration — amount is in cents)
        const successfulPayment = b.payment?.find((p) => p.success && !p.refunded);
        const cost = successfulPayment ? successfulPayment.amount / 100 : undefined;

        // Calculate duration from start/end times
        const durationMinutes = b.start && b.end
          ? Math.round((new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000)
          : undefined;

        return {
          date: b.start.split("T")[0],
          name: obfuscateName(attendeeName),
          type: categorizeTitle(b.title),
          eventTypeName: eventName(b.title),
          // Booking notes are private, so the public feed never includes them
          topic: null,
          source: "cal.com" as const,
          ...(cost !== undefined && { cost }),
          ...(durationMinutes !== undefined && { durationMinutes }),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({ sessions });
  } catch (err) {
    console.error("Cal.com fetch error:", err);
    return NextResponse.json({ sessions: [], error: "Failed to fetch cal.com data" });
  }
}

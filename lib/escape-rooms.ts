import rooms from "@/content/escape-rooms.json";

export type EscapeResult = "escaped" | "so-close" | "unknown";

export interface EscapeRoom {
  name: string;
  venue: string;
  city: string;
  state: string;
  /** Year and month played, as YYYY-MM */
  date: string;
  result: EscapeResult;
  emoji: string;
  note?: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Every room, newest first */
export function getEscapeRooms(): EscapeRoom[] {
  return [...(rooms as EscapeRoom[])].sort((a, b) => b.date.localeCompare(a.date));
}

/** "2025-10" becomes "Oct 2025" */
export function formatRoomDate(date: string): string {
  const [year, month] = date.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

export function getEscapeRoomStats(list: EscapeRoom[] = getEscapeRooms()) {
  const known = list.filter((r) => r.result !== "unknown");
  return {
    rooms: list.length,
    escaped: known.filter((r) => r.result === "escaped").length,
    known: known.length,
    states: new Set(list.map((r) => r.state)).size,
    venues: new Set(list.map((r) => `${r.venue}|${r.city}`)).size,
    firstYear: Math.min(...list.map((r) => Number(r.date.slice(0, 4)))),
  };
}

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
  /** A team photo under /images/escape-rooms/, shown in place of the emoji. Alt text never names anyone but Frances */
  photo?: {
    src: string;
    alt: string;
    /** CSS object-position for the square crop, to keep Frances in frame, e.g. "left" or "30% 50%" */
    position?: string;
    /** How far to zoom in on phones, where the picture is small, e.g. 1.5 */
    zoom?: number;
    /** CSS transform-origin for that zoom, e.g. "40% 90%" */
    origin?: string;
  };
  /** Not an escape room (a game show, say): shown with a Bonus stamp, left out of the stats */
  bonus?: boolean;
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

export function getEscapeRoomStats(all: EscapeRoom[] = getEscapeRooms()) {
  const list = all.filter((r) => !r.bonus);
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

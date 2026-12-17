import { formatRoomDate, type EscapeRoom } from "@/lib/escape-rooms";

const STAMPS: Record<EscapeRoom["result"], string | null> = {
  escaped: "Escaped",
  "so-close": "So close",
  unknown: null,
};

/**
 * One polaroid on the /escape-rooms victory wall: the room's emoji poster,
 * an ESCAPED or SO CLOSE stamp, and where and when it was played.
 * Colors come from semantic tokens only, so the card flips with dark mode.
 */
export function EscapeRoomCard({
  room,
  index = 0,
}: {
  room: EscapeRoom;
  index?: number;
}) {
  const stamp = STAMPS[room.result];
  const tilt =
    index % 2 === 0
      ? "-rotate-[0.5deg] sm:-rotate-2"
      : "rotate-[0.5deg] sm:rotate-[1.5deg]";
  return (
    <li
      className={`flex min-w-0 list-none items-center gap-4 rounded-md border border-line bg-surface-raised p-2 text-ink shadow-[0_8px_20px_rgba(37,49,55,0.18)] dark:shadow-[0_8px_20px_rgba(0,0,0,0.5)] sm:flex-col sm:items-stretch sm:gap-0 sm:p-3 sm:pb-4 ${tilt}`}
    >
      <div className="relative flex aspect-square w-24 min-[400px]:w-28 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-muted text-4xl sm:w-full sm:text-7xl">
        <span aria-hidden="true" className="translate-y-3 sm:translate-y-0">
          {room.emoji}
        </span>
        {stamp && (
          <span className="absolute -right-1 top-1 -rotate-6 sm:-rotate-12 rounded-md border-2 border-brand bg-surface-raised/90 px-1 text-2xs leading-tight font-black uppercase tracking-wide text-brand sm:right-3 sm:top-4 sm:border-[3px] sm:px-2 sm:text-sm">
            {stamp}
          </span>
        )}
      </div>
      <div className="min-w-0 py-1 sm:py-0">
        <h3 className="text-sm font-bold leading-snug [overflow-wrap:anywhere] sm:mt-3 sm:text-base">
          {room.name}
        </h3>
        <p className="text-xs leading-snug text-ink-muted [overflow-wrap:anywhere] sm:text-sm">
          {room.venue}
        </p>
        <p className="text-xs leading-snug text-ink-muted sm:text-sm">
          {room.city}, {room.state} ·{" "}
          <time dateTime={room.date} className="whitespace-nowrap">
            {formatRoomDate(room.date)}
          </time>
        </p>
        {room.note && (
          <p className="mt-1 text-xs italic leading-snug text-ink-muted sm:text-sm">
            {room.note}
          </p>
        )}
      </div>
    </li>
  );
}

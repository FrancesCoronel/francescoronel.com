import type { Metadata } from "next";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { ConnectCTA } from "@/components/sections/connect-cta";
import {
  formatRoomDate,
  getEscapeRoomStats,
  getEscapeRooms,
  type EscapeRoom,
} from "@/lib/escape-rooms";

export const metadata: Metadata = buildMetadata({
  title: "Escape Rooms",
  description:
    "Every escape room Frances Coronel has played since 2017, the rooms she escaped and the ones that got away.",
  path: "/escape-rooms",
});

const STAMPS: Record<EscapeRoom["result"], string | null> = {
  escaped: "Escaped",
  "so-close": "So close",
  unknown: null,
};

function RoomCard({ room, index }: { room: EscapeRoom; index: number }) {
  const stamp = STAMPS[room.result];
  const tilt = index % 2 === 0 ? "-rotate-1 sm:-rotate-2" : "rotate-1 sm:rotate-[1.5deg]";
  return (
    <li
      className={`relative rounded-md bg-white p-2 pb-3 sm:p-3 sm:pb-4 text-navy-900 shadow-[0_8px_20px_rgba(37,49,55,0.18)] ${tilt}`}
    >
      <div
        className="flex aspect-square items-center justify-center rounded-sm bg-horchata-100 text-5xl sm:text-7xl"
        aria-hidden="true"
      >
        {room.emoji}
      </div>
      {stamp && (
        <span className="absolute right-2 top-4 -rotate-12 rounded-md border-2 border-horchata-700 bg-white/90 px-1.5 text-xs sm:right-4 sm:top-6 sm:border-[3px] sm:px-2 sm:text-sm font-black uppercase tracking-wide text-horchata-700">
          {stamp}
        </span>
      )}
      <h3 className="mt-2 text-sm font-bold leading-snug sm:mt-3 sm:text-base">{room.name}</h3>
      <p className="text-xs text-navy-600 sm:text-sm">{room.venue}</p>
      <p className="text-xs text-navy-600 sm:text-sm">
        {room.city}, {room.state} ·{" "}
        <time dateTime={room.date}>{formatRoomDate(room.date)}</time>
      </p>
      {room.note && (
        <p className="mt-1 text-xs italic text-navy-600 sm:text-sm">{room.note}</p>
      )}
    </li>
  );
}

export default function EscapeRoomsPage() {
  const rooms = getEscapeRooms();
  const stats = getEscapeRoomStats(rooms);
  const statTiles = [
    { value: stats.rooms, label: "rooms played" },
    { value: `${stats.escaped} of ${stats.known}`, label: "escaped, where I know" },
    { value: stats.states, label: "states" },
    { value: stats.firstYear, label: "first room" },
  ];

  return (
    <>
      <PageHeader
        label="Just For Fun"
        heading="Escape Rooms 🔐"
        description="Puzzles, a ticking clock and a locked door: some of my favorite hours. This is every room I've played, and I keep adding to it."
      >
        <dl className="mt-8 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
          {statTiles.map((tile) => (
            <div
              key={tile.label}
              className="flex flex-col rounded-2xl border border-line bg-surface-raised p-4"
            >
              <dt className="text-sm text-ink-muted">{tile.label}</dt>
              <dd className="order-first text-2xl font-black text-brand">
                {tile.value}
              </dd>
            </div>
          ))}
        </dl>
      </PageHeader>

      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Victory Wall" title="Every Room 🧩" />
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
            {rooms.map((room, i) => (
              <RoomCard key={`${room.name}-${room.date}`} room={room} index={i} />
            ))}
          </ul>
        </div>
      </section>

      <ConnectCTA />
    </>
  );
}

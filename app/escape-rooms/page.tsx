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
  const tilt =
    index % 2 === 0
      ? "-rotate-[0.5deg] sm:-rotate-2"
      : "rotate-[0.5deg] sm:rotate-[1.5deg]";
  return (
    <li
      className={`flex min-w-0 flex-col rounded-md bg-white p-2 pb-3 text-navy-900 shadow-[0_8px_20px_rgba(37,49,55,0.18)] sm:p-3 sm:pb-4 ${tilt}`}
    >
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-sm bg-horchata-100 text-[clamp(2.5rem,14vw,4.5rem)]">
        <span aria-hidden="true">{room.emoji}</span>
        {stamp && (
          <span className="absolute right-1.5 top-2 -rotate-12 rounded-md border-2 border-horchata-700 bg-white/90 px-1 text-[0.625rem] font-black uppercase tracking-wide text-horchata-700 sm:right-3 sm:top-4 sm:border-[3px] sm:px-2 sm:text-sm">
            {stamp}
          </span>
        )}
      </div>
      <h3 className="mt-2 text-[0.8125rem] font-bold leading-snug [overflow-wrap:anywhere] min-[400px]:text-sm sm:mt-3 sm:text-base">
        {room.name}
      </h3>
      <p className="text-xs leading-snug text-navy-600 [overflow-wrap:anywhere] sm:text-sm">
        {room.venue}
      </p>
      <p className="text-xs leading-snug text-navy-600 sm:text-sm">
        {room.city}, {room.state} ·{" "}
        <time dateTime={room.date} className="whitespace-nowrap">
          {formatRoomDate(room.date)}
        </time>
      </p>
      {room.note && (
        <p className="mt-1 text-xs italic leading-snug text-navy-600 sm:text-sm">{room.note}</p>
      )}
    </li>
  );
}

export default function EscapeRoomsPage() {
  const rooms = getEscapeRooms();
  const stats = getEscapeRoomStats(rooms);
  const statTiles = [
    { value: stats.rooms, label: "rooms played" },
    { value: stats.escaped, label: "rooms escaped" },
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
          <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-5 min-[400px]:gap-x-4 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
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

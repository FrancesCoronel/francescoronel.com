import type { Metadata } from "next";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { EscapeRoomCard } from "@/components/ui/escape-room-card";
import { getEscapeRoomStats, getEscapeRooms } from "@/lib/escape-rooms";

export const metadata: Metadata = buildMetadata({
  title: "Escape Rooms",
  description:
    "Every escape room Frances Coronel has played since 2017, the rooms she escaped and the ones that got away.",
  path: "/escape-rooms",
});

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
          <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
            {rooms.map((room, i) => (
              <EscapeRoomCard key={`${room.name}-${room.date}`} room={room} index={i} />
            ))}
          </ul>
        </div>
      </section>

      <ConnectCTA />
    </>
  );
}

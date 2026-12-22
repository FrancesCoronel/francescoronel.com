import Image from "next/image";
import type { CSSProperties } from "react";
import { formatRoomDate, type EscapeRoom } from "@/lib/escape-rooms";
import styles from "./escape-room-card.module.css";

const STAMPS: Record<EscapeRoom["result"], string | null> = {
  escaped: "Escaped",
  "so-close": "So close",
  unknown: null,
};

/**
 * One polaroid on the /escape-rooms victory wall: the team photo (or the
 * room's emoji poster), an ESCAPED, SO CLOSE or BONUS stamp, and where and
 * when it was played.
 * Colors come from semantic tokens only, so the card flips with dark mode.
 */
export function EscapeRoomCard({
  room,
  index = 0,
}: {
  room: EscapeRoom;
  index?: number;
}) {
  const stamp = room.bonus ? "Bonus" : STAMPS[room.result];
  const tilt = index % 2 === 0 ? styles.even : styles.odd;
  return (
    <li
      className={`${styles.card} ${tilt} rounded-md border border-line bg-surface-raised text-ink`}
    >
      <div className={`${styles.poster} rounded-sm bg-surface-muted`}>
        {room.photo ? (
          <Image
            src={room.photo.src}
            alt={room.photo.alt}
            fill
            sizes="(min-width: 80rem) 280px, (min-width: 40rem) 45vw, 224px"
            className={`object-cover ${room.photo.zoom ? styles.zoomed : ""}`}
            style={
              {
                objectPosition: room.photo.position,
                "--zoom": room.photo.zoom,
                "--origin": room.photo.origin,
              } as CSSProperties
            }
          />
        ) : (
          <span aria-hidden="true" className={styles.emoji}>
            {room.emoji}
          </span>
        )}
        {stamp && (
          <span className={`${styles.stamp} rounded-md text-2xs font-black uppercase tracking-wide text-brand sm:text-sm`}>
            {stamp}
          </span>
        )}
      </div>
      <div className={styles.text}>
        <h3 className="text-sm font-bold leading-snug sm:text-base">
          {room.name}
        </h3>
        <p className="text-xs leading-snug text-ink-muted sm:text-sm">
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

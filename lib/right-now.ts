/**
 * The "right now" chips on the homepage and /now. Edit RIGHT_NOW when life
 * changes; the time and pup chips work themselves out from Frances's clock.
 */

export type NowChip = { emoji: string; text: string };

export const HOME_TIME_ZONE = "America/Los_Angeles";
export const HOME_PLACE = "the Bay Area";

/** Things Frances is up to outside work. Keep each one short. */
export const RIGHT_NOW: NowChip[] = [
  { emoji: "🍊", text: "Growing two navel orange trees" },
  { emoji: "🤿", text: "Working toward PADI Divemaster" },
];

/** Hour (0 to 23) and clock time in Frances's time zone. */
export function homeClock(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: HOME_TIME_ZONE,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: HOME_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return { hour: get("hour"), time };
}

/** Daytime in Frances's sky, sunset included: the sun is up from SUNRISE_HOUR until SUNSET_HOUR. */
export const SUNRISE_HOUR = 6;
export const SUNSET_HOUR = 20;
export const isDaytime = (hours: number) => hours >= SUNRISE_HOUR && hours < SUNSET_HOUR;

export function timeChip(date: Date): NowChip {
  const { hour, time } = homeClock(date);
  const emoji = !isDaytime(hour) ? "🌙" : hour < 17 ? "☀️" : "🌇";
  return { emoji, text: `${time} in ${HOME_PLACE}` };
}

/** What Luna and Sueño are most likely doing at this hour. */
export function pupChip(date: Date): NowChip {
  const { hour } = homeClock(date);
  const text =
    hour < 6 ? "are asleep" :
    hour < 9 ? "want breakfast" :
    hour < 12 ? "are supervising me" :
    hour < 17 ? "are napping in the sun" :
    hour < 19 ? "want dinner" :
    hour < 22 ? "are on the couch" :
    "are asleep";
  return { emoji: "🐕", text: `Luna and Sueño ${text}` };
}

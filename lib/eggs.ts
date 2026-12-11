/** Shared bits for the Easter eggs, kept out of the components so buttons stay tiny. */

export type Egg = "corgis" | "peru" | "emoji";
export type EggDetail = { egg: Egg; trigger: string };

/** Window event that starts an egg from anywhere (the footer credit, the hero wave and flag). */
export const EGG_EVENT = "easter-egg";

export function triggerEgg(egg: Egg, trigger: string) {
  window.dispatchEvent(new CustomEvent<EggDetail>(EGG_EVENT, { detail: { egg, trigger } }));
}

/** The illustrated portrait of the pups, and who drew it. */
export const CORGI_ART = {
  src: "/images/assets/luna-and-sueno.webp",
  width: 639,
  height: 640,
  credit: "@alyssamariag",
};

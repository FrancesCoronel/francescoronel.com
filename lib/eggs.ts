/** Shared bits for the Easter eggs, kept out of the components so buttons stay tiny. */

export type Egg = "peru";
export type EggDetail = { egg: Egg; trigger: string };

/** Window event that starts an egg from anywhere (the hero flag). */
export const EGG_EVENT = "easter-egg";

export function triggerEgg(egg: Egg, trigger: string) {
  window.dispatchEvent(new CustomEvent<EggDetail>(EGG_EVENT, { detail: { egg, trigger } }));
}

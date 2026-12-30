import type { HookId } from "./data";

/** Lengths of the composed files in public/videos, used until the browser reports its own. */
export const VIDEO_SECONDS: Record<HookId, number> = { a: 6.5, b: 6.625, c: 5.208 };

/** Length of each raw MAGI-2 clip. Beyond this, the video holds its last frame. */
export const CLIP_SECONDS = 5.2;

/** Shorter than this is encoder rounding, not a visible hold. */
const MIN_HOLD_SECONDS = 0.1;

export function heldFrom(duration: number): number | null {
  return duration - CLIP_SECONDS > MIN_HOLD_SECONDS ? CLIP_SECONDS : null;
}

export const videoUrl = (id: HookId) => `${import.meta.env.BASE_URL}videos/${id}.mp4`;
export const posterUrl = (id: HookId) => `${import.meta.env.BASE_URL}posters/${id}.jpg`;

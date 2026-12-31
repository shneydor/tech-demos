import { PAUSE_SEC } from "./analyze";

/** Fewer arrivals than this says nothing useful about pauses. */
const MIN_ARRIVALS = 4;

/**
 * Joins finished speech phrases. Browsers usually return no punctuation, so each
 * phrase break is written as a period for the speaker to check.
 */
export function joinPhrases(phrases: string[]): string {
  return dropGrowingRepeats(phrases.map((p) => p.trim()).filter(Boolean))
    .map((p) => p[0].toUpperCase() + p.slice(1) + (/[.!?…,]$/.test(p) ? "" : "."))
    .join(" ");
}

/** Some mobile browsers report "sales", then "sales are", then "sales are down" as separate phrases. */
function dropGrowingRepeats(phrases: string[]): string[] {
  return phrases.filter((phrase, i) => !phrases[i + 1]?.toLowerCase().startsWith(`${phrase.toLowerCase()} `));
}

/** Gaps between word arrivals (in seconds), or undefined when there is too little timing. */
export function pausesFrom(arrivals: number[]): number[] | undefined {
  if (arrivals.length < MIN_ARRIVALS) return undefined;
  const gaps: number[] = [];
  for (let i = 1; i < arrivals.length; i++) {
    const gap = arrivals[i] - arrivals[i - 1];
    if (gap >= PAUSE_SEC) gaps.push(Math.round(gap * 10) / 10);
  }
  return gaps;
}

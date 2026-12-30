import type { Hook, HookId, Scores } from "./data";

export type Metric = Exclude<keyof Scores, "peak_second" | "peak_frame_index" | "peak_score">;

export const METRICS: { key: Metric; label: string }[] = [
  { key: "overall_score", label: "Overall" },
  { key: "hook_score", label: "Hook" },
  { key: "viral_potential", label: "Viral potential" },
  { key: "brain_engagement", label: "Brain engagement" },
  { key: "sustain", label: "Sustain" },
];

export type Ranked = { id: HookId; value: number; rank: number };

/** Best first. Equal values share a rank, so a tie never hides behind list order. */
export function rank(
  entries: { id: HookId; value: number }[],
  lowerIsBetter = false,
): Ranked[] {
  const sorted = [...entries].sort((x, y) =>
    lowerIsBetter ? x.value - y.value : y.value - x.value,
  );
  return sorted.map((entry) => ({
    ...entry,
    rank: sorted.findIndex((other) => other.value === entry.value) + 1,
  }));
}

export function rankByMetric(hooks: Hook[], metric: Metric): Ranked[] {
  return rank(hooks.map((h) => ({ id: h.id, value: h.virality_predictor.scores[metric] })));
}

export function rankByRegion(hooks: Hook[], title: string): Ranked[] {
  const regions = hooks.map((hook) => {
    const region = hook.virality_predictor.regions.find((r) => r.title === title);
    if (!region) throw new Error(`Hook ${hook.id} has no region "${title}"`);
    return { id: hook.id, value: region.mean_score, lower: region.lower_better };
  });
  return rank(
    regions.map(({ id, value }) => ({ id, value })),
    regions[0].lower,
  );
}

export function isBest(ranked: Ranked[], id: HookId): boolean {
  return ranked.some((entry) => entry.id === id && entry.rank === 1);
}

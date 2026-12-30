import raw from "../data/hook-lab-video.json";

export type HookId = "a" | "b" | "c";

export type Scores = {
  overall_score: number;
  brain_engagement: number;
  hook_score: number;
  viral_potential: number;
  sustain: number;
  peak_second: number;
  peak_frame_index: number;
  peak_score: number;
};

export type Region = {
  title: string;
  mean_score: number;
  peak_second: number;
  lower_better: boolean;
};

export type Hook = {
  id: HookId;
  text: string;
  style: string;
  template_number: number;
  template: string;
  visual: string;
  video_model: string;
  voiceover_note: string;
  virality_predictor: {
    scores: Scores;
    global_scores_by_frame: number[];
    captions_by_frame: string[];
    regions: Region[];
    disclaimer: string;
  };
};

export type HookLabData = {
  post_idea: string;
  hooks: Hook[];
  video_analysis: { tool: string; question: string; answer_verbatim: string };
  winner: {
    summary: string;
    virality_predictor: { winner: HookId; basis: string; reasoning: string };
    video_analysis: { winner: HookId; runner_up: HookId; reasoning_verbatim: string };
    note: string;
  };
  credits: {
    before: number;
    after: number;
    used: number;
    budget: number;
    breakdown: { item: string; credits: number; note?: string }[];
  };
  issues: string[];
};

const HOOK_IDS: HookId[] = ["a", "b", "c"];
const SCORE_KEYS = [
  "overall_score",
  "brain_engagement",
  "hook_score",
  "viral_potential",
  "sustain",
] as const;

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`hook-lab-video.json: ${message}`);
}

/** Rejects data the page would otherwise draw wrongly, such as a score with no caption. */
export function parseHookLabData(input: unknown): HookLabData {
  const data = input as HookLabData;
  check(data && typeof data === "object", "expected an object");
  check(typeof data.post_idea === "string" && data.post_idea, "post_idea is missing");
  check(Array.isArray(data.hooks), "hooks is missing");
  check(
    data.hooks.map((hook) => hook.id).join() === HOOK_IDS.join(),
    "hooks must be a, b, c in order",
  );

  for (const hook of data.hooks) {
    const predictor = hook.virality_predictor;
    check(hook.text && hook.style && hook.template, `hook ${hook.id} is missing text`);
    check(Number.isInteger(hook.template_number), `hook ${hook.id} has no template number`);
    for (const key of SCORE_KEYS) {
      const value = predictor.scores[key];
      check(value >= 0 && value <= 100, `hook ${hook.id} ${key} is not 0 to 100`);
    }
    check(predictor.global_scores_by_frame.length > 1, `hook ${hook.id} needs frame scores`);
    check(
      predictor.global_scores_by_frame.length === predictor.captions_by_frame.length,
      `hook ${hook.id} has a different number of scores and captions`,
    );
    check(predictor.regions.length > 0, `hook ${hook.id} has no regions`);
  }

  check(data.video_analysis?.answer_verbatim, "video_analysis answer is missing");
  check(HOOK_IDS.includes(data.winner?.virality_predictor.winner), "predictor winner is missing");
  check(HOOK_IDS.includes(data.winner?.video_analysis.winner), "analysis winner is missing");
  check(Array.isArray(data.credits?.breakdown), "credits breakdown is missing");
  check(Array.isArray(data.issues), "issues is missing");
  return data;
}

export const hookLab = parseHookLabData(raw);

export function hookById(id: HookId): Hook {
  return hookLab.hooks.find((hook) => hook.id === id)!;
}

/** "t=2s — you ever noticed how" becomes "you ever noticed how"; "t=0s" becomes "". */
export function captionText(caption: string): string {
  return caption.replace(/^t=\d+s(?:\s*—\s*)?/, "");
}

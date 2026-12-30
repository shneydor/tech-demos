import { describe, expect, test } from "bun:test";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import raw from "../src/data/hook-lab-video.json";
import { captionText, hookById, hookLab, parseHookLabData } from "../src/lib/data";

const copy = () => structuredClone(raw) as any;

describe("supplied data", () => {
  test("loads three hooks in order with their templates", () => {
    expect(hookLab.hooks.map((h) => [h.id, h.template_number])).toEqual([
      ["a", 326],
      ["b", 92],
      ["c", 300],
    ]);
    expect(hookById("b").style).toBe("Contrarian & Unpopular Takes");
  });

  test("has one caption per score, and the stated peak is the real peak", () => {
    for (const hook of hookLab.hooks) {
      const { global_scores_by_frame: frames, captions_by_frame, scores } = hook.virality_predictor;
      expect(captions_by_frame).toHaveLength(frames.length);
      captions_by_frame.forEach((caption, i) => expect(caption).toStartWith(`t=${i}s`));
      expect(Math.max(...frames)).toBe(scores.peak_score);
      expect(frames.indexOf(scores.peak_score)).toBe(scores.peak_second);
    }
  });

  test("marks only Default Mode as lower is better", () => {
    for (const hook of hookLab.hooks) {
      const lower = hook.virality_predictor.regions.filter((r) => r.lower_better);
      expect(lower.map((r) => r.title)).toEqual(["Default Mode"]);
    }
  });

  test("credits add up to 38.85", () => {
    const { before, after, used, breakdown } = hookLab.credits;
    expect(used).toBe(38.85);
    expect(before - after).toBeCloseTo(used, 6);
    expect(breakdown.reduce((sum, row) => sum + row.credits, 0)).toBeCloseTo(used, 6);
  });

  test("the quoted verdict appears in the verbatim answer", () => {
    expect(hookLab.video_analysis.answer_verbatim).toContain(
      hookLab.winner.video_analysis.reasoning_verbatim,
    );
  });
});

describe("parseHookLabData", () => {
  test("rejects a missing hook", () => {
    const data = copy();
    data.hooks.pop();
    expect(() => parseHookLabData(data)).toThrow("a, b, c in order");
  });

  test("rejects scores without matching captions", () => {
    const data = copy();
    data.hooks[0].virality_predictor.captions_by_frame.pop();
    expect(() => parseHookLabData(data)).toThrow("different number of scores and captions");
  });

  test("rejects a score outside 0 to 100", () => {
    const data = copy();
    data.hooks[2].virality_predictor.scores.hook_score = 340;
    expect(() => parseHookLabData(data)).toThrow("hook_score");
  });
});

test("captionText drops the timestamp", () => {
  expect(captionText("t=2s — you ever noticed how")).toBe("you ever noticed how");
  expect(captionText("t=0s")).toBe("");
});

test("each hook has a video under 3 MB and a poster", () => {
  const dir = join(import.meta.dir, "../public");
  for (const { id } of hookLab.hooks) {
    expect(statSync(join(dir, `videos/${id}.mp4`)).size).toBeLessThan(3_000_000);
    expect(existsSync(join(dir, `posters/${id}.jpg`))).toBe(true);
  }
});

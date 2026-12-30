import { describe, expect, test } from "bun:test";
import { hookLab } from "../src/lib/data";
import { isBest, METRICS, rank, rankByMetric, rankByRegion } from "../src/lib/ranking";

const order = (ranked: { id: string }[]) => ranked.map((r) => r.id).join("");

describe("ranking the real scores", () => {
  test.each([
    ["overall_score", "cab"],
    ["hook_score", "cab"],
    ["viral_potential", "cab"],
    ["brain_engagement", "cab"],
    ["sustain", "cba"],
  ] as const)("%s ranks %s", (metric, expected) => {
    expect(order(rankByMetric(hookLab.hooks, metric))).toBe(expected);
  });

  test("the predictor's top hook matches the supplied winner on every metric", () => {
    for (const { key } of METRICS) {
      expect(isBest(rankByMetric(hookLab.hooks, key), hookLab.winner.virality_predictor.winner)).toBe(
        true,
      );
    }
  });

  test("the two tools pick different hooks", () => {
    expect(hookLab.winner.virality_predictor.winner).toBe("c");
    expect(hookLab.winner.video_analysis.winner).toBe("b");
  });

  test("Default Mode ranks the lowest value first", () => {
    expect(order(rankByRegion(hookLab.hooks, "Default Mode"))).toBe("cab");
    expect(order(rankByRegion(hookLab.hooks, "Visual Cortex"))).toBe("cba");
  });

  test("an unknown region throws", () => {
    expect(() => rankByRegion(hookLab.hooks, "Nope")).toThrow("Nope");
  });
});

test("ties share a rank and the next rank is skipped", () => {
  const ranked = rank([
    { id: "a", value: 5 },
    { id: "b", value: 9 },
    { id: "c", value: 9 },
  ]);
  expect(ranked.map((r) => r.rank)).toEqual([1, 1, 3]);
  expect(isBest(ranked, "b") && isBest(ranked, "c")).toBe(true);
});

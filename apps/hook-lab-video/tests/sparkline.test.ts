import { describe, expect, test } from "bun:test";
import { hookLab } from "../src/lib/data";
import { heldFrom, VIDEO_SECONDS } from "../src/lib/media";
import {
  frameAtTime,
  linePath,
  lineValueAtTime,
  SCORE_RANGE,
  scoreToY,
  timeToX,
  xToTime,
} from "../src/lib/sparkline";

const box = { width: 300, height: 100, top: 10, bottom: 10 };

describe("time to x", () => {
  test("maps the ends and the middle", () => {
    expect(timeToX(0, 6.5, 300)).toBe(0);
    expect(timeToX(3.25, 6.5, 300)).toBe(150);
    expect(timeToX(6.5, 6.5, 300)).toBe(300);
  });

  test("clamps, and survives a duration that is not known yet", () => {
    expect(timeToX(-1, 6.5, 300)).toBe(0);
    expect(timeToX(99, 6.5, 300)).toBe(300);
    expect(timeToX(1, Number.NaN, 300)).toBe(0);
    expect(xToTime(-20, 6.5, 300)).toBe(0);
    expect(xToTime(400, 6.5, 300)).toBe(6.5);
    expect(xToTime(10, 6.5, 0)).toBe(0);
  });

  test("round trips", () => {
    for (const t of [0, 0.4, 2, 5.99]) expect(xToTime(timeToX(t, 6.625, 311), 6.625, 311)).toBeCloseTo(t, 9);
  });
});

describe("time to sample", () => {
  test("each sample covers its own second", () => {
    expect([0, 0.99, 1, 2.5, 6].map((t) => frameAtTime(t, 7))).toEqual([0, 0, 1, 2, 6]);
  });

  test("the last sample holds until each real video ends", () => {
    for (const hook of hookLab.hooks) {
      const count = hook.virality_predictor.global_scores_by_frame.length;
      const duration = VIDEO_SECONDS[hook.id];
      expect(count - 1).toBeLessThanOrEqual(duration);
      expect(frameAtTime(duration, count)).toBe(count - 1);
    }
  });
});

describe("line", () => {
  test("passes through every sample and flattens after the last", () => {
    expect(lineValueAtTime([0.3, 0.5], 0)).toBe(0.3);
    expect(lineValueAtTime([0.3, 0.5], 0.5)).toBeCloseTo(0.4, 9);
    expect(lineValueAtTime([0.3, 0.5], 8)).toBe(0.5);
  });

  test("higher scores sit higher, and all real scores fit the shared scale", () => {
    expect(scoreToY(SCORE_RANGE.max, box)).toBe(10);
    expect(scoreToY(SCORE_RANGE.min, box)).toBe(90);
    for (const score of hookLab.hooks.flatMap((h) => h.virality_predictor.global_scores_by_frame)) {
      expect(score).toBeGreaterThanOrEqual(SCORE_RANGE.min);
      expect(score).toBeLessThanOrEqual(SCORE_RANGE.max);
    }
  });

  test("path places one point per second", () => {
    expect(linePath([0.3, 0.5, 0.4], 3, box)).toBe("M0.00 90.00 L100.00 10.00 L200.00 50.00");
  });
});

test("only a and b hold their last frame", () => {
  expect(heldFrom(VIDEO_SECONDS.a)).toBe(5.2);
  expect(heldFrom(VIDEO_SECONDS.b)).toBe(5.2);
  expect(heldFrom(VIDEO_SECONDS.c)).toBeNull();
});

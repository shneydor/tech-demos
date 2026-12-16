import { describe, expect, test } from "bun:test";
import { rounds, runMeta } from "./run.ts";
import {
  BAR,
  DIMENSIONS,
  barMet,
  calibrate,
  medianScores,
  needsAnotherCritic,
  scoresByDimension,
  stopAllowsShip,
} from "../lib/score.ts";

describe("harbor ledger", () => {
  test("logs four rounds with fresh critics, a zero offset, and a failed stop", () => {
    expect(rounds).toHaveLength(4);
    expect(runMeta.calibrationOffset).toBe(0);
    expect(runMeta.scoreKind).toBe("fresh-critics");
    expect(runMeta.cappedJob).toBe(true);
    expect(runMeta.stillsApproved).toBe(false);
    expect(runMeta.finalChecked).toBe(false);

    for (const round of rounds) {
      expect(round.critics.length).toBeGreaterThanOrEqual(2);
      const columns = Object.values(scoresByDimension(round.critics));
      if (needsAnotherCritic(columns)) {
        expect(round.critics.length).toBeGreaterThanOrEqual(3);
      }
      for (const critic of round.critics) {
        expect(critic.gaps).toHaveLength(3);
        for (const dimension of DIMENSIONS) {
          expect(critic.scores[dimension]).toBeGreaterThanOrEqual(0);
          expect(critic.scores[dimension]).toBeLessThanOrEqual(100);
        }
      }
    }

    const last = rounds[3]!;
    const median = medianScores(last.critics);
    const calibrated = {
      composition: calibrate(median.composition, runMeta.calibrationOffset),
      light: calibrate(median.light, runMeta.calibrationOffset),
      color: calibrate(median.color, runMeta.calibrationOffset),
      materials: calibrate(median.materials, runMeta.calibrationOffset),
      detail: calibrate(median.detail, runMeta.calibrationOffset),
    };
    expect(calibrated.light).toBe(99.5);
    expect(calibrated.light).toBeLessThan(BAR);
    expect(barMet(calibrated)).toBe(false);
    expect(
      stopAllowsShip({
        calibrated,
        cappedJob: true,
        floorReached: false,
        stillsApproved: false,
        finalChecked: false,
      }),
    ).toBe(false);
  });

  test("the median ignores the builder's own score", () => {
    const round = rounds[0]!;
    const median = medianScores(round.critics);
    expect(median.detail).toBe(9);
    expect(round.own.detail).toBe(8);
    expect(median.detail).not.toBe(round.own.detail);
  });
});

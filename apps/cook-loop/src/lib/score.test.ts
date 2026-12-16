import { describe, expect, test } from "bun:test";
import {
  BAR,
  calibrate,
  median,
  needsAnotherCritic,
  spread,
  stopAllowsShip,
} from "./score.ts";

const low = {
  composition: 70,
  light: 60,
  color: 55,
  materials: 50,
  detail: 40,
};

const high = {
  composition: 99.9,
  light: 99.9,
  color: 99.9,
  materials: 99.9,
  detail: 99.9,
};

describe("critic median and calibration", () => {
  test("uses the middle value, and the mean of the two middle values when the count is even", () => {
    expect(median([90, 80])).toBe(85);
    expect(median([70, 90, 80])).toBe(80);
  });

  test("adds the signed calibration offset", () => {
    expect(calibrate(90, 0)).toBe(90);
    expect(calibrate(90, -25)).toBe(65);
  });

  test("asks for another critic only when a dimension differs by more than 10", () => {
    expect(spread([80, 90])).toBe(10);
    expect(needsAnotherCritic([[80, 90]])).toBe(false);
    expect(needsAnotherCritic([[80, 90.1]])).toBe(true);
    expect(needsAnotherCritic([[80, 88], [40, 70]])).toBe(true);
  });
});

describe("stop check", () => {
  test("keeps the published bar", () => {
    expect(BAR).toBe(99.9);
  });

  test("a capped run still needs the bar, approval, and a checked final file", () => {
    expect(
      stopAllowsShip({
        calibrated: low,
        cappedJob: true,
        floorReached: false,
        stillsApproved: true,
        finalChecked: true,
      }),
    ).toBe(false);
    expect(
      stopAllowsShip({
        calibrated: high,
        cappedJob: true,
        floorReached: false,
        stillsApproved: false,
        finalChecked: false,
      }),
    ).toBe(false);
  });

  test("a capped job has no floor, so a met bar can ship once the stills are approved and the file is checked", () => {
    expect(
      stopAllowsShip({
        calibrated: high,
        cappedJob: true,
        floorReached: false,
        stillsApproved: true,
        finalChecked: true,
      }),
    ).toBe(true);
  });

  test("an uncapped run waits for the floor even when the bar is met", () => {
    expect(
      stopAllowsShip({
        calibrated: high,
        cappedJob: false,
        floorReached: false,
        stillsApproved: true,
        finalChecked: true,
      }),
    ).toBe(false);
  });
});

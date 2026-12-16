import { describe, expect, test } from "bun:test";
import { angleAt } from "./geometry";
import { projectGhost } from "./ghost";
import { gradeAngle } from "./quality";
import { createRepState, stepRep, type PressDepth } from "./reps";
import { createSpeed, powerWatts, pxPerMeter, stepSpeed } from "./speed";

function runPress(elbows: number[], depth: PressDepth = "shoulders", wristsAbove = true) {
  let state = createRepState();
  for (const elbow of elbows) {
    state = stepRep(state, {
      exercise: "press",
      depth,
      elbow,
      knee: null,
      wristsAbove,
      dt: 0.2,
      discontinuity: false,
    }).state;
  }
  return state;
}

describe("angles and grades", () => {
  test("a right angle is 90 degrees", () => {
    const angle = angleAt({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 });
    expect(angle).toBeCloseTo(90, 5);
  });

  test("a straight arm is 180 degrees", () => {
    const angle = angleAt({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 0, y: -1 });
    expect(angle).toBeCloseTo(180, 5);
  });

  test("grades use an illustrative band with slack", () => {
    expect(gradeAngle(170, 160, 180, 14)).toBe("good");
    expect(gradeAngle(150, 160, 180, 14)).toBe("fair");
    expect(gradeAngle(100, 160, 180, 14)).toBe("off");
    expect(gradeAngle(null, 160, 180, 14)).toBe("dim");
  });
});

describe("overhead press reps", () => {
  test("counts one rep from the bottom to lockout and ignores a held lockout", () => {
    const state = runPress([100, 100, 130, 145, 158, 168, 170, 172]);
    expect(state.reps).toBe(1);
    expect(state.phase).toBe("lockout");
  });

  test("counts a second rep only after returning to the bottom", () => {
    const state = runPress([100, 158, 168, 120, 90, 140, 158, 170]);
    expect(state.reps).toBe(2);
  });

  test("full range does not count a press that only reaches shoulder depth", () => {
    expect(runPress([100, 100, 158, 170], "full").reps).toBe(0);
    expect(runPress([70, 70, 158, 170], "full").reps).toBe(1);
  });

  test("does not count a straight elbow when the hands stay below the shoulders", () => {
    expect(runPress([90, 150, 170, 175], "shoulders", false).reps).toBe(0);
  });

  test("a jumped angle resets the phase without adding a rep", () => {
    let state = createRepState();
    for (const elbow of [90, 90, 150]) {
      state = stepRep(state, {
        exercise: "press",
        depth: "shoulders",
        elbow,
        knee: null,
        wristsAbove: true,
        dt: 0.2,
        discontinuity: false,
      }).state;
    }
    const jumped = stepRep(state, {
      exercise: "press",
      depth: "shoulders",
      elbow: 70,
      knee: null,
      wristsAbove: false,
      dt: 0.2,
      discontinuity: true,
    });
    expect(jumped.counted).toBe(false);
    expect(jumped.state.reps).toBe(0);
    expect(jumped.state.phase).toBe("searching");
  });
});

describe("squat reps", () => {
  test("counts one rep from depth back to standing", () => {
    let state = createRepState();
    for (const knee of [170, 170, 100, 90, 150, 165, 172]) {
      state = stepRep(state, {
        exercise: "squat",
        depth: "shoulders",
        elbow: null,
        knee,
        wristsAbove: false,
        dt: 0.2,
        discontinuity: false,
      }).state;
    }
    expect(state.reps).toBe(1);
    expect(state.phase).toBe("lockout");
  });
});

describe("speed", () => {
  test("upward image motion is a positive speed", () => {
    const first = stepSpeed(createSpeed(), { yPx: 200, pxPerMeter: 200, dt: 0.2, resetPeak: false });
    const second = stepSpeed(first.state, { yPx: 180, pxPerMeter: 200, dt: 0.2, resetPeak: false });
    expect(second.upMps).toBeGreaterThan(0);
    expect(powerWatts(second.upMps, 10)).toBeGreaterThan(0);
    expect(powerWatts(second.upMps, 0)).toBe(0);
  });

  test("scale uses stature and the wider body segment", () => {
    const fromShoulders = pxPerMeter(100, 0, 170);
    expect(fromShoulders).toBeCloseTo(100 / (1.7 * 0.22), 5);
    const fromTorso = pxPerMeter(100, 400, 170);
    expect(fromTorso).toBe(400 / (1.7 * 0.3));
  });
});

describe("ghost", () => {
  test("a lockout wrist sits above the hips on the canvas", () => {
    const wrist = projectGhost({ x: 0.3, y: 3 }, { x: 100, y: 200 }, 40, 1, "front");
    expect(wrist.y).toBeLessThan(200);
    expect(wrist.x).toBeGreaterThan(100);
  });
});

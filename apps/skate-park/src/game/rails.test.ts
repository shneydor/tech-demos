import { describe, expect, test } from "bun:test";
import { RAILS, type Rail } from "./park";
import { contactOnRail, findSnap, railDirection, railLength, railPoint, SNAP } from "./rails";

const flat: Rail = { id: "t", name: "Test", style: "round", a: { x: 0, y: 0.5, z: 0 }, b: { x: 0, y: 0.5, z: 10 } };
const down: Rail = { id: "d", name: "Down", style: "round", a: { x: 4, y: 2, z: 0 }, b: { x: 4, y: 0, z: 4 } };
const forward = { x: 0, y: -1, z: 8 };

describe("rail geometry", () => {
  test("projects a point onto the rail", () => {
    const c = contactOnRail(flat, { x: 0.4, y: 0.8, z: 3 });
    expect(c?.s).toBeCloseTo(3);
    expect(c?.lateral).toBeCloseTo(0.4);
    expect(c?.dy).toBeCloseTo(0.3);
  });

  test("measures height against a sloped rail at the closest point", () => {
    const c = contactOnRail(down, { x: 4, y: 1.25, z: 2 });
    expect(c?.point.y).toBeCloseTo(1);
    expect(c?.dy).toBeCloseTo(0.25);
    expect(c?.s).toBeCloseTo(railLength(down) / 2);
  });

  test("ignores points past either end", () => {
    expect(contactOnRail(flat, { x: 0, y: 0.5, z: -0.1 })).toBeNull();
    expect(contactOnRail(flat, { x: 0, y: 0.5, z: 10.1 })).toBeNull();
  });

  test("walking the direction from a reaches b", () => {
    for (const rail of RAILS) {
      const end = railPoint(rail, railLength(rail));
      expect(end.x).toBeCloseTo(rail.b.x);
      expect(end.y).toBeCloseTo(rail.b.y);
      expect(end.z).toBeCloseTo(rail.b.z);
      const d = railDirection(rail);
      expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1);
    }
  });
});

describe("findSnap", () => {
  const at = (x: number, y: number, z = 3) => ({ x, y, z });

  test("locks on when close and falling", () => {
    expect(findSnap([flat], at(0.6, 0.7), forward, { assist: false })?.rail.id).toBe("t");
  });

  test("does not lock while still rising", () => {
    expect(findSnap([flat], at(0, 0.6), { x: 0, y: SNAP.maxRise + 0.1, z: 8 }, { assist: false })).toBeNull();
  });

  test("holding grind reaches further to the side", () => {
    expect(findSnap([flat], at(1.2, 0.6), forward, { assist: false })).toBeNull();
    expect(findSnap([flat], at(1.2, 0.6), forward, { assist: true })?.lateral).toBeCloseTo(1.2);
  });

  test("ignores a skater crossing the rail or barely moving", () => {
    expect(findSnap([flat], at(0, 0.6), { x: 8, y: -1, z: 1 }, { assist: true })).toBeNull();
    expect(findSnap([flat], at(0, 0.6), { x: 0, y: -1, z: 1 }, { assist: true })).toBeNull();
  });

  test("ignores a rail that is too far above or below", () => {
    expect(findSnap([flat], at(0, 1.2), forward, { assist: false })).toBeNull();
    expect(findSnap([flat], at(0, 0.1), forward, { assist: false })).toBeNull();
  });

  test("picks the nearest rail and skips the one just left", () => {
    const near: Rail = { ...flat, id: "near", a: { x: 0.5, y: 0.5, z: 0 }, b: { x: 0.5, y: 0.5, z: 10 } };
    expect(findSnap([flat, near], at(0.4, 0.6), forward, { assist: false })?.rail.id).toBe("near");
    expect(findSnap([flat, near], at(0.4, 0.6), forward, { assist: false }, "near")?.rail.id).toBe("t");
  });
});

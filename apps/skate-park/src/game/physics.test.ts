import { describe, expect, test } from "bun:test";
import { DECKS, HALF_X, HALF_Z, QP_HEIGHT, QP_LIP, RAILS, sampleGround, SPAWN } from "./park";
import { BAIL_TIME, IDLE, PUSH_SPEED, Skater, STEP, wrapAngle, type Controls, type SimEvent } from "./physics";

const make = (over: Partial<{ x: number; z: number; heading: number; speed: number }> = {}) => {
  const s = new Skater(() => 0.9);
  const { x = 13, z = -20, heading = 0, speed = 0 } = over;
  const g = sampleGround(x, z);
  s.pos = { x, y: g.h, z };
  s.ground = g;
  s.heading = heading;
  s.vel = { x: Math.sin(heading) * speed, y: 0, z: Math.cos(heading) * speed };
  return s;
};

/** Runs until `stop` returns true or time runs out, and returns every event on the way. */
const run = (s: Skater, seconds: number, input: Partial<Controls> = {}, stop?: () => boolean): SimEvent[] => {
  const seen: SimEvent[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    s.step({ ...IDLE, ...input });
    seen.push(...s.events.splice(0));
    if (stop?.()) break;
  }
  return seen;
};
const names = (events: SimEvent[]) => events.flatMap((e) => (e.type === "trick" ? [e.name] : []));

describe("ground sampling", () => {
  test("ramps rise to their lip and drop off behind it", () => {
    expect(sampleGround(-4.5, -17).h).toBeCloseTo(0);
    expect(sampleGround(-4.5, -14.001).h).toBeCloseTo(1.25, 2);
    expect(sampleGround(-4.5, -13.9).h).toBe(0);
  });

  test("quarter pipes curve up to a flat deck", () => {
    expect(sampleGround(0, QP_LIP - 0.001).h).toBeCloseTo(QP_HEIGHT, 1);
    expect(sampleGround(0, QP_LIP + 0.5)).toMatchObject({ h: QP_HEIGHT, ny: 1 });
    expect(sampleGround(0, QP_LIP - 0.01).ny).toBeLessThan(0.35);
  });
});

describe("rolling", () => {
  test("pushing reaches cruising speed and braking stops", () => {
    const s = make();
    run(s, 4, { push: true });
    expect(s.speed).toBeGreaterThan(PUSH_SPEED * 0.8);
    expect(s.speed).toBeLessThanOrEqual(PUSH_SPEED + 0.1);
    run(s, 2, { brake: true });
    expect(s.speed).toBeLessThan(0.1);
  });

  test("steering left turns the velocity, not only the heading", () => {
    const s = make({ x: 0, z: -22, speed: 8 });
    run(s, 0.5, { steer: 1 });
    expect(s.heading).toBeGreaterThan(0.5);
    expect(s.vel.x).toBeGreaterThan(3);
  });

  test("braking while turning slides with less grip", () => {
    const slip = (brake: boolean) => {
      const s = make({ x: 0, z: -22, speed: 10 });
      run(s, 0.35, { steer: 1, brake });
      return Math.abs(wrapAngle(s.heading - Math.atan2(s.vel.x, s.vel.z)));
    };
    expect(slip(true)).toBeGreaterThan(slip(false) * 1.5);
  });

  test("never leaves the park", () => {
    const s = make({ x: 15, heading: Math.PI / 2, speed: 14 });
    run(s, 3, { push: true });
    expect(Math.abs(s.pos.x)).toBeLessThan(HALF_X);
    expect(Math.abs(s.pos.z)).toBeLessThan(HALF_Z);
  });
});

describe("air", () => {
  test("a longer crouch pops higher", () => {
    const height = (hold: number) => {
      const s = make({ speed: 5 });
      run(s, hold, { ollie: true });
      run(s, 2, {}, () => s.mode === "ground" && s.peak > 0.1);
      return s.peak;
    };
    expect(height(0.05)).toBeGreaterThan(0.6);
    expect(height(0.6)).toBeGreaterThan(height(0.05) + 0.6);
  });

  test("the launch ramp throws him into the air and he lands", () => {
    const s = make({ x: -4.5, z: -20, speed: 10 });
    const events = run(s, 2.5, { push: true });
    expect(events.some((e) => e.type === "launch")).toBe(true);
    const land = events.find((e) => e.type === "land" && e.airTime > 0.4);
    expect(land).toBeDefined();
  });

  test("the first Golden Deck is on the launch line", () => {
    const s = make({ x: SPAWN.x, z: SPAWN.z });
    const events = run(s, 4, { push: true });
    expect(events.some((e) => e.type === "collect" && e.index === 0)).toBe(true);
  });

  test("popping off the lip still reaches it", () => {
    const s = make({ x: SPAWN.x, z: -17.5, speed: 9 });
    run(s, 1, { push: true }, () => s.pos.z > -14.3);
    s.ollie(0.4);
    const events = run(s, 1);
    expect(events.some((e) => e.type === "collect" && e.index === 0)).toBe(true);
  });

  test("a quarter pipe sends him back into the park facing inwards", () => {
    const s = make({ x: 0, z: 18, speed: 10 });
    const events = run(s, 4, { push: true }, () => s.mode === "ground" && s.airTime > 0.4);
    expect(events.some((e) => e.type === "launch" && e.vert)).toBe(true);
    expect(events.some((e) => e.type === "bail")).toBe(false);
    expect(Math.cos(s.heading)).toBeLessThan(-0.7);
    run(s, 1.2);
    expect(s.pos.z).toBeLessThan(27);
    expect(s.vel.z).toBeLessThan(-4);
  });
});

describe("tricks", () => {
  test("a flip pressed on the ground pops, completes, and lands clean", () => {
    const s = make({ speed: 6 });
    s.trick("kickflip");
    const events = [...s.events.splice(0), ...run(s, 1.5)];
    expect(names(events)).toEqual(["Ollie", "Kickflip"]);
    expect(events.some((e) => e.type === "bail")).toBe(false);
  });

  test("landing halfway through a flip bails and recovers", () => {
    const s = make({ speed: 6 });
    s.ollie(0);
    run(s, 0.45);
    s.trick("shuvit");
    const events = run(s, 0.5);
    expect(events).toContainEqual({ type: "bail", reason: "flip" });
    expect(names(events)).not.toContain("360 Shuvit");
    run(s, BAIL_TIME);
    expect(s.mode).toBe("ground");
  });

  test("a held spin scores and leaves him rolling the same way", () => {
    const s = make({ speed: 7 });
    s.ollie(1);
    run(s, 0.5, { steer: 1 });
    const events = run(s, 1);
    expect(names(events).some((n) => n.endsWith("Spin"))).toBe(true);
    expect(s.vel.z).toBeGreaterThan(5);
    expect(Math.abs(s.heading)).toBeLessThan(0.05);
  });

  test("touching down sideways bails", () => {
    const s = make({ speed: 7 });
    s.ollie(0.2);
    run(s, 0.6);
    s.heading += Math.PI / 2;
    s.spin += Math.PI / 2;
    const events = run(s, 0.4, { steer: 0.12 });
    expect(events).toContainEqual({ type: "bail", reason: "sideways" });
  });

  test("holding grind in open air grabs", () => {
    const s = make({ speed: 6 });
    s.ollie(1);
    expect(names(run(s, 1.5, { grind: true }))).toContain("Melon");
  });

  test("an unattended manual tips over, and steering saves it", () => {
    const fall = run(make({ speed: 9 }), 3, { grind: true });
    expect(fall).toContainEqual({ type: "bail", reason: "balance" });
    const s = make({ speed: 9 });
    let bailed = false;
    for (let t = 0; t < 3; t += STEP) {
      s.step({ ...IDLE, grind: true, steer: Math.abs(s.balance) > 0.1 ? Math.sign(s.balance) : 0 });
      bailed ||= s.events.splice(0).some((e) => e.type === "bail");
    }
    expect(bailed).toBe(false);
  });
});

describe("grinding", () => {
  test("an ollie beside the flat rail snaps, slides the length, and drops off", () => {
    const rail = RAILS[0];
    const s = make({ x: rail.a.x + 0.5, z: rail.a.z - 3, speed: 9 });
    s.ollie(0.4);
    const events = run(s, 3);
    expect(events).toContainEqual({ type: "grindStart", rail: "flat-rail" });
    expect(names(events)).toContain("50-50 Grind");
    expect(events.some((e) => e.type === "grindEnd")).toBe(true);
    expect(events.some((e) => e.type === "bail")).toBe(false);
    expect(s.pos.z).toBeGreaterThan(rail.b.z);
  });

  test("the skater follows the slope of the down rail and speeds up", () => {
    const rail = RAILS[1];
    const s = make({ x: 9, z: -8, speed: 7 });
    s.ollie(0.3);
    run(s, 2, {}, () => s.mode === "grind");
    const entry = s.grind?.speed ?? 0;
    run(s, 0.3, { grind: true });
    expect(s.mode).toBe("grind");
    expect(s.pos.y).toBeLessThan(rail.a.y);
    expect(s.grind?.speed ?? 0).toBeGreaterThan(entry);
  });

  test("a tap or a medium ollie from the platform both reach the down rail", () => {
    for (const charge of [0, 0.25, 0.5]) {
      const s = make({ x: 9, z: -6.5, speed: 9 });
      s.ollie(charge);
      expect(run(s, 1.2)).toContainEqual({ type: "grindStart", rail: "down-rail" });
    }
  });

  test("the hubba grind carries from the flat part onto the slope", () => {
    const s = make({ x: 1.4, z: -2.8, speed: 8 });
    s.ollie(0.3);
    const events = run(s, 3, { grind: true });
    expect(events.filter((e) => e.type === "grindStart")).toHaveLength(1);
    expect(s.pos.z).toBeGreaterThan(6.5);
  });
});

test("collecting all six decks reports the set and brings them back", () => {
  const s = make();
  const seen: SimEvent[] = [];
  for (const d of DECKS) {
    s.pos = { x: d.x, y: d.y - 0.9, z: d.z };
    s.mode = "air";
    s.vel = { x: 0, y: 0, z: 0 };
    s.step(IDLE);
    seen.push(...s.events.splice(0));
  }
  const collected = seen.filter((e) => e.type === "collect");
  expect(collected).toHaveLength(6);
  expect(collected.map((e) => e.all)).toEqual([false, false, false, false, false, true]);
  run(s, 4.5);
  expect(s.collected.some(Boolean)).toBe(false);
});

test("ten minutes of mashed keys never break the simulation", () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const s = new Skater(random);
  let input: Controls = { ...IDLE };
  const flips = ["kickflip", "heelflip", "shuvit"] as const;
  const seen = new Set<string>();
  let worst = 0;
  for (let i = 0; i < 600 / STEP; i++) {
    if (i % 30 === 0)
      input = {
        push: random() < 0.75,
        brake: random() < 0.1,
        steer: Math.floor(random() * 3) - 1,
        ollie: random() < 0.4,
        grind: random() < 0.3,
      };
    if (random() < 0.004) s.trick(flips[Math.floor(random() * 3)]);
    s.step(input);
    for (const e of s.events.splice(0)) seen.add(e.type);
    const { x, y, z } = s.pos;
    if (![x, y, z, s.heading, s.speed].every(Number.isFinite)) throw new Error(`Broke at step ${i}`);
    if (Math.abs(x) > HALF_X || Math.abs(z) > HALF_Z || y > 14) throw new Error(`Escaped at step ${i}`);
    if (s.mode === "ground") worst = Math.max(worst, Math.abs(y - sampleGround(x, z).h));
  }
  expect(worst).toBeLessThan(0.01);
  for (const type of ["launch", "land", "grindStart", "grindEnd", "collect", "bail", "recover", "bonk"]) expect(seen).toContain(type);
});

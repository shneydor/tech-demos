import { describe, expect, test } from "bun:test";
import { Combo, COMBO_WINDOW, FLIPS, MAX_MULTIPLIER, POINTS, spinPoints } from "./tricks";
import { RUN_SECONDS, Session } from "./session";

describe("Combo", () => {
  test("multiplies points by the number of different tricks", () => {
    const combo = new Combo();
    combo.add("ollie", "Ollie", 100);
    combo.add("kickflip", "Kickflip", 300);
    combo.add("grind", "50-50 Grind", 150);
    expect(combo.multiplier).toBe(3);
    expect(combo.total).toBe(550 * 3);
  });

  test("repeats halve in value and do not raise the multiplier", () => {
    const combo = new Combo();
    expect(combo.add("kickflip", "Kickflip", 300)).toBe(300);
    expect(combo.add("kickflip", "Kickflip", 300)).toBe(150);
    expect(combo.add("kickflip", "Kickflip", 300)).toBe(75);
    expect(combo.multiplier).toBe(1);
    expect(combo.links[0].count).toBe(3);
  });

  test("banks only after the window closes while rolling", () => {
    const combo = new Combo();
    combo.add("kickflip", "Kickflip", 300);
    expect(combo.tick(COMBO_WINDOW * 3, false)).toBeNull();
    expect(combo.tick(COMBO_WINDOW - 0.1, true)).toBeNull();
    expect(combo.tick(0.2, true)).toMatchObject({ points: 300, multiplier: 1, total: 300 });
    expect(combo.active).toBe(false);
  });

  test("a new trick refreshes the window", () => {
    const combo = new Combo();
    combo.add("a", "A", 100);
    combo.tick(COMBO_WINDOW - 0.1, true);
    combo.add("b", "B", 100);
    expect(combo.timer).toBe(COMBO_WINDOW);
  });

  test("accrued points need a combo to join", () => {
    const combo = new Combo();
    combo.accrue(500);
    expect(combo.total).toBe(0);
    combo.add("grind", "Grind", 100);
    combo.accrue(50.4);
    expect(combo.total).toBe(150);
  });

  test("the multiplier is capped", () => {
    const combo = new Combo();
    for (let i = 0; i < MAX_MULTIPLIER + 5; i++) combo.add(`t${i}`, "T", 10);
    expect(combo.multiplier).toBe(MAX_MULTIPLIER);
  });
});

test("bigger spins pay more per half turn", () => {
  expect(spinPoints(1)).toBe(200);
  expect(spinPoints(2) / 2).toBeGreaterThan(spinPoints(1));
  expect(spinPoints(3) / 3).toBeGreaterThan(spinPoints(2) / 2);
});

describe("Session", () => {
  const kickflip = { type: "trick", id: "kickflip", name: "Kickflip", points: FLIPS.kickflip.points } as const;
  const memory = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  };

  test("pays a clean combo into the score and remembers the best per mode", () => {
    const store = memory();
    const s = new Session(store);
    s.start("run");
    s.handle(kickflip);
    expect(s.score).toBe(0);
    s.tick(COMBO_WINDOW + 0.1, true);
    expect(s.score).toBe(300);
    expect(s.newBest).toBe(true);
    const again = new Session(store);
    expect(again.best).toBe(300);
    again.mode = "free";
    expect(again.best).toBe(0);
  });

  test("a bail loses the combo but keeps the banked score", () => {
    const s = new Session();
    s.start("run");
    s.handle(kickflip);
    s.tick(COMBO_WINDOW + 0.1, true);
    s.handle(kickflip);
    s.handle({ type: "bail", reason: "flip" });
    s.tick(COMBO_WINDOW + 0.1, true);
    expect(s.score).toBe(300);
    expect(s.stats.bails).toBe(1);
  });

  test("the run waits for a combo in the air before it ends", () => {
    const s = new Session();
    s.start("run");
    s.tick(RUN_SECONDS - 0.5, true);
    s.handle(kickflip);
    s.tick(1, false);
    expect(s.phase).toBe("playing");
    expect(s.overtime).toBe(true);
    s.tick(0.01, true);
    expect(s.phase).toBe("over");
    expect(s.score).toBe(300);
  });

  test("free skate has no clock", () => {
    const s = new Session();
    s.start("free");
    s.tick(RUN_SECONDS * 3, true);
    expect(s.phase).toBe("playing");
  });

  test("the sixth Golden Deck pays the set bonus", () => {
    const s = new Session();
    s.start("free");
    for (let i = 0; i < 6; i++) s.handle({ type: "collect", index: i, all: i === 5 });
    expect(s.combo.points).toBe(6 * POINTS.deck + POINTS.deckSet);
    expect(s.combo.multiplier).toBe(7);
  });
});

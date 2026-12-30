import { describe, expect, test } from "bun:test";
import { INTERRUPT_AT, rankAttention, scoreItem } from "./attention";
import { seedState } from "./seed";
import type { Item } from "./types";

const NOW = new Date(2026, 11, 30, 15, 0).getTime();
const HOUR = 3_600_000;
const item = (id: string, over: Partial<Item> = {}): Item => ({
  id, kind: "result", agent: "writer", thread: "t", threadTitle: "T", ask: "", createdAt: NOW, ...over,
});
const order = (items: Item[], now = NOW) => rankAttention(items, now).map((r) => r.item.id);

describe("ranking", () => {
  test("a stopped agent beats a proposal, and a proposal beats finished work", () => {
    expect(order([item("result"), item("proposal", { kind: "proposal", effect: "starts" }), item("question", { kind: "question", effect: "chooses" })])).toEqual([
      "question", "proposal", "result",
    ]);
  });

  test("a near deadline outranks a far one", () => {
    const q = (id: string, hours: number) => item(id, { kind: "question", dueAt: NOW + hours * HOUR });
    expect(order([q("days", 60), q("soon", 0.5), q("today", 5)])).toEqual(["soon", "today", "days"]);
  });

  test("money outranks a plain choice", () => {
    expect(order([item("choose", { kind: "question", effect: "chooses" }), item("spend", { kind: "question", effect: "spends" })])[0]).toBe("spend");
  });

  test("waiting longer breaks a tie, and never beats a deadline", () => {
    const old = item("old", { kind: "question", createdAt: NOW - 200 * HOUR });
    expect(order([item("new", { kind: "question" }), old])).toEqual(["old", "new"]);
    expect(order([old, item("due", { kind: "question", dueAt: NOW + 5 * HOUR })])[0]).toBe("due");
  });

  test("answered items leave, and equal items keep a stable order", () => {
    expect(order([item("b"), item("a"), item("gone", { resolvedAt: NOW })])).toEqual(["a", "b"]);
  });
});

describe("thresholds", () => {
  test("only a pressing item interrupts", () => {
    const pressing = scoreItem(item("p", { kind: "question", effect: "spends", dueAt: NOW + 5 * HOUR }), NOW);
    expect(pressing.score).toBeGreaterThanOrEqual(INTERRUPT_AT);
    expect(pressing.level).toBe(4);
    expect(scoreItem(item("q", { kind: "question", effect: "chooses" }), NOW).level).toBe(3);
  });

  test("each item says why it is there", () => {
    expect(scoreItem(item("p", { kind: "question", effect: "spends", dueAt: NOW + 5 * HOUR }), NOW).reasons).toEqual([
      "An agent has stopped", "5 h left", "Spends money",
    ]);
    expect(scoreItem(item("late", { dueAt: NOW - 1 }), NOW).reasons).toContain("Overdue");
  });

  test("the example day opens with the flight on top", () => {
    const ranked = rankAttention(seedState(NOW).items, NOW);
    expect(ranked.map((r) => [r.item.thread, r.level])).toEqual([["lisbon-in-march", 4], ["slow-tools-essay", 3]]);
  });
});

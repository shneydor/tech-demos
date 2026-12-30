import type { Effect, Item, Level } from "./types";
import { ago, until } from "./text";

export interface Ranked {
  item: Item;
  score: number;
  level: Level;
  reasons: string[];
}

export const LEVEL_NAMES: Record<Level, string> = {
  1: "Worth keeping",
  2: "Worth understanding",
  3: "Worth telling you",
  4: "Worth interrupting you",
};

const HOUR = 3_600_000;

const EFFECT: Record<Effect, [number, string]> = {
  spends: [18, "Spends money"],
  publishes: [15, "Goes live"],
  sends: [15, "Sends a message"],
  chooses: [6, "Needs your choice"],
  starts: [6, "Starts an agent"],
};

/** An item interrupts at 60. Below 20 it stays off both views. */
export const INTERRUPT_AT = 60;
export const TELL_AT = 20;

export function scoreItem(item: Item, now: number): Ranked {
  let score = 0;
  const reasons: string[] = [];
  if (item.kind === "question") {
    score += 34;
    reasons.push("An agent has stopped");
  } else if (item.kind === "proposal") {
    score += 30;
    reasons.push("Waiting for your yes");
  } else {
    score += 20;
    reasons.push("Finished work");
  }
  if (item.dueAt !== undefined) {
    const left = item.dueAt - now;
    score += left <= HOUR ? 40 : left <= 6 * HOUR ? 28 : left <= 24 * HOUR ? 16 : left <= 72 * HOUR ? 8 : 2;
    reasons.push(left <= 0 ? "Overdue" : sentence(until(item.dueAt, now)));
  }
  if (item.effect) {
    score += EFFECT[item.effect][0];
    reasons.push(EFFECT[item.effect][1]);
  }
  const waited = Math.max(0, now - item.createdAt);
  // Waiting adds weight slowly, and never enough to beat a real deadline.
  score += Math.min(8, (waited / HOUR) * 0.8);
  if (waited > HOUR) reasons.push(`Asked ${ago(item.createdAt, now)}`);
  const level: Level = score >= INTERRUPT_AT ? 4 : score >= TELL_AT ? 3 : 2;
  return { item, score: Math.round(score * 10) / 10, level, reasons };
}

export function rankAttention(items: Item[], now: number): Ranked[] {
  return items
    .filter((i) => i.resolvedAt === undefined)
    .map((i) => scoreItem(i, now))
    .filter((r) => r.score >= TELL_AT)
    .sort((a, b) => b.score - a.score || a.item.createdAt - b.item.createdAt || a.item.id.localeCompare(b.item.id));
}

function sentence(text: string): string {
  return text[0].toUpperCase() + text.slice(1);
}

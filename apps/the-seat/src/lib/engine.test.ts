import { describe, expect, test } from "bun:test";
import { step, type Action } from "./engine";
import { parseThread } from "./notes";
import { PLAYBOOKS } from "./playbooks";
import { seedState } from "./seed";
import type { SeatState } from "./types";

const NOW = new Date(2026, 11, 30, 15, 0).getTime();

function play(...script: (string | number | Action)[]): SeatState {
  let now = NOW;
  let s = seedState(NOW);
  for (const line of script) {
    if (typeof line === "number") {
      // Tick once a second, the way a window does.
      for (const end = now + line * 1000; now < end; ) s = step(s, { type: "tick" }, (now += 1000));
    } else s = step(s, typeof line === "string" ? { type: "say", text: line } : line, (now += 100));
  }
  return s;
}
const inHand = (s: SeatState) => {
  const h = s.inHand;
  if (h?.kind === "item") return s.items.find((i) => i.id === h.id);
  return undefined;
};

describe("from a request to a filed decision", () => {
  test("nothing starts before a yes", () => {
    const s = play("Find out what it costs to insulate the garden studio", 30);
    expect(inHand(s)).toMatchObject({ kind: "proposal", agent: "researcher", thread: "garden-studio" });
    expect(s.jobs.some((j) => j.agent === "researcher")).toBe(false);
    expect(s.reply?.text).toEndWith("OK?");
  });

  test("yes, work, choose, filed", () => {
    const working = play("Find out what it costs to insulate the garden studio", "yes", 3);
    expect(working.jobs.at(-1)).toMatchObject({ agent: "researcher", status: "working" });
    const s = play("Find out what it costs to insulate the garden studio", "yes", 12);
    expect(inHand(s)).toMatchObject({ kind: "question", ask: "Which one should the plan use?" });
    const end = play("Find out what it costs to insulate the garden studio", "yes", 12, "wood fiber", 4);
    const note = parseThread("garden-studio", end.files["threads/garden-studio.md"]);
    expect(note.brief.settled).toBe("Insulate the walls and roof with wood fiber.");
    expect(end.jobs.at(-1)?.status).toBe("done");
  });

  test("no leaves a record and starts nothing", () => {
    const s = play("Find out how heat pumps work", "not now", 4);
    expect(s.jobs).toHaveLength(3);
    expect(s.files["threads/how-heat-pumps-work.md"]).toContain("[stopped] Researcher");
  });

  test("a yes only counts for the item in hand", () => {
    const s = play({ type: "take", what: null }, "yes");
    expect(s.items.filter((i) => i.resolvedAt)).toEqual([]);
  });

  test("a redirect sends the work back with the note", () => {
    const s = play("make it shorter", 12);
    expect(inHand(s)?.result?.title).toBe("Two openings, cut down");
  });

  test("a second job for a busy worker waits its turn", () => {
    const s = play("Find out what it costs to insulate the garden studio", "yes", "Find out how heat pumps work", "yes", 2);
    expect(s.jobs.slice(-2).map((j) => j.status)).toEqual(["working", "queued"]);
    const later = step(s, { type: "tick" }, NOW + 60 * 60_000);
    expect(later.jobs.slice(-2).map((j) => j.status)).toEqual(["blocked", "done"]);
  });

  test("a passing thought is kept in silence and links two threads", () => {
    const s = play("I've been thinking a good tool should be quiet by default", 4);
    expect(s.reply?.text).toBe("");
    expect(s.items).toHaveLength(2);
    expect(parseThread("slow-tools-essay", s.files["threads/slow-tools-essay.md"]).related).toContain("bread-timer");
  });
});

describe("house rules", () => {
  test("same input, same output", () => {
    const script = ["Make the bread timer ring once and then go quiet", "yes", 40, "ship it", "where were we"] as const;
    expect(play(...script)).toEqual(play(...script));
  });

  test("an idle tick returns the same object, so nothing is saved or sent", () => {
    const s = play(60);
    expect(step(s, { type: "tick" }, NOW + 61_000)).toBe(s);
  });

  test("the log cannot be corrected", () => {
    const s = seedState(NOW);
    expect(step(s, { type: "correct", path: "events/2026-12.jsonl", text: "" }, NOW)).toBe(s);
  });

  test("what the Seat says never uses its filing words", () => {
    const banned = /\b(thread|file|tag|index|folder|librarian)s?\b/i;
    const lines = [
      "Find out how heat pumps work", "yes", "no", "hello", "what needs me", "show me the cello", "where were we",
      "I changed my mind, no heater in the studio", "Let's keep the studio door",
    ];
    for (const line of lines) expect(play(line).reply?.text ?? "").not.toMatch(banned);
    for (const p of PLAYBOOKS) {
      expect(`${p.propose} ${p.ask?.text} ${p.ask?.choices.map((c) => c.reply)}`).not.toMatch(banned);
    }
  });

  test("every scripted request reaches its script", () => {
    for (const p of PLAYBOOKS) {
      expect(p.redirects.every((r) => p.revise[r.toLowerCase().replace(/^try /, "")] || p.revise[r.toLowerCase()])).toBe(true);
    }
  });
});

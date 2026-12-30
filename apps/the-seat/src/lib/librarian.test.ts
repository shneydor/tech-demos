import { describe, expect, test } from "bun:test";
import { DORMANT_AFTER, fileEvents } from "./librarian";
import { backlinks, parseKnowledge, parseThread, readThreads, renderKnowledge, renderThread } from "./notes";
import { seedState } from "./seed";
import type { SeatEvent } from "./types";

const NOW = new Date(2026, 11, 30, 15, 0).getTime();
const seed = seedState(NOW);
const LOG = "events/2026-12.jsonl";

const said = (over: Partial<SeatEvent>): SeatEvent => ({
  id: "x1", at: NOW, kind: "said", text: "Something was said.", source: "you", level: 2, filed: false, ...over,
});
const file = (events: SeatEvent[], now = NOW, files = seed.files) =>
  fileEvents({ files, events: [...seed.events, ...events], jobs: [], items: [], now, since: seed.lastResumeAt });
const read = (files: Record<string, string>, slug: string) => parseThread(slug, files[`threads/${slug}.md`]);

describe("notes are plain text that survives a round trip", () => {
  test("every seeded thread", () => {
    for (const [path, text] of Object.entries(seed.files)) {
      if (!path.startsWith("threads/")) continue;
      expect(renderThread(parseThread(path.slice(8, -3), text))).toBe(text);
    }
  });
  test("a replaced line keeps its text, date, and reason", () => {
    const line = "- ~~[assumption] It is about phones.~~ (session, 2026-12-01, low) Superseded 2026-12-03: It is about tools.";
    expect(renderKnowledge(parseKnowledge(line)!)).toBe(line);
  });
  test("a damaged file still opens", () => {
    expect(parseThread("half-a-note", "## Knowledge\n- [fact] Still here.\nnonsense")).toMatchObject({
      title: "half a note", knowledge: [{ kind: "fact", text: "Still here." }],
    });
  });
});

describe("filing", () => {
  test("a thought lands on its thread, typed, sourced, and dated", () => {
    const out = file([said({ thread: "garden-studio", knowledge: { kind: "hypothesis", text: "north light would suit drawing", confidence: "low" } })]);
    expect(out.files["threads/garden-studio.md"]).toContain("- [hypothesis] North light would suit drawing. (you, 2026-12-30, low)");
    expect(read(out.files, "garden-studio").lastTouched).toBe("2026-12-30 15:00");
    expect(out.files["index.md"].indexOf("garden-studio")).toBeLessThan(out.files["index.md"].indexOf("slow-tools-essay"));
  });

  test("a new subject gets a note and a line in the index", () => {
    const out = file([said({ thread: "heat-pumps", newTitle: "Heat pumps", text: "Find out about heat pumps" })]);
    expect(read(out.files, "heat-pumps")).toMatchObject({ title: "Heat pumps", intent: "Find out about heat pumps.", status: "active" });
    expect(out.files["index.md"]).toContain("[[heat-pumps]]");
    expect(out.report).toContain("Started Heat pumps");
  });

  test("two threads touched in one minute keep their true order", () => {
    const first = file([said({ at: NOW + 1000, thread: "garden-studio" })]);
    const then = file([said({ at: NOW + 5000, thread: "cello-practice" })], NOW, first.files);
    expect(readThreads(then.files).slice(0, 2).map((t) => t.slug)).toEqual(["cello-practice", "garden-studio"]);
  });

  test("the log only grows, and small talk goes no further", () => {
    const out = file([said({ text: "Hello", level: 1 })]);
    expect(out.files[LOG].startsWith(seed.files[LOG])).toBe(true);
    expect(JSON.parse(out.files[LOG].trim().split("\n").at(-1)!)).toMatchObject({ text: "Hello", source: "you" });
    expect(out.touched).toEqual([]);
  });

  test("filing twice changes nothing", () => {
    const once = file([said({ thread: "garden-studio", knowledge: { kind: "fact", text: "It is 12 square meters", confidence: "high" } })]);
    const twice = fileEvents({ files: once.files, events: once.events, jobs: [], items: [], now: NOW, since: seed.lastResumeAt });
    expect(twice.files).toEqual(once.files);
  });

  test("a change of mind strikes the old line and keeps it", () => {
    const out = file([said({ thread: "garden-studio", knowledge: { kind: "decision", text: "No heater in the studio", confidence: "high", replaces: true } })]);
    const text = out.files["threads/garden-studio.md"];
    expect(text).toContain("~~[assumption] One small heater is enough for winter.~~");
    expect(text).toContain("Superseded 2026-12-30: No heater in the studio.");
    expect(read(out.files, "garden-studio").brief).toMatchObject({ settled: "No heater in the studio." });
    expect(read(out.files, "garden-studio").brief.assumed).toBeUndefined();
  });

  test("a decision answers the open question it speaks to", () => {
    const out = file([said({ thread: "garden-studio", knowledge: { kind: "decision", text: "Insulate the walls and roof with wood fiber", confidence: "high" } })]);
    expect(out.files["threads/garden-studio.md"]).toContain("~~[question] What does it cost to insulate the walls and roof?~~");
    expect(read(out.files, "garden-studio").brief.open).toBeUndefined();
  });

  test("an idea that touches another thread links both ways", () => {
    const out = file([said({ thread: "slow-tools-essay", knowledge: { kind: "hypothesis", text: "A kitchen timer should be quiet", confidence: "low" } })]);
    expect(read(out.files, "slow-tools-essay").related).toContain("bread-timer");
    expect(read(out.files, "bread-timer").related).toContain("slow-tools-essay");
    expect(backlinks(out.files, "threads/bread-timer.md")).toContain("threads/slow-tools-essay.md");
  });

  test("preferences go to the note about you", () => {
    const out = file([said({ knowledge: { kind: "preference", text: "I prefer short drafts", confidence: "high" } })]);
    expect(out.files["me.md"]).toContain("- I prefer short drafts. (you, 2026-12-30)");
  });

  test("fourteen quiet days makes a thread dormant, and a touch wakes it", () => {
    const later = NOW + DORMANT_AFTER + 86_400_000;
    const quiet = file([], later);
    expect(read(quiet.files, "bread-timer").status).toBe("dormant");
    const woken = file([said({ at: later, thread: "cello-practice", text: "Played for ten minutes" })], later, quiet.files);
    expect(read(woken.files, "cello-practice").status).toBe("active");
    expect(woken.report).toContain("Woke Cello practice");
  });

  test("no note is ever removed", () => {
    const out = file([said({ thread: "garden-studio", text: "Forget the studio" })]);
    for (const path of Object.keys(seed.files)) expect(out.files).toHaveProperty([path]);
  });
});

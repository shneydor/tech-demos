import { describe, expect, test } from "bun:test";
import { step } from "./engine";
import { buildResume } from "./resume";
import { seedState } from "./seed";

const NOW = new Date(2026, 11, 30, 15, 0).getTime();
const seed = seedState(NOW);

describe("Where were we?", () => {
  const r = buildResume(seed.files);

  test("opens with the last line of thought, where it got to, and what is open", () => {
    expect(r.spoken).toStartWith("We were on “Slow tools essay”.");
    expect(r.spoken).toContain("Still open: Does a slow tool have to be a simple one?");
    expect(r.spoken).toContain("Two questions need your answer.");
  });

  test("lists active threads first and dormant ones last", () => {
    expect(r.threads[0].slug).toBe("slow-tools-essay");
    expect(r.threads.at(-1)).toMatchObject({ slug: "cello-practice", dormant: true });
  });

  test("recent decisions come newest first, without replaced ones", () => {
    expect(r.decisions[0].text).toBe("Keep the frame and line the inside.");
    expect(r.decisions.length).toBeLessThanOrEqual(4);
    const dates = r.decisions.map((d) => d.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test("says what is waiting and on whom", () => {
    expect(r.waiting.map((w) => [w.agent, w.ask])).toEqual([
      ["Writer", "Which one should the essay open with?"],
      ["Scheduler", "Which flight should I book?"],
    ]);
  });

  test("is built from the text of the notes", () => {
    const path = "threads/slow-tools-essay.md";
    const edited = { ...seed.files, [path]: seed.files[path].replace("- Open: Does a slow tool have to be a simple one?", "- Open: Can a phone be slow?") };
    expect(buildResume(edited).spoken).toContain("Still open: Can a phone be slow?");
  });

  test("a hand correction to a line of knowledge reaches the answer", () => {
    const path = "threads/slow-tools-essay.md";
    const text = seed.files[path].replace("[question] Does a slow tool have to be a simple one?", "[question] Can a phone be slow?");
    const next = step(step(seed, { type: "correct", path, text }, NOW), { type: "resume" }, NOW + 1000);
    expect(next.resume?.spoken).toContain("Still open: Can a phone be slow?");
  });

  test("no notes gives a calm answer", () => {
    expect(buildResume({})).toMatchObject({ spoken: "Nothing is open. We can start anywhere.", threads: [], waiting: [] });
  });

  test("news is reported once", () => {
    const done = step(seed, { type: "tick" }, NOW + 60_000);
    const first = step(done, { type: "resume" }, NOW + 61_000);
    expect(first.resume?.changed.map((c) => c.slug)).toContain("bread-timer");
    const second = step(first, { type: "resume" }, NOW + 120_000);
    expect(second.resume?.changed).toEqual([]);
  });
});

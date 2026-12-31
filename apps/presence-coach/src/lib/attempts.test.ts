import { describe, expect, test } from "bun:test";
import { analyze } from "./analyze";
import { addAttempt, changeFor, loadAttempts, MAX_ATTEMPTS, saveAttempts, STORAGE_KEY, type Attempt } from "./attempts";
import { PROMPTS } from "./prompts";
import { joinPhrases, pausesFrom } from "./transcript";

function memoryStore(initial?: string) {
  const data = new Map<string, string>(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const { rough, stronger } = PROMPTS[0].samples;
const attempt = (text: string) => ({ text, at: 1, question: "Why?", source: "typed" as const });

describe("attempts", () => {
  test("keeps the last five with stable numbers", () => {
    let list: Attempt[] = [];
    for (let i = 0; i < 7; i++) list = addAttempt(list, attempt(rough.text));
    expect(list).toHaveLength(MAX_ATTEMPTS);
    expect(list.map((a) => a.id)).toEqual([3, 4, 5, 6, 7]);
  });

  test("survives a save and load", () => {
    const store = memoryStore();
    const list = addAttempt([], { ...attempt(rough.text), durationSec: 21, pauses: [2] });
    expect(saveAttempts(store, list)).toBe(true);
    expect(loadAttempts(store)).toEqual(list);
    saveAttempts(store, []);
    expect(store.getItem(STORAGE_KEY)).toBeNull();
  });

  test("drops malformed data", () => {
    expect(loadAttempts(memoryStore("not json"))).toEqual([]);
    expect(loadAttempts(memoryStore('{"a":1}'))).toEqual([]);
    expect(loadAttempts(memoryStore('[{"id":1},null,{"id":1,"at":1,"question":"q","text":"hi","source":"typed"}]'))).toEqual([]);
  });

  test("reports a refused write", () => {
    const store = { ...memoryStore(), setItem: () => { throw new Error("quota"); } };
    expect(saveAttempts(store, addAttempt([], attempt(rough.text)))).toBe(false);
  });

  test("names the change for each check", () => {
    const before = analyze(rough);
    const after = analyze(stronger);
    if (!before || !after) throw new Error("samples should score");
    expect(changeFor("fillers", before, after)).toBe("improved");
    expect(changeFor("fillers", after, before)).toBe("slipped");
    expect(changeFor("fillers", after, after)).toBe("same");
    expect(changeFor("fillers", null, after)).toBe("none");
    expect(changeFor("quiet", analyze({ text: rough.text }), after)).toBe("none");
  });
});

describe("speech transcript", () => {
  test("turns phrase breaks into periods and keeps existing punctuation", () => {
    expect(joinPhrases(["sales are down 8 percent", " so we can't hire ", "", "Is that clear?"])).toBe(
      "Sales are down 8 percent. So we can't hire. Is that clear?",
    );
  });

  test("collapses phrases that a browser reports again as they grow", () => {
    expect(joinPhrases(["sales", "sales are", "sales are down", "we know why"])).toBe("Sales are down. We know why.");
  });

  test("reads pauses from word arrivals", () => {
    expect(pausesFrom([1, 1.3, 1.6])).toBeUndefined();
    expect(pausesFrom([1, 1.3, 3.5, 3.9])).toEqual([2.2]);
    expect(pausesFrom([1, 1.3, 1.5, 1.9])).toEqual([]);
  });
});

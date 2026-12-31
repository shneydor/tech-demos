import { describe, expect, test } from "bun:test";
import {
  bindInput,
  findButton,
  LAYOUTS,
  LIMITS,
  parseMapping,
  presetMapping,
  serializeMapping,
  validateMapping,
} from "./mapping";
import { load, save } from "./storage";
import { LAYOUT_IDS } from "./types";

// Loose on purpose: these tests break the shape in ways the types forbid.
function broken(edit: (data: any) => void): string[] {
  const data = JSON.parse(serializeMapping(presetMapping("remote")));
  edit(data);
  const result = validateMapping(data);
  return result.ok ? [] : result.errors;
}

describe("presets", () => {
  test.each([...LAYOUT_IDS])("%s survives export and import unchanged", (layout) => {
    const preset = presetMapping(layout);
    expect(parseMapping(serializeMapping(preset))).toEqual({ ok: true, mapping: preset });
  });

  test("have the names and sizes the demo promises", () => {
    expect(LAYOUT_IDS.map((id) => LAYOUTS[id].label)).toEqual([
      "DJI mic style (2 buttons)",
      "Apple TV remote",
      "Macro pad 6 keys",
    ]);
    expect(LAYOUTS.dji.buttons).toHaveLength(2);
    expect(LAYOUTS.macropad.buttons).toHaveLength(6);
  });

  test("the two-button preset matches the quoted post", () => {
    const { button1, button2 } = presetMapping("dji").buttons;
    expect(button1?.single).toEqual({ type: "dictate" });
    expect(button2?.single).toEqual({ type: "send" });
    expect(button2?.double).toEqual({ type: "undo" });
  });

  test("are fresh copies", () => {
    presetMapping("remote").buttons.play!.single = { type: "undo" };
    expect(presetMapping("remote").buttons.play!.single).toEqual({ type: "dictate" });
  });
});

describe("import validation", () => {
  test.each([
    ["not json", "{oops", "This is not valid JSON."],
    ["an array", "[]", "The file is not a mapping object."],
    ["null", "null", "The file is not a mapping object."],
    ["another format", '{"format":"x"}', 'format: expected "remoteflow-mapper".'],
    ["a newer version", '{"format":"remoteflow-mapper","version":2}', "version: only version 1 is supported."],
  ])("rejects %s", (_name, json, error) => {
    expect(parseMapping(json)).toEqual({ ok: false, errors: [error] });
  });

  test("rejects an oversized file before parsing", () => {
    expect(parseMapping(" ".repeat(LIMITS.fileBytes + 1)).ok).toBe(false);
  });

  test("names the path of an unknown action", () => {
    expect(broken((d) => (d.buttons.play.single = { type: "shell" }))).toEqual([
      'buttons.play.single.type: unknown action "shell".',
    ]);
    expect(broken((d) => (d.buttons.play.single = {}))[0]).toContain("(missing)");
  });

  test("rejects unknown layouts and buttons", () => {
    expect(broken((d) => (d.layout = "toaster"))[0]).toStartWith("layout:");
    expect(broken((d) => (d.buttons.siri = {}))).toEqual(["buttons.siri: this layout has no such button."]);
  });

  test("rejects timing outside the limits, and non-integers", () => {
    expect(broken((d) => (d.timing.doubleMs = 5))[0]).toStartWith("timing.doubleMs:");
    expect(broken((d) => (d.timing.longMs = "550"))[0]).toStartWith("timing.longMs:");
    expect(broken((d) => delete d.timing)).toHaveLength(2);
  });

  test("checks every macro step", () => {
    const errors = broken((d) => {
      d.buttons.play.long.steps = [
        { action: "macro", waitMs: 0 },
        { action: "send", waitMs: -1 },
        { action: "send", waitMs: LIMITS.waitMs.max + 1 },
        null,
      ];
    });
    expect(errors.map((error) => error.split(":")[0])).toEqual([
      "buttons.play.long.steps[0].action",
      "buttons.play.long.steps[1].waitMs",
      "buttons.play.long.steps[2].waitMs",
      "buttons.play.long.steps[3].action",
      "buttons.play.long.steps[3].waitMs",
    ]);
  });

  test("rejects empty and oversized macros", () => {
    const step = { action: "send", waitMs: 0 };
    expect(broken((d) => (d.buttons.play.long.steps = []))).toHaveLength(1);
    expect(broken((d) => (d.buttons.play.long.steps = Array(LIMITS.steps + 1).fill(step)))).toHaveLength(1);
    expect(broken((d) => (d.buttons.play.long.steps = Array(LIMITS.steps).fill(step)))).toEqual([]);
  });

  test("rejects bad and duplicate inputs", () => {
    expect(broken((d) => (d.buttons.play.inputs = ["key:<img>"]))[0]).toContain("not a valid key");
    expect(broken((d) => (d.buttons.play.inputs = ["key:Digit1"]))[0]).toContain("already used by select");
  });

  test("fills in missing buttons and gestures, and drops unknown fields", () => {
    const result = validateMapping({
      format: "remoteflow-mapper",
      version: 1,
      name: " Mine ",
      layout: "dji",
      timing: { doubleMs: 280, longMs: 550, extra: 1 },
      buttons: { button1: { single: { type: "send", script: "x" } } },
      extra: true,
    });
    const none = { type: "none" };
    expect(result).toEqual({
      ok: true,
      mapping: {
        format: "remoteflow-mapper",
        version: 1,
        name: "Mine",
        layout: "dji",
        timing: { doubleMs: 280, longMs: 550 },
        buttons: {
          button1: { inputs: [], single: { type: "send" }, double: none, long: none },
          button2: { inputs: [], single: none, double: none, long: none },
        },
      },
    } as never);
  });
});

describe("binding", () => {
  test("moves an input from its old button", () => {
    const { mapping, movedFrom } = bindInput(presetMapping("remote"), "play", "key:Digit1");
    expect(movedFrom).toBe("select");
    expect(mapping.buttons.select!.inputs).toEqual([]);
    expect(findButton(mapping, "key:Digit1")).toBe("play");
    expect(validateMapping(mapping).ok).toBe(true);
  });

  test("keeps the newest inputs at the limit", () => {
    let mapping = presetMapping("dji");
    for (const n of [1, 2, 3, 4]) mapping = bindInput(mapping, "button1", `key:F${n}`).mapping;
    expect(mapping.buttons.button1!.inputs).toEqual(["key:F1", "key:F2", "key:F3", "key:F4"]);
  });
});

describe("storage", () => {
  const memory = (value: string | null) => ({
    value,
    getItem() {
      return this.value;
    },
    setItem(_key: string, next: string) {
      this.value = next;
    },
  });

  test("round-trips edits for every preset", () => {
    const store = memory(null);
    const saved = load(store);
    saved.active = "dji";
    saved.mappings.dji.buttons.button1!.single = { type: "approve" };
    expect(save(store, saved)).toBe(true);
    expect(load(store)).toEqual(saved);
  });

  test("damaged data falls back to the presets", () => {
    for (const value of ["{", "7", '{"active":"x","mappings":{"dji":{}}}']) {
      expect(load(memory(value))).toEqual(load(undefined));
    }
  });

  test("a full or blocked store does not throw", () => {
    const store = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(save(store, load(store))).toBe(false);
  });
});

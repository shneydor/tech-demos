import { bindingLabel, isInputBinding } from "./inputs";
import {
  ACTION_IDS,
  GESTURES,
  LAYOUT_IDS,
  type Action,
  type ActionId,
  type ButtonMapping,
  type Gesture,
  type InputBinding,
  type LayoutId,
  type MacroStep,
  type Mapping,
} from "./types";

export const LIMITS = {
  doubleMs: { min: 150, max: 600 },
  longMs: { min: 300, max: 1500 },
  waitMs: { min: 0, max: 10_000 },
  steps: 12,
  inputs: 4,
  name: 60,
  fileBytes: 64 * 1024,
} as const;

export interface LayoutButton {
  id: string;
  label: string;
}

export const LAYOUTS: Record<LayoutId, { label: string; buttons: LayoutButton[] }> = {
  dji: {
    label: "DJI mic style (2 buttons)",
    buttons: [
      { id: "button1", label: "Button 1" },
      { id: "button2", label: "Button 2" },
    ],
  },
  remote: {
    label: "Apple TV remote",
    buttons: [
      { id: "select", label: "Select" },
      { id: "back", label: "Back" },
      { id: "tv", label: "TV" },
      { id: "play", label: "Play/Pause" },
      { id: "volumeUp", label: "Volume up" },
      { id: "volumeDown", label: "Volume down" },
    ],
  },
  macropad: {
    label: "Macro pad 6 keys",
    buttons: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `key${n}`, label: `Key ${n}` })),
  },
};

export function buttonLabel(layout: LayoutId, id: string): string {
  return LAYOUTS[layout].buttons.find((button) => button.id === id)?.label ?? id;
}

const none: Action = { type: "none" };

const PROMPT_MACRO: Action = {
  type: "macro",
  name: "Dictate, send, approve",
  steps: [
    { action: "dictate", waitMs: 0 },
    { action: "dictate", waitMs: 2600 },
    { action: "send", waitMs: 400 },
    { action: "approve", waitMs: 1800 },
  ],
};

const APPROVE_MACRO: Action = {
  type: "macro",
  name: "Approve and show editor",
  steps: [
    { action: "approve", waitMs: 0 },
    { action: "switch", waitMs: 500 },
  ],
};

type PresetButton = Partial<Record<Gesture, Action | ActionId>>;

const PRESETS: Record<LayoutId, Record<string, PresetButton>> = {
  dji: {
    button1: { single: "dictate" },
    button2: { single: "send", double: "undo" },
  },
  remote: {
    select: { single: "click" },
    back: { single: "undo" },
    tv: { single: "switch", long: PROMPT_MACRO },
    play: { single: "dictate", double: "send", long: APPROVE_MACRO },
    volumeUp: { single: "approve" },
    volumeDown: { single: "newline" },
  },
  macropad: {
    key1: { single: "dictate" },
    key2: { single: "send" },
    key3: { single: "undo" },
    key4: { single: "approve", double: "newline" },
    key5: { single: "switch" },
    key6: { single: PROMPT_MACRO },
  },
};

/** A fresh copy each time, with number keys bound in button order. */
export function presetMapping(layout: LayoutId): Mapping {
  const toAction = (value?: Action | ActionId): Action =>
    structuredClone(typeof value === "string" ? { type: value } : (value ?? none));
  const buttons: Record<string, ButtonMapping> = {};
  LAYOUTS[layout].buttons.forEach(({ id }, index) => {
    const preset = PRESETS[layout][id] ?? {};
    buttons[id] = {
      inputs: [`key:Digit${index + 1}`],
      single: toAction(preset.single),
      double: toAction(preset.double),
      long: toAction(preset.long),
    };
  });
  return {
    format: "remoteflow-mapper",
    version: 1,
    name: LAYOUTS[layout].label,
    layout,
    timing: { doubleMs: 280, longMs: 550 },
    buttons,
  };
}

export type ParseResult = { ok: true; mapping: Mapping } | { ok: false; errors: string[] };

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value);

/** Checks untrusted data and rebuilds it field by field, so unknown keys never get through. */
export function validateMapping(data: unknown): ParseResult {
  const errors: string[] = [];
  if (!isObject(data)) return { ok: false, errors: ["The file is not a mapping object."] };
  if (data.format !== "remoteflow-mapper") {
    return { ok: false, errors: ['format: expected "remoteflow-mapper".'] };
  }
  if (data.version !== 1) return { ok: false, errors: ["version: only version 1 is supported."] };
  if (!isOneOf(LAYOUT_IDS, data.layout)) {
    return { ok: false, errors: [`layout: expected one of ${LAYOUT_IDS.join(", ")}.`] };
  }
  const layout = data.layout;

  const integer = (value: unknown, range: { min: number; max: number }, path: string): number => {
    if (Number.isInteger(value) && (value as number) >= range.min && (value as number) <= range.max) {
      return value as number;
    }
    errors.push(`${path}: expected a whole number from ${range.min} to ${range.max}.`);
    return range.min;
  };

  const text = (value: unknown, path: string): string => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (trimmed.length > 0 && trimmed.length <= LIMITS.name) return trimmed;
    errors.push(`${path}: expected 1 to ${LIMITS.name} characters.`);
    return "";
  };

  const parseAction = (value: unknown, path: string): Action => {
    if (value === undefined) return { type: "none" };
    if (!isObject(value)) {
      errors.push(`${path}: expected an action object.`);
      return { type: "none" };
    }
    if (value.type === "none") return { type: "none" };
    if (isOneOf(ACTION_IDS, value.type)) return { type: value.type };
    if (value.type !== "macro") {
      errors.push(`${path}.type: unknown action ${JSON.stringify(value.type) ?? "(missing)"}.`);
      return { type: "none" };
    }
    const name = text(value.name, `${path}.name`);
    if (!Array.isArray(value.steps) || value.steps.length < 1 || value.steps.length > LIMITS.steps) {
      errors.push(`${path}.steps: expected 1 to ${LIMITS.steps} steps.`);
      return { type: "none" };
    }
    const steps = value.steps.map((step: unknown, index): MacroStep => {
      const stepPath = `${path}.steps[${index}]`;
      const fields = isObject(step) ? step : {};
      if (!isOneOf(ACTION_IDS, fields.action)) {
        errors.push(`${stepPath}.action: unknown action ${JSON.stringify(fields.action) ?? "(missing)"}.`);
      }
      return {
        action: fields.action as ActionId,
        waitMs: integer(fields.waitMs, LIMITS.waitMs, `${stepPath}.waitMs`),
      };
    });
    return { type: "macro", name, steps };
  };

  const name = text(data.name, "name");
  const timingFields = isObject(data.timing) ? data.timing : {};
  const timing = {
    doubleMs: integer(timingFields.doubleMs, LIMITS.doubleMs, "timing.doubleMs"),
    longMs: integer(timingFields.longMs, LIMITS.longMs, "timing.longMs"),
  };

  if (!isObject(data.buttons)) errors.push("buttons: expected an object.");
  const buttonFields = isObject(data.buttons) ? data.buttons : {};
  const known = LAYOUTS[layout].buttons.map((button) => button.id);
  for (const id of Object.keys(buttonFields)) {
    if (!known.includes(id)) errors.push(`buttons.${id}: this layout has no such button.`);
  }

  const owners = new Map<InputBinding, string>();
  const buttons: Record<string, ButtonMapping> = {};
  for (const id of known) {
    const path = `buttons.${id}`;
    const value = Object.hasOwn(buttonFields, id) ? buttonFields[id] : {};
    if (!isObject(value)) {
      errors.push(`${path}: expected an object.`);
      continue;
    }
    const rawInputs = value.inputs ?? [];
    const inputs: InputBinding[] = [];
    if (!Array.isArray(rawInputs) || rawInputs.length > LIMITS.inputs) {
      errors.push(`${path}.inputs: expected a list of up to ${LIMITS.inputs} inputs.`);
    } else {
      rawInputs.forEach((input: unknown, index) => {
        if (!isInputBinding(input)) {
          errors.push(`${path}.inputs[${index}]: not a valid key or gamepad button.`);
        } else if (owners.has(input)) {
          errors.push(`${path}.inputs[${index}]: ${bindingLabel(input)} is already used by ${owners.get(input)}.`);
        } else {
          owners.set(input, id);
          inputs.push(input);
        }
      });
    }
    const actions = Object.fromEntries(
      GESTURES.map((gesture) => [gesture, parseAction(value[gesture], `${path}.${gesture}`)]),
    ) as Record<Gesture, Action>;
    buttons[id] = { inputs, ...actions };
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    mapping: { format: "remoteflow-mapper", version: 1, name, layout, timing, buttons },
  };
}

export function parseMapping(json: string): ParseResult {
  if (json.length > LIMITS.fileBytes) return { ok: false, errors: ["The file is larger than 64 KB."] };
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, errors: ["This is not valid JSON."] };
  }
  return validateMapping(data);
}

export function serializeMapping(mapping: Mapping): string {
  return `${JSON.stringify(mapping, null, 2)}\n`;
}

export function findButton(mapping: Mapping, input: InputBinding): string | undefined {
  return Object.keys(mapping.buttons).find((id) => mapping.buttons[id]?.inputs.includes(input));
}

/** Gives an input to one button and takes it away from any other. */
export function bindInput(
  mapping: Mapping,
  buttonId: string,
  input: InputBinding,
): { mapping: Mapping; movedFrom?: string } {
  const owner = findButton(mapping, input);
  if (owner === buttonId) return { mapping };
  const buttons = Object.fromEntries(
    Object.entries(mapping.buttons).map(([id, button]) => {
      const inputs = button.inputs.filter((existing) => existing !== input);
      if (id === buttonId) inputs.push(input);
      return [id, { ...button, inputs: inputs.slice(-LIMITS.inputs) }];
    }),
  );
  return { mapping: { ...mapping, buttons }, movedFrom: owner };
}

export function updateButton(mapping: Mapping, id: string, patch: Partial<ButtonMapping>): Mapping {
  const current = mapping.buttons[id];
  if (!current) return mapping;
  return { ...mapping, buttons: { ...mapping.buttons, [id]: { ...current, ...patch } } };
}

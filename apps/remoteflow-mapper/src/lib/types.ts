export const ACTION_IDS = ["dictate", "send", "undo", "newline", "approve", "switch", "click"] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export const ACTION_LABELS: Record<ActionId, string> = {
  dictate: "Toggle dictation",
  send: "Send prompt",
  undo: "Undo",
  newline: "New line",
  approve: "Approve",
  switch: "Switch app",
  click: "Click at cursor",
};

export interface MacroStep {
  action: ActionId;
  /** Pause before this step runs. */
  waitMs: number;
}

export type Action =
  | { type: "none" }
  | { type: ActionId }
  | { type: "macro"; name: string; steps: MacroStep[] };

export const GESTURES = ["single", "double", "long"] as const;
export type Gesture = (typeof GESTURES)[number];

export const GESTURE_LABELS: Record<Gesture, string> = {
  single: "Single press",
  double: "Double press",
  long: "Long press",
};

export const LAYOUT_IDS = ["dji", "remote", "macropad"] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

/** `key:Ctrl+Shift+F13` or `gamepad:0`. */
export type InputBinding = string;

export interface ButtonMapping extends Record<Gesture, Action> {
  inputs: InputBinding[];
}

export interface Timing {
  /** Longest gap between the first release and the second press. */
  doubleMs: number;
  /** How long a button is held before it counts as a long press. */
  longMs: number;
}

export interface Mapping {
  format: "remoteflow-mapper";
  version: 1;
  name: string;
  layout: LayoutId;
  timing: Timing;
  buttons: Record<string, ButtonMapping>;
}

export type InputSource = "on-screen" | "keyboard" | "gamepad" | "mock desktop";

export function actionLabel(action: Action): string {
  if (action.type === "none") return "No action";
  if (action.type === "macro") return action.name;
  return ACTION_LABELS[action.type];
}

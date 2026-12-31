import {
  initialAssistant,
  stepAssistant,
  type AppId,
  type AssistantEvent,
  type AssistantState,
  type StepResult,
} from "./lib/assistant";
import { Dictation, speechAvailable, type VoiceSource } from "./lib/dictation";
import { GestureDetector } from "./lib/gestures";
import {
  bindingLabel,
  firesWhileTyping,
  gamepadBinding,
  gamepadEdges,
  isModifier,
  keyBinding,
  keyId,
  stickAxis,
} from "./lib/inputs";
import { runMacro } from "./lib/macro";
import { bindInput, buttonLabel, findButton, LAYOUTS, presetMapping } from "./lib/mapping";
import { browserStore, load, save, type Saved } from "./lib/storage";
import {
  ACTION_LABELS,
  actionLabel,
  GESTURE_LABELS,
  type Action,
  type ActionId,
  type Gesture,
  type InputBinding,
  type InputSource,
  type LayoutId,
  type Mapping,
} from "./lib/types";

export interface LogEntry {
  id: number;
  time: Date;
  source: InputSource | "macro" | "app";
  input: string;
  action: string;
  result: string;
  tone: "normal" | "muted" | "live";
}

export interface Snapshot {
  saved: Saved;
  assistant: AssistantState;
  log: LogEntry[];
  selected: string;
  held: string[];
  last: { id: number; input: string; action: string; result: string } | null;
  capture: { button: string; note: string } | null;
  gamepads: string[];
  macro: { key: string; name: string; step: number; total: number } | null;
  voice: { preferred: VoiceSource; live: VoiceSource | "waiting" | null; notice: string };
  storageOk: boolean;
}

/** The mock desktop registers itself so the engine can move and click its cursor. */
export interface VirtualCursor {
  move(dx: number, dy: number): void;
  /** Clicks what is under the cursor and returns its name. */
  click(): string | null;
}

const LOG_LIMIT = 200;
const REPLY_MS = 900;
const STICK_SPEED = 900;

const firstButton = (layout: LayoutId): string =>
  layout === "remote" ? "play" : LAYOUTS[layout].buttons[0]!.id;

export class Engine {
  private snapshot: Snapshot;
  private listeners = new Set<() => void>();
  private store = browserStore();
  private nextLogId = 1;

  private cursor: VirtualCursor | null = null;
  private cursorTravel = 0;
  private stickMoving = false;
  private clickResult = "";

  private macroAbort: AbortController | null = null;
  private heldKeys = new Map<string, string>();
  private pendingModifier: InputBinding | null = null;
  private swallowKeyup: string | null = null;
  /** Someone is moving through the page with Tab, so Enter and Space belong to the focused control. */
  private keyboardNavigation = false;
  private padButtons = new Map<number, boolean[]>();
  private padFrame = 0;
  private padTime = 0;

  private detector = new GestureDetector<InputSource>({
    timing: () => this.mapping.timing,
    wants: (button, gesture) => (this.mapping.buttons[button]?.[gesture].type ?? "none") !== "none",
    emit: (button, gesture, source) => this.fire(button, gesture, source),
  });

  private dictation = new Dictation({
    onListening: (live) => this.set({ voice: { ...this.snapshot.voice, live } }),
    onInterim: (text) => this.apply({ type: "dictation-interim", text }),
    onFinal: (text) => this.apply({ type: "dictation-final", text }),
    onFallback: (reason) => {
      this.set({
        voice: { preferred: "sample", live: "waiting", notice: `${reason}. Using sample text instead.` },
      });
      this.log({ source: "app", input: "Dictation", action: "Fallback", result: `${reason}. Using sample text.` });
    },
  });

  constructor() {
    const saved = load(this.store);
    this.snapshot = {
      saved,
      assistant: initialAssistant(),
      log: [],
      selected: firstButton(saved.active),
      held: [],
      last: null,
      capture: null,
      gamepads: [],
      macro: null,
      voice: { preferred: speechAvailable() ? "speech" : "sample", live: null, notice: "" },
      storageOk: this.store !== undefined,
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  get mapping(): Mapping {
    return this.snapshot.saved.mappings[this.snapshot.saved.active];
  }

  private set(patch: Partial<Snapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }

  private log(entry: Omit<LogEntry, "id" | "time" | "tone"> & { tone?: LogEntry["tone"] }): void {
    const full: LogEntry = { tone: "normal", ...entry, id: this.nextLogId++, time: new Date() };
    this.set({ log: [full, ...this.snapshot.log].slice(0, LOG_LIMIT) });
  }

  clearLog = (): void => this.set({ log: [] });

  // Mapping

  private setSaved(saved: Saved): void {
    this.set({ saved, storageOk: save(this.store, saved) });
  }

  edit = (change: (mapping: Mapping) => Mapping): void => {
    const { saved } = this.snapshot;
    this.setSaved({ ...saved, mappings: { ...saved.mappings, [saved.active]: change(this.mapping) } });
  };

  private settle(): void {
    this.detector.reset();
    this.heldKeys.clear();
    this.stopMacro();
    this.pendingModifier = null;
    this.set({ held: [], capture: null, last: null });
  }

  setLayout = (active: LayoutId): void => {
    this.settle();
    this.setSaved({ ...this.snapshot.saved, active });
    this.set({ selected: firstButton(active) });
    this.log({ source: "app", input: "Preset", action: "Load", result: LAYOUTS[active].label });
  };

  resetLayout = (): void => {
    this.settle();
    this.edit((mapping) => presetMapping(mapping.layout));
    this.log({ source: "app", input: "Preset", action: "Reset", result: LAYOUTS[this.mapping.layout].label });
  };

  importMapping = (mapping: Mapping): void => {
    this.settle();
    const { saved } = this.snapshot;
    this.setSaved({ active: mapping.layout, mappings: { ...saved.mappings, [mapping.layout]: mapping } });
    this.set({ selected: firstButton(mapping.layout) });
    this.log({ source: "app", input: "Mapping", action: "Import", result: `Loaded "${mapping.name}"` });
  };

  select = (selected: string): void => this.set({ selected, capture: null });

  // Presses

  press = (button: string, source: InputSource): void => {
    if (!this.mapping.buttons[button]) return;
    if (source === "on-screen") this.set({ selected: button, capture: null });
    if (!this.snapshot.held.includes(button)) this.set({ held: [...this.snapshot.held, button] });
    this.detector.down(button, source);
  };

  release = (button: string): void => {
    this.set({ held: this.snapshot.held.filter((id) => id !== button) });
    this.detector.up(button);
  };

  cancelPress = (button: string): void => {
    this.set({ held: this.snapshot.held.filter((id) => id !== button) });
    this.detector.cancel(button);
  };

  private fire(button: string, gesture: Gesture, source: InputSource): void {
    const action: Action = this.mapping.buttons[button]?.[gesture] ?? { type: "none" };
    const input = `${buttonLabel(this.mapping.layout, button)} · ${GESTURE_LABELS[gesture].toLowerCase()}`;
    if (action.type === "macro") {
      this.toggleMacro(`${button}:${gesture}`, action, input, source);
      return;
    }
    const result = action.type === "none" ? "Nothing mapped" : this.run(action.type);
    this.report(source, input, actionLabel(action), result, action.type === "none" ? "muted" : "normal");
  }

  private report(
    source: LogEntry["source"],
    input: string,
    action: string,
    result: string,
    tone: LogEntry["tone"] = "normal",
  ): void {
    this.log({ source, input, action, result, tone });
    this.set({ last: { id: this.nextLogId, input, action, result } });
  }

  // Actions

  private apply(event: AssistantEvent): StepResult {
    const result = stepAssistant(this.snapshot.assistant, event);
    if (result.changed) this.set({ assistant: result.state });
    return result;
  }

  private stopDictation(): boolean {
    if (!this.snapshot.assistant.dictating) return false;
    this.dictation.stop();
    this.apply({ type: "dictation-stop" });
    this.set({ voice: { ...this.snapshot.voice, live: null } });
    return true;
  }

  private run(action: ActionId): string {
    switch (action) {
      case "dictate": {
        if (this.stopDictation()) return "Dictation off";
        const { voice } = this.snapshot;
        this.apply({ type: "dictation-start" });
        this.set({ voice: { ...voice, live: "waiting" } });
        this.dictation.start(voice.preferred);
        return this.snapshot.voice.live === "sample" ? "Dictation on (sample text)" : "Dictation on";
      }
      case "send": {
        const stopped = this.stopDictation();
        const { note, changed } = this.apply({ type: "send" });
        if (changed) {
          const to = this.snapshot.assistant.nextId - 1;
          setTimeout(() => this.apply({ type: "reply", to }), REPLY_MS);
        }
        return stopped ? `Dictation off. ${note}` : note;
      }
      case "undo":
        this.stopDictation();
        return this.apply({ type: "undo" }).note;
      case "newline":
      case "approve":
      case "switch":
        return this.apply({ type: action }).note;
      case "click": {
        this.clickResult = "";
        const target = this.cursor?.click();
        if (!target) return "Nothing under the cursor";
        return [`Clicked ${target}`, this.clickResult].filter(Boolean).join(". ");
      }
    }
  }

  /** A control inside the mock desktop. Clicks made by the virtual cursor are logged by the press that made them. */
  desktopAction = (action: ActionId, trusted: boolean): void => {
    this.clickResult = this.run(action);
    if (trusted) this.report("mock desktop", "Mouse or touch", ACTION_LABELS[action], this.clickResult);
  };

  openApp = (app: AppId, trusted: boolean): void => {
    const { note } = this.apply({ type: "open", app });
    if (trusted) this.report("mock desktop", "Mouse or touch", "Open app", note);
  };

  type = (text: string): void => {
    this.apply({ type: "type", text });
  };

  setVoice = (preferred: VoiceSource): void => {
    this.stopDictation();
    this.set({ voice: { preferred, live: null, notice: "" } });
  };

  // Macros

  private toggleMacro(
    key: string,
    macro: Extract<Action, { type: "macro" }>,
    input: string,
    source: InputSource,
  ): void {
    if (this.snapshot.macro?.key === key) {
      this.stopMacro();
      this.report(source, input, macro.name, "Stopped the macro");
      return;
    }
    this.stopMacro();
    const abort = new AbortController();
    this.macroAbort = abort;
    const total = macro.steps.length;
    this.set({ macro: { key, name: macro.name, step: 0, total } });
    this.report(source, input, macro.name, `Started a batch of ${total}`, "live");
    void runMacro(
      macro.steps,
      (step, index) => {
        this.set({ macro: { key, name: macro.name, step: index + 1, total } });
        this.log({
          source: "macro",
          input: `Step ${index + 1} of ${total}${step.waitMs ? ` · after ${step.waitMs} ms` : ""}`,
          action: ACTION_LABELS[step.action],
          result: this.run(step.action),
        });
      },
      abort.signal,
    ).then(() => {
      if (this.macroAbort !== abort) return;
      this.macroAbort = null;
      this.set({ macro: null });
    });
  }

  stopMacro = (): void => {
    if (!this.macroAbort) return;
    this.macroAbort.abort();
    this.macroAbort = null;
    this.stopDictation();
    this.set({ macro: null });
  };

  // Virtual cursor

  registerCursor = (cursor: VirtualCursor): (() => void) => {
    this.cursor = cursor;
    return () => {
      if (this.cursor === cursor) this.cursor = null;
    };
  };

  moveCursor = (dx: number, dy: number): void => {
    this.cursorTravel += Math.hypot(dx, dy);
    this.cursor?.move(dx, dy);
  };

  endMove = (source: InputSource, input: string): void => {
    const travel = Math.round(this.cursorTravel);
    this.cursorTravel = 0;
    if (travel > 0) this.report(source, input, "Move cursor", `Moved ${travel} px`);
  };

  // Binding

  startCapture = (button: string): void => {
    this.pendingModifier = null;
    this.set({ selected: button, capture: { button, note: "" } });
  };

  cancelCapture = (): void => this.set({ capture: null });

  private bind(input: InputBinding): void {
    const { capture } = this.snapshot;
    if (!capture) return;
    const { mapping, movedFrom } = bindInput(this.mapping, capture.button, input);
    this.edit(() => mapping);
    this.pendingModifier = null;
    this.set({ capture: null });
    const layout = this.mapping.layout;
    const moved = movedFrom ? `, moved from ${buttonLabel(layout, movedFrom)}` : "";
    this.log({
      source: input.startsWith("gamepad:") ? "gamepad" : "keyboard",
      input: bindingLabel(input),
      action: "Bind",
      result: `Now presses ${buttonLabel(layout, capture.button)}${moved}`,
    });
  }

  // Keyboard

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Tab") this.keyboardNavigation = true;
    if (event.isComposing) return;
    const id = keyId(event);

    if (this.snapshot.capture) {
      if (event.key === "Tab" || event.repeat) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") return this.cancelCapture();
      const binding = keyBinding(event);
      if (isModifier(event)) {
        this.pendingModifier = binding;
        return;
      }
      if (!binding) {
        this.set({ capture: { ...this.snapshot.capture, note: "The browser gives that key no usable name. Try another." } });
        return;
      }
      this.swallowKeyup = id;
      this.bind(binding);
      return;
    }

    if (this.heldKeys.has(id)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.repeat || document.querySelector("dialog[open]")) return;

    const target = event.target instanceof Element ? event.target : null;
    const typing = target?.closest("textarea, select, input") != null;
    if (typing && !firesWhileTyping(event)) return;
    const activates = event.key === "Enter" || event.key === " ";
    const onControl = target?.closest("button, a, summary") != null;
    if (activates && onControl && this.keyboardNavigation) return;

    const binding = keyBinding(event);
    if (!binding) return;
    const button = findButton(this.mapping, binding);
    if (button) {
      event.preventDefault();
      event.stopPropagation();
      this.heldKeys.set(id, button);
      this.press(button, "keyboard");
      return;
    }
    const movesPad = event.key.startsWith("Arrow") && target?.closest("[data-pad]") != null;
    if (isModifier(event) || (activates && onControl) || movesPad) return;
    this.log({
      source: "keyboard",
      input: bindingLabel(binding),
      action: "Not bound",
      result: "Use Bind input to assign it",
      tone: "muted",
    });
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    const id = keyId(event);
    if (this.swallowKeyup === id) {
      this.swallowKeyup = null;
      event.preventDefault();
      return;
    }
    if (this.snapshot.capture && this.pendingModifier && this.pendingModifier === keyBinding(event)) {
      this.bind(this.pendingModifier);
      return;
    }
    // macOS sends no keyup for other keys while Command is down.
    if (event.key === "Meta") {
      for (const button of this.heldKeys.values()) this.release(button);
      this.heldKeys.clear();
      return;
    }
    const button = this.heldKeys.get(id);
    if (!button) return;
    event.preventDefault();
    this.heldKeys.delete(id);
    this.release(button);
  };

  private onPointerDown = (): void => {
    this.keyboardNavigation = false;
  };

  private onBlur = (): void => {
    for (const button of this.snapshot.held) this.cancelPress(button);
    this.heldKeys.clear();
  };

  // Gamepad

  private readPads(): Gamepad[] {
    try {
      return navigator.getGamepads().filter((pad) => pad !== null);
    } catch {
      return [];
    }
  }

  private onPadChange = (): void => {
    const pads = this.readPads();
    this.set({ gamepads: pads.map((pad) => pad.id) });
    if (pads.length > 0 && !this.padFrame) {
      this.padTime = performance.now();
      this.padFrame = requestAnimationFrame(this.pollPads);
    }
  };

  private pollPads = (now: number): void => {
    const pads = this.readPads();
    const seconds = Math.min(Math.max(now - this.padTime, 0), 50) / 1000;
    this.padTime = now;

    for (const index of [...this.padButtons.keys()]) {
      if (!pads.some((pad) => pad.index === index)) {
        this.applyPadButtons(index, []);
        this.padButtons.delete(index);
      }
    }
    let x = 0;
    let y = 0;
    for (const pad of pads) {
      this.applyPadButtons(pad.index, pad.buttons.map((button) => button.pressed || button.value > 0.5));
      x += stickAxis(pad.axes[0] ?? 0);
      y += stickAxis(pad.axes[1] ?? 0);
    }
    if (x !== 0 || y !== 0) {
      this.stickMoving = true;
      this.moveCursor(x * STICK_SPEED * seconds, y * STICK_SPEED * seconds);
    } else if (this.stickMoving) {
      this.stickMoving = false;
      this.endMove("gamepad", "Left stick");
    }
    this.padFrame = pads.length > 0 ? requestAnimationFrame(this.pollPads) : 0;
  };

  private applyPadButtons(index: number, next: boolean[]): void {
    const { down, up } = gamepadEdges(this.padButtons.get(index) ?? [], next);
    this.padButtons.set(index, next);
    for (const number of down) {
      const input = gamepadBinding(number);
      if (this.snapshot.capture) {
        this.bind(input);
        continue;
      }
      const button = findButton(this.mapping, input);
      if (button) {
        this.heldKeys.set(`${index}:${input}`, button);
        this.press(button, "gamepad");
      } else {
        this.log({
          source: "gamepad",
          input: bindingLabel(input),
          action: "Not bound",
          result: "Use Bind input to assign it",
          tone: "muted",
        });
      }
    }
    for (const number of up) {
      const key = `${index}:${gamepadBinding(number)}`;
      const button = this.heldKeys.get(key);
      if (!button) continue;
      this.heldKeys.delete(key);
      this.release(button);
    }
  }

  /** Starts listening to real devices. Returns the matching cleanup. */
  attach = (): (() => void) => {
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("keydown", this.onKeyDown, { capture: true, signal });
    window.addEventListener("keyup", this.onKeyUp, { capture: true, signal });
    window.addEventListener("pointerdown", this.onPointerDown, { capture: true, signal });
    window.addEventListener("blur", this.onBlur, { signal });
    window.addEventListener("gamepadconnected", this.onPadChange, { signal });
    window.addEventListener("gamepaddisconnected", this.onPadChange, { signal });
    this.onPadChange();
    return () => {
      controller.abort();
      cancelAnimationFrame(this.padFrame);
      this.padFrame = 0;
      this.settle();
      this.stopDictation();
    };
  };
}

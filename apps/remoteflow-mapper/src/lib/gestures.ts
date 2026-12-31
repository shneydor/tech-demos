import type { Gesture, Timing } from "./types";

export interface Clock {
  now(): number;
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const browserClock: Clock = {
  now: () => performance.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

interface PressState<S> {
  held: boolean;
  /** The current hold already produced a gesture, so its release is silent. */
  consumed: boolean;
  downAt: number;
  upAt: number;
  source: S;
  longTimer?: unknown;
  singleTimer?: unknown;
}

export interface DetectorOptions<S> {
  timing: () => Timing;
  /** A single press only waits for a second one when the button maps a double press. */
  wants: (button: string, gesture: "double" | "long") => boolean;
  emit: (button: string, gesture: Gesture, source: S) => void;
  clock?: Clock;
}

/**
 * Turns raw down/up edges into single, double and long presses.
 *
 * Elapsed time is checked as well as the timers, so a busy main thread that
 * delays a timer cannot turn a long hold into a tap.
 */
export class GestureDetector<S> {
  private presses = new Map<string, PressState<S>>();
  private options: DetectorOptions<S>;
  private clock: Clock;

  constructor(options: DetectorOptions<S>) {
    this.options = options;
    this.clock = options.clock ?? browserClock;
  }

  down(button: string, source: S): void {
    const { wants, emit, timing } = this.options;
    const now = this.clock.now();
    const previous = this.presses.get(button);
    if (previous?.held) return;

    if (previous?.singleTimer !== undefined) {
      this.clock.clear(previous.singleTimer);
      previous.singleTimer = undefined;
      if (now - previous.upAt <= timing().doubleMs) {
        previous.held = true;
        previous.consumed = true;
        emit(button, "double", source);
        return;
      }
      emit(button, "single", previous.source);
    }

    const press: PressState<S> = { held: true, consumed: false, downAt: now, upAt: 0, source };
    this.presses.set(button, press);
    if (wants(button, "long")) {
      press.longTimer = this.clock.set(() => {
        press.longTimer = undefined;
        press.consumed = true;
        emit(button, "long", source);
      }, timing().longMs);
    }
  }

  up(button: string): void {
    const { wants, emit, timing } = this.options;
    const press = this.presses.get(button);
    if (!press?.held) return;
    press.held = false;
    press.upAt = this.clock.now();
    const longPending = press.longTimer !== undefined;
    this.clearLong(press);
    if (press.consumed) return;

    if (longPending && press.upAt - press.downAt >= timing().longMs) {
      emit(button, "long", press.source);
      return;
    }
    if (wants(button, "double")) {
      press.singleTimer = this.clock.set(() => {
        press.singleTimer = undefined;
        emit(button, "single", press.source);
      }, timing().doubleMs);
      return;
    }
    emit(button, "single", press.source);
  }

  /** Drop the current hold without producing a gesture, e.g. when a press turns into a drag. */
  cancel(button: string): void {
    const press = this.presses.get(button);
    if (!press?.held) return;
    press.held = false;
    press.consumed = true;
    this.clearLong(press);
  }

  reset(): void {
    for (const press of this.presses.values()) {
      this.clearLong(press);
      if (press.singleTimer !== undefined) this.clock.clear(press.singleTimer);
    }
    this.presses.clear();
  }

  private clearLong(press: PressState<S>): void {
    if (press.longTimer === undefined) return;
    this.clock.clear(press.longTimer);
    press.longTimer = undefined;
  }
}

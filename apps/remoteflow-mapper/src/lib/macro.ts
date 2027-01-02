import type { MacroStep } from "./types";

/** Resolves true after `ms`, or false as soon as the signal aborts. */
export type Sleep = (ms: number, signal: AbortSignal) => Promise<boolean>;

export const sleep: Sleep = (ms, signal) =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve(false);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });

export interface MacroResult {
  completed: boolean;
  stepsRun: number;
}

/** Runs steps in order, waiting before each one. Stops cleanly when aborted. */
export async function runMacro(
  steps: readonly MacroStep[],
  run: (step: MacroStep, index: number) => void,
  signal: AbortSignal,
  wait: Sleep = sleep,
): Promise<MacroResult> {
  let stepsRun = 0;
  for (const step of steps) {
    if (signal.aborted) break;
    if (step.waitMs > 0 && !(await wait(step.waitMs, signal))) break;
    run(step, stepsRun);
    stepsRun += 1;
  }
  return { completed: stepsRun === steps.length, stepsRun };
}

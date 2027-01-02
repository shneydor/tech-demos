import { expect, test } from "bun:test";
import { runMacro, sleep, type Sleep } from "./macro";
import type { MacroStep } from "./types";

const steps: MacroStep[] = [
  { action: "dictate", waitMs: 0 },
  { action: "send", waitMs: 400 },
  { action: "approve", waitMs: 1500 },
];

test("runs steps in order and waits before each", async () => {
  const trace: string[] = [];
  const wait: Sleep = async (ms) => {
    trace.push(`wait ${ms}`);
    return true;
  };
  const result = await runMacro(steps, (s, i) => trace.push(`${i} ${s.action}`), new AbortController().signal, wait);
  expect(trace).toEqual(["0 dictate", "wait 400", "1 send", "wait 1500", "2 approve"]);
  expect(result).toEqual({ completed: true, stepsRun: 3 });
});

test("abort during a wait stops before the next step", async () => {
  const controller = new AbortController();
  const ran: string[] = [];
  const running = runMacro(
    [{ action: "dictate", waitMs: 0 }, { action: "send", waitMs: 60_000 }],
    (s) => ran.push(s.action),
    controller.signal,
  );
  controller.abort();
  expect(await running).toEqual({ completed: false, stepsRun: 1 });
  expect(ran).toEqual(["dictate"]);
});

test("a step that aborts the macro stops the steps after it, even with no wait", async () => {
  const controller = new AbortController();
  const ran: string[] = [];
  const result = await runMacro(
    [{ action: "undo", waitMs: 0 }, { action: "send", waitMs: 0 }],
    (s) => {
      ran.push(s.action);
      controller.abort();
    },
    controller.signal,
  );
  expect(ran).toEqual(["undo"]);
  expect(result.completed).toBe(false);
});

test("real sleep lasts at least the requested time", async () => {
  const start = performance.now();
  expect(await sleep(30, new AbortController().signal)).toBe(true);
  expect(performance.now() - start).toBeGreaterThanOrEqual(28);
});

test("sleep returns false at once when already aborted", async () => {
  expect(await sleep(60_000, AbortSignal.abort())).toBe(false);
});

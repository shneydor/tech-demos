import { beforeEach, describe, expect, test } from "bun:test";
import { FakeClock } from "./fakeClock";
import { GestureDetector } from "./gestures";

const timing = { doubleMs: 280, longMs: 550 };

let clock: FakeClock;
let events: string[];

function detector(wants: { double?: boolean; long?: boolean }) {
  return new GestureDetector<string>({
    clock,
    timing: () => timing,
    wants: (_button, gesture) => wants[gesture] ?? false,
    emit: (button, gesture, source) => events.push(`${button}:${gesture}:${source}@${clock.now()}`),
  });
}

beforeEach(() => {
  clock = new FakeClock();
  events = [];
});

describe("single press", () => {
  test("fires on release with no delay when no double press is mapped", () => {
    const d = detector({ long: true });
    d.down("a", "kb");
    clock.advance(80);
    d.up("a");
    expect(events).toEqual(["a:single:kb@80"]);
  });

  test("waits out the double window when a double press is mapped", () => {
    const d = detector({ double: true });
    d.down("a", "kb");
    clock.advance(80);
    d.up("a");
    clock.advance(279);
    expect(events).toEqual([]);
    clock.advance(1);
    expect(events).toEqual(["a:single:kb@360"]);
  });

  test("a long hold is still a single press when no long press is mapped", () => {
    const d = detector({});
    d.down("a", "kb");
    clock.advance(2000);
    d.up("a");
    expect(events).toEqual(["a:single:kb@2000"]);
  });
});

describe("double press", () => {
  test("fires once on the second press and never as a single", () => {
    const d = detector({ double: true });
    d.down("a", "kb");
    d.up("a");
    clock.advance(280 - 1);
    d.down("a", "kb");
    clock.advance(50);
    d.up("a");
    clock.advance(1000);
    expect(events).toEqual(["a:double:kb@279"]);
  });

  test("two slow presses are two singles", () => {
    const d = detector({ double: true });
    d.down("a", "kb");
    d.up("a");
    clock.advance(281);
    d.down("a", "kb");
    d.up("a");
    clock.advance(280);
    expect(events).toEqual(["a:single:kb@280", "a:single:kb@561"]);
  });

  test("two buttons do not combine", () => {
    const d = detector({ double: true });
    d.down("a", "kb");
    d.up("a");
    clock.advance(50);
    d.down("b", "kb");
    d.up("b");
    clock.advance(500);
    expect(events).toEqual(["a:single:kb@280", "b:single:kb@330"]);
  });

  test("holding the second press does not add a long press", () => {
    const d = detector({ double: true, long: true });
    d.down("a", "kb");
    d.up("a");
    clock.advance(100);
    d.down("a", "kb");
    clock.advance(2000);
    d.up("a");
    clock.advance(1000);
    expect(events).toEqual(["a:double:kb@100"]);
  });
});

describe("long press", () => {
  test("fires at the threshold while held, and release is silent", () => {
    const d = detector({ double: true, long: true });
    d.down("a", "kb");
    clock.advance(549);
    expect(events).toEqual([]);
    clock.advance(1);
    expect(events).toEqual(["a:long:kb@550"]);
    d.up("a");
    clock.advance(1000);
    expect(events).toHaveLength(1);
  });

  test("releasing just before the threshold is a single press", () => {
    const d = detector({ long: true });
    d.down("a", "kb");
    clock.advance(549);
    d.up("a");
    clock.advance(1000);
    expect(events).toEqual(["a:single:kb@549"]);
  });

  test("key repeat while held does not restart the timer", () => {
    const d = detector({ long: true });
    d.down("a", "kb");
    clock.advance(300);
    d.down("a", "kb");
    clock.advance(250);
    expect(events).toEqual(["a:long:kb@550"]);
  });
});

describe("late timers", () => {
  test("a long hold is long even if its timer never got to run", () => {
    const d = detector({ long: true });
    d.down("a", "kb");
    clock.stall(700);
    d.up("a");
    clock.advance(0);
    expect(events).toEqual(["a:long:kb@700"]);
  });

  test("a second press after the window is not a double", () => {
    const d = detector({ double: true });
    d.down("a", "kb");
    d.up("a");
    clock.stall(400);
    d.down("a", "pad");
    d.up("a");
    clock.advance(280);
    expect(events).toEqual(["a:single:kb@400", "a:single:pad@680"]);
  });
});

test("cancel drops the press, so a drag never clicks", () => {
  const d = detector({ long: true });
  d.down("a", "kb");
  clock.advance(100);
  d.cancel("a");
  d.up("a");
  clock.advance(1000);
  expect(events).toEqual([]);
});

test("reset drops pending singles and long presses", () => {
  const d = detector({ double: true, long: true });
  d.down("a", "kb");
  d.up("a");
  d.down("b", "kb");
  d.reset();
  clock.advance(1000);
  expect(events).toEqual([]);
});

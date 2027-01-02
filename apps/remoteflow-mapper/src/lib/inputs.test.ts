import { expect, test } from "bun:test";
import { bindingLabel, firesWhileTyping, gamepadEdges, isInputBinding, keyBinding, stickAxis } from "./inputs";

const key = (code: string, extra = {}) => ({
  code,
  key: code,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  ...extra,
});

test("keys and combinations get a stable name", () => {
  expect(keyBinding(key("F13"))).toBe("key:F13");
  expect(keyBinding(key("KeyK", { shiftKey: true, ctrlKey: true }))).toBe("key:Ctrl+Shift+KeyK");
  expect(keyBinding(key("ShiftLeft", { shiftKey: true }))).toBe("key:ShiftLeft");
  expect(keyBinding(key("", { key: "MediaPlayPause" }))).toBe("key:MediaPlayPause");
});

test("Tab, Escape and unnamed keys cannot be bound", () => {
  expect(keyBinding(key("Tab"))).toBeNull();
  expect(keyBinding(key("Escape", { shiftKey: true }))).toBeNull();
  expect(keyBinding(key("", { key: "Unidentified" }))).toBeNull();
  expect(keyBinding(key("", { key: "é" }))).toBeNull();
});

test("binding strings are checked", () => {
  for (const good of ["gamepad:0", "gamepad:63", "key:Space", "key:Ctrl+Alt+Shift+Meta+F1"]) {
    expect(isInputBinding(good)).toBe(true);
  }
  for (const bad of ["gamepad:64", "gamepad:-1", "key:", "key:Shift+Ctrl+A", "mouse:1", 5, null]) {
    expect(isInputBinding(bad)).toBe(false);
  }
});

test("labels read like keycaps", () => {
  expect(bindingLabel("key:Digit1")).toBe("1");
  expect(bindingLabel("key:Ctrl+KeyK")).toBe("Ctrl + K");
  expect(bindingLabel("key:Numpad7")).toBe("Num 7");
  expect(bindingLabel("gamepad:3")).toBe("Pad 3");
});

test("only keys that cannot be text fire while typing", () => {
  expect(firesWhileTyping(key("F13"))).toBe(true);
  expect(firesWhileTyping(key("MediaPlayPause"))).toBe(true);
  expect(firesWhileTyping(key("KeyA"))).toBe(false);
  expect(firesWhileTyping(key("KeyA", { ctrlKey: true }))).toBe(false);
  expect(firesWhileTyping(key("Enter"))).toBe(false);
});

test("gamepad edges cover presses, releases and unplugging", () => {
  expect(gamepadEdges([], [true, false])).toEqual({ down: [0], up: [] });
  expect(gamepadEdges([true, false], [true, true])).toEqual({ down: [1], up: [] });
  expect(gamepadEdges([true, true], [])).toEqual({ down: [], up: [0, 1] });
});

test("stick drift inside the dead zone is ignored", () => {
  expect(stickAxis(0.1)).toBe(0);
  expect(stickAxis(NaN)).toBe(0);
  expect(stickAxis(1)).toBe(1);
  expect(stickAxis(-1)).toBe(-1);
  expect(stickAxis(0.19)).toBeLessThan(0.02);
});

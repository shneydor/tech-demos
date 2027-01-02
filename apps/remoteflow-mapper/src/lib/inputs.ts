import type { InputBinding } from "./types";

export interface KeyLike {
  code: string;
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}

const MODIFIER_CODE = /^(Control|Alt|Shift|Meta|OS)(Left|Right)?$/;
const KEY_BINDING = /^key:(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Meta\+)?([A-Za-z][A-Za-z0-9]{0,39})$/;
const GAMEPAD_BINDING = /^gamepad:(\d|[1-5]\d|6[0-3])$/;
/** Reserved so the page stays usable from a keyboard. */
const RESERVED_CODES = new Set(["Tab", "Escape"]);

export function isModifier(event: Pick<KeyLike, "code">): boolean {
  return MODIFIER_CODE.test(event.code);
}

/** Some media keys arrive without a `code`, so fall back to the key name. */
export function keyId(event: Pick<KeyLike, "code" | "key">): string {
  return event.code && event.code !== "Unidentified" ? event.code : event.key;
}

/** Returns null for keys that cannot be bound. */
export function keyBinding(event: KeyLike): InputBinding | null {
  const id = keyId(event);
  const modifiers = isModifier(event)
    ? ""
    : [
        event.ctrlKey && "Ctrl+",
        event.altKey && "Alt+",
        event.shiftKey && "Shift+",
        event.metaKey && "Meta+",
      ]
        .filter(Boolean)
        .join("");
  const binding = `key:${modifiers}${id}`;
  return isInputBinding(binding) ? binding : null;
}

export function gamepadBinding(button: number): InputBinding {
  return `gamepad:${button}`;
}

export function isInputBinding(value: unknown): value is InputBinding {
  if (typeof value !== "string") return false;
  if (GAMEPAD_BINDING.test(value)) return true;
  const code = KEY_BINDING.exec(value)?.[1];
  return code !== undefined && code !== "Unidentified" && !RESERVED_CODES.has(code);
}

const KEY_NAMES: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  PageUp: "Page Up",
  PageDown: "Page Down",
  Period: ".",
  Comma: ",",
  Slash: "/",
  Minus: "-",
  Equal: "=",
};

export function bindingLabel(binding: InputBinding): string {
  if (binding.startsWith("gamepad:")) return `Pad ${binding.slice(8)}`;
  const parts = binding.slice(4).split("+");
  const code = parts.pop() ?? "";
  const name = KEY_NAMES[code] ?? code.replace(/^(Key|Digit)(?=.$)/, "").replace(/^Numpad(?=.)/, "Num ");
  return [...parts, name].join(" + ");
}

/**
 * While someone types in a field, only keys that cannot be text or editing
 * commands still act as controller buttons.
 */
export function firesWhileTyping(event: KeyLike): boolean {
  return /^(F\d{1,2}|Media\w+|AudioVolume\w+)$/.test(keyId(event));
}

/** Button indexes that changed between two gamepad polls. */
export function gamepadEdges(
  previous: readonly boolean[],
  next: readonly boolean[],
): { down: number[]; up: number[] } {
  const down: number[] = [];
  const up: number[] = [];
  for (let i = 0; i < Math.max(previous.length, next.length); i += 1) {
    const was = previous[i] ?? false;
    const is = next[i] ?? false;
    if (is && !was) down.push(i);
    if (was && !is) up.push(i);
  }
  return { down, up };
}

const STICK_DEADZONE = 0.18;

/** Rescales a stick axis so motion starts at zero just outside the dead zone. */
export function stickAxis(value: number): number {
  const magnitude = Math.abs(value);
  if (!(magnitude > STICK_DEADZONE)) return 0;
  return (Math.sign(value) * (Math.min(magnitude, 1) - STICK_DEADZONE)) / (1 - STICK_DEADZONE);
}

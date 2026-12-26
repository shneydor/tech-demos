import type { Controls } from "./game/physics";
import type { FlipId } from "./game/tricks";

type Hold = "push" | "brake" | "left" | "right" | "ollie" | "grind";
export type Press = { kind: "trick"; id: FlipId } | { kind: "reset" | "pause" | "help" | "sound" | "beat" | "confirm" };

const HOLD_KEYS: Record<string, Hold> = {
  KeyW: "push",
  ArrowUp: "push",
  KeyS: "brake",
  ArrowDown: "brake",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  Space: "ollie",
  ShiftLeft: "grind",
  ShiftRight: "grind",
};

const PRESS_KEYS: Record<string, Press> = {
  KeyJ: { kind: "trick", id: "kickflip" },
  KeyZ: { kind: "trick", id: "kickflip" },
  KeyK: { kind: "trick", id: "heelflip" },
  KeyX: { kind: "trick", id: "heelflip" },
  KeyL: { kind: "trick", id: "shuvit" },
  KeyC: { kind: "trick", id: "shuvit" },
  KeyR: { kind: "reset" },
  KeyP: { kind: "pause" },
  Escape: { kind: "pause" },
  KeyH: { kind: "help" },
  KeyM: { kind: "sound" },
  KeyB: { kind: "beat" },
  Enter: { kind: "confirm" },
};

/** Keyboard and touch buttons, merged into one set of controls. */
export class Input {
  /** Set by the game. While false, keys keep their normal page behavior. */
  capturing = false;
  touch = false;
  private keys = new Map<string, Hold>();
  private fingers = new Map<number, Hold>();
  private onPress: (press: Press) => void;

  constructor(onPress: (press: Press) => void, onTouch: () => void) {
    this.onPress = onPress;
    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const hold = HOLD_KEYS[e.code];
      const press = PRESS_KEYS[e.code];
      if (this.capturing && (hold || press)) e.preventDefault();
      if (hold && this.capturing) this.keys.set(e.code, hold);
      if (press && !e.repeat) this.onPress(press);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.release());
    window.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch" || this.touch) return;
      this.touch = true;
      onTouch();
    });
  }

  bindButtons(root: HTMLElement): void {
    for (const button of root.querySelectorAll<HTMLElement>("[data-hold]")) {
      const hold = button.dataset.hold as Hold;
      const end = (e: PointerEvent) => {
        this.fingers.delete(e.pointerId);
        button.classList.remove("down");
      };
      button.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        this.fingers.set(e.pointerId, hold);
        button.classList.add("down");
      });
      button.addEventListener("pointerup", end);
      button.addEventListener("pointercancel", end);
      button.addEventListener("lostpointercapture", end);
    }
    for (const button of root.querySelectorAll<HTMLElement>("[data-trick]")) {
      button.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.onPress({ kind: "trick", id: button.dataset.trick as FlipId });
      });
    }
    root.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  release(): void {
    this.keys.clear();
    this.fingers.clear();
  }

  read(speed: number): Controls {
    const held = new Set<Hold>([...this.keys.values(), ...this.fingers.values()]);
    const brake = held.has("brake");
    // One thumb cannot push and steer at once, so touch players keep a cruising pace.
    const cruise = this.touch && speed < 7.5;
    return {
      push: held.has("push") || (cruise && !brake),
      brake,
      steer: Number(held.has("left")) - Number(held.has("right")),
      ollie: held.has("ollie"),
      grind: held.has("grind"),
    };
  }
}

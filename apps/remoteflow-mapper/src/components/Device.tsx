import { ChevronLeft, Minus, Play, Plus, Tv } from "lucide-react";
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { Engine, Snapshot } from "../engine";
import { bindingLabel } from "../lib/inputs";
import { buttonLabel } from "../lib/mapping";
import { actionLabel, type Mapping } from "../lib/types";
import { ActionIcon } from "./icons";

const DRAG_THRESHOLD = 5;
const ARROW_STEP = 24;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

interface DeviceProps {
  engine: Engine;
  snapshot: Snapshot;
  mapping: Mapping;
}

interface PressButtonProps extends DeviceProps {
  id: string;
  className: string;
  children: ReactNode;
}

/** Enter and Space press and release like a finger, so long and double presses work from a keyboard. */
function keyHandlers(engine: Engine, id: string) {
  const isPress = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";
  return {
    onKeyDown: (event: KeyboardEvent) => {
      if (!isPress(event)) return;
      event.preventDefault();
      if (!event.repeat) engine.press(id, "on-screen");
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (!isPress(event)) return;
      event.preventDefault();
      engine.release(id);
    },
  };
}

function describe(mapping: Mapping, id: string): string {
  const button = mapping.buttons[id]!;
  const parts = [`${buttonLabel(mapping.layout, id)}: ${actionLabel(button.single)}`];
  if (button.double.type !== "none") parts.push(`double press, ${actionLabel(button.double)}`);
  if (button.long.type !== "none") parts.push(`long press, ${actionLabel(button.long)}`);
  return parts.join("; ");
}

function PressButton({ engine, snapshot, mapping, id, className, children }: PressButtonProps) {
  return (
    <button
      type="button"
      className={`hw ${className}`}
      data-held={snapshot.held.includes(id) || undefined}
      data-selected={snapshot.selected === id || undefined}
      data-button={id}
      aria-label={describe(mapping, id)}
      title={describe(mapping, id)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        engine.press(id, "on-screen");
      }}
      onPointerUp={() => engine.release(id)}
      onPointerCancel={() => engine.cancelPress(id)}
      onContextMenu={(event) => event.preventDefault()}
      {...keyHandlers(engine, id)}
    >
      {children}
    </button>
  );
}

function Touchpad({ engine, snapshot, mapping }: DeviceProps) {
  const drag = useRef<{ id: number; x: number; y: number; moving: boolean } | null>(null);
  const keys = keyHandlers(engine, "select");

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
    engine.press("select", "on-screen");
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    const distance = Math.hypot(dx, dy);
    if (!state.moving) {
      if (distance < DRAG_THRESHOLD) return;
      state.moving = true;
      engine.cancelPress("select");
    }
    state.x = event.clientX;
    state.y = event.clientY;
    // Fast strokes travel further, so a small pad can cross the whole desktop.
    const gain = 1.6 + Math.min(distance / 12, 1.6);
    engine.moveCursor(dx * gain, dy * gain);
  };

  const finish = (cancelled: boolean) => (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    drag.current = null;
    if (state.moving) engine.endMove("on-screen", "Touchpad · drag");
    else if (cancelled) engine.cancelPress("select");
    else engine.release("select");
  };

  return (
    <div
      className="touchpad"
      data-pad
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish(false)}
      onPointerCancel={finish(true)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <button
        type="button"
        className="hw touchpad-select"
        data-held={snapshot.held.includes("select") || undefined}
        data-selected={snapshot.selected === "select" || undefined}
        data-button="select"
        aria-label={`${describe(mapping, "select")}. Arrow keys move the virtual cursor.`}
        title="Drag to move the cursor, press to select"
        onKeyDown={(event) => {
          const arrow = ARROWS[event.key];
          if (!arrow) return keys.onKeyDown(event);
          event.preventDefault();
          engine.moveCursor(arrow[0] * ARROW_STEP, arrow[1] * ARROW_STEP);
        }}
        onKeyUp={(event) => {
          if (ARROWS[event.key]) engine.endMove("on-screen", "Touchpad · arrow keys");
          else keys.onKeyUp(event);
        }}
      />
    </div>
  );
}

function RemoteDevice(props: DeviceProps) {
  return (
    <div className="device remote">
      <Touchpad {...props} />
      <PressButton {...props} id="back" className="round">
        <ChevronLeft size={24} aria-hidden />
      </PressButton>
      <PressButton {...props} id="tv" className="round">
        <Tv size={20} aria-hidden />
      </PressButton>
      <PressButton {...props} id="play" className="tall">
        <Play size={18} aria-hidden />
        <span className="pause-bars" aria-hidden />
      </PressButton>
      <div className="rocker">
        <PressButton {...props} id="volumeUp" className="rocker-half">
          <Plus size={20} aria-hidden />
        </PressButton>
        <PressButton {...props} id="volumeDown" className="rocker-half">
          <Minus size={20} aria-hidden />
        </PressButton>
      </div>
    </div>
  );
}

function MicDevice(props: DeviceProps) {
  return (
    <div className="device mic">
      <div className="mic-top" aria-hidden>
        <span className="mic-grille" />
        <span className="mic-light" data-live={props.snapshot.assistant.dictating || undefined} />
      </div>
      <div className="mic-buttons">
        {["button1", "button2"].map((id, index) => (
          <PressButton key={id} {...props} id={id} className="mic-button">
            <ActionIcon type={props.mapping.buttons[id]!.single.type} size={22} />
            <span>{index + 1}</span>
          </PressButton>
        ))}
      </div>
    </div>
  );
}

function PadDevice(props: DeviceProps) {
  return (
    <div className="device macropad">
      {Object.entries(props.mapping.buttons).map(([id, button]) => (
        <PressButton key={id} {...props} id={id} className="keycap">
          <ActionIcon type={button.single.type} size={20} />
          <span>{actionLabel(button.single)}</span>
        </PressButton>
      ))}
    </div>
  );
}

const DEVICES = { remote: RemoteDevice, dji: MicDevice, macropad: PadDevice };

export function Device(props: DeviceProps) {
  const { snapshot, mapping } = props;
  const DeviceBody = DEVICES[mapping.layout];
  const holding = snapshot.held.find((id) => mapping.buttons[id]?.long.type !== "none");
  const { last } = snapshot;

  return (
    <section className="device-area" aria-label="Virtual controller">
      <DeviceBody {...props} />
      <div className="device-status">
        <div className="hold-track" aria-hidden>
          {holding && <span key={holding} style={{ animationDuration: `${mapping.timing.longMs}ms` }} />}
        </div>
        <div role="status" data-testid="last-gesture">
          {last ? (
            <>
              <strong>{last.input}</strong>
              <span>
                {last.action}. {last.result}.
              </span>
            </>
          ) : (
            <>
              <strong>Press any button</strong>
              <span>
                {mapping.layout === "remote" ? "Drag the round pad to move the cursor. " : ""}
                Number keys 1 to {Object.keys(mapping.buttons).length} work too, unless you rebind them.
              </span>
            </>
          )}
        </div>
      </div>
      <p className="device-inputs">
        {snapshot.gamepads.length > 0
          ? `Gamepad connected: ${snapshot.gamepads.join(", ")}`
          : "Listening for keys. Press a gamepad button to connect it."}
      </p>
      <span className="sr-only">
        {Object.entries(mapping.buttons)
          .map(([id, button]) => `${buttonLabel(mapping.layout, id)}: ${button.inputs.map(bindingLabel).join(", ") || "no input"}`)
          .join(". ")}
      </span>
    </section>
  );
}

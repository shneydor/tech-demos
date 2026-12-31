import { ArrowDown, ArrowUp, Keyboard, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Engine, Snapshot } from "../engine";
import { bindingLabel } from "../lib/inputs";
import { LAYOUTS, LIMITS, updateButton } from "../lib/mapping";
import {
  ACTION_IDS,
  ACTION_LABELS,
  actionLabel,
  GESTURE_LABELS,
  GESTURES,
  type Action,
  type ActionId,
  type Gesture,
  type MacroStep,
  type Mapping,
} from "../lib/types";
import { ActionIcon } from "./icons";

type Macro = Extract<Action, { type: "macro" }>;

const newMacro = (): Macro => ({
  type: "macro",
  name: "My batch",
  steps: [
    { action: "send", waitMs: 0 },
    { action: "approve", waitMs: 1800 },
  ],
});

/** Lets people type freely and only commits a valid value when they leave the field. */
function DraftInput({
  value,
  label,
  parse,
  ...rest
}: {
  value: string;
  label: string;
  parse: (text: string) => void;
  className?: string;
  inputMode?: "numeric";
  maxLength?: number;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input
      {...rest}
      aria-label={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      onBlur={() => {
        setText(value);
        parse(text);
      }}
    />
  );
}

function MacroEditor({ macro, onChange }: { macro: Macro; onChange: (macro: Macro) => void }) {
  const setStep = (index: number, patch: Partial<MacroStep>) =>
    onChange({ ...macro, steps: macro.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)) });
  const move = (index: number, by: number) => {
    const steps = [...macro.steps];
    const [step] = steps.splice(index, 1);
    steps.splice(index + by, 0, step!);
    onChange({ ...macro, steps });
  };

  return (
    <div className="macro">
      <label className="macro-name">
        Batch name
        <DraftInput
          value={macro.name}
          label="Batch name"
          maxLength={LIMITS.name}
          parse={(text) => text.trim() && onChange({ ...macro, name: text.trim() })}
        />
      </label>
      <ol>
        {macro.steps.map((step, index) => (
          <li key={index}>
            <span className="wait">
              wait
              <DraftInput
                value={String(step.waitMs)}
                label={`Step ${index + 1} wait in milliseconds`}
                inputMode="numeric"
                parse={(text) => {
                  const waitMs = Math.round(Number(text));
                  if (text.trim() === "" || !Number.isFinite(waitMs)) return;
                  setStep(index, { waitMs: Math.min(Math.max(waitMs, LIMITS.waitMs.min), LIMITS.waitMs.max) });
                }}
              />
              ms
            </span>
            <select
              aria-label={`Step ${index + 1} action`}
              value={step.action}
              onChange={(event) => setStep(index, { action: event.target.value as ActionId })}
            >
              {ACTION_IDS.map((id) => (
                <option key={id} value={id}>
                  {ACTION_LABELS[id]}
                </option>
              ))}
            </select>
            <span className="step-tools">
              <button type="button" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                aria-label={`Move step ${index + 1} down`}
                disabled={index === macro.steps.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                aria-label={`Remove step ${index + 1}`}
                disabled={macro.steps.length === 1}
                onClick={() => onChange({ ...macro, steps: macro.steps.filter((_, i) => i !== index) })}
              >
                <X size={15} />
              </button>
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="quiet"
        disabled={macro.steps.length >= LIMITS.steps}
        onClick={() => onChange({ ...macro, steps: [...macro.steps, { action: "newline", waitMs: 300 }] })}
      >
        <Plus size={15} aria-hidden /> Add step
      </button>
    </div>
  );
}

interface Props {
  engine: Engine;
  snapshot: Snapshot;
  mapping: Mapping;
}

function ButtonDetails({ engine, snapshot, mapping, id }: Props & { id: string }) {
  const button = mapping.buttons[id]!;
  const capturing = snapshot.capture?.button === id;
  const setAction = (gesture: Gesture, action: Action) =>
    engine.edit((current) => updateButton(current, id, { [gesture]: action }));

  return (
    <div className="details">
      <div className="inputs">
        {button.inputs.map((input) => (
          <span key={input} className="chip">
            {bindingLabel(input)}
            <button
              type="button"
              aria-label={`Remove ${bindingLabel(input)}`}
              onClick={() =>
                engine.edit((current) =>
                  updateButton(current, id, { inputs: button.inputs.filter((existing) => existing !== input) }),
                )
              }
            >
              <X size={13} />
            </button>
          </span>
        ))}
        {!capturing && (
          <button type="button" className="quiet" onClick={() => engine.startCapture(id)}>
            <Keyboard size={16} aria-hidden /> Bind input
          </button>
        )}
      </div>
      {capturing && (
        <div className="capture" role="status">
          <div>
            <strong>Press a key or gamepad button</strong>
            <span>{snapshot.capture?.note || "Combinations work. Esc cancels."}</span>
          </div>
          <button type="button" className="quiet" onClick={engine.cancelCapture}>
            Cancel
          </button>
        </div>
      )}

      {GESTURES.map((gesture) => {
        const action = button[gesture];
        return (
          <div key={gesture} className="gesture">
            <label>
              <span>{GESTURE_LABELS[gesture]}</span>
              <select
                value={action.type}
                onChange={(event) => {
                  const type = event.target.value as Action["type"];
                  setAction(gesture, type === "macro" ? newMacro() : { type });
                }}
              >
                <option value="none">No action</option>
                {ACTION_IDS.map((actionId) => (
                  <option key={actionId} value={actionId}>
                    {ACTION_LABELS[actionId]}
                  </option>
                ))}
                <option value="macro">Batch of actions</option>
              </select>
            </label>
            {action.type === "macro" && (
              <MacroEditor macro={action} onChange={(macro) => setAction(gesture, macro)} />
            )}
          </div>
        );
      })}
      {button.double.type !== "none" && (
        <p className="hint">
          A single press waits {mapping.timing.doubleMs} ms here, in case a second one follows.
        </p>
      )}
      {button.long.type !== "none" && (
        <p className="hint">Some macro pads and clickers send an instant tap, so a long press may not register from them.</p>
      )}
    </div>
  );
}

export function Editor({ engine, snapshot, mapping }: Props) {
  const timing = (key: keyof Mapping["timing"], label: string) => (
    <label>
      <span>
        {label} <output>{mapping.timing[key]} ms</output>
      </span>
      <input
        type="range"
        min={LIMITS[key].min}
        max={LIMITS[key].max}
        step={10}
        value={mapping.timing[key]}
        onChange={(event) => {
          const value = Number(event.target.value);
          engine.edit((current) => ({ ...current, timing: { ...current.timing, [key]: value } }));
        }}
      />
    </label>
  );

  return (
    <section className="editor" aria-labelledby="editor-title">
      <h2 id="editor-title">Button mapping</h2>
      <ul className="button-list">
        {LAYOUTS[mapping.layout].buttons.map(({ id, label }) => {
          const button = mapping.buttons[id]!;
          const open = snapshot.selected === id;
          return (
            <li key={id} data-open={open || undefined} data-held={snapshot.held.includes(id) || undefined}>
              <button type="button" className="row" aria-expanded={open} onClick={() => engine.select(id)}>
                <span className="row-name">{label}</span>
                <span className="row-action">
                  <ActionIcon type={button.single.type} size={15} />
                  {actionLabel(button.single)}
                </span>
                <span className="row-key">{button.inputs[0] ? bindingLabel(button.inputs[0]) : ""}</span>
              </button>
              {open && <ButtonDetails engine={engine} snapshot={snapshot} mapping={mapping} id={id} />}
            </li>
          );
        })}
      </ul>
      <div className="timing">
        {timing("doubleMs", "Double press gap")}
        {timing("longMs", "Long press hold")}
      </div>
    </section>
  );
}

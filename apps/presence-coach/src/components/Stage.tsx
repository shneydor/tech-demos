import { MIN_WORDS } from "../lib/analyze";
import type { Source } from "../lib/attempts";
import { countWords } from "../lib/text";
import type { Prompt } from "../lib/prompts";
import type { useRehearsal } from "../hooks/useRehearsal";
import { CameraPreview } from "./CameraPreview";
import { Dial } from "./Dial";

export interface Draft {
  text: string;
  source: Source;
  durationSec?: number;
  pauses?: number[];
  arrivals?: number[];
}

interface Props {
  prompt: Prompt;
  question: string;
  draft: Draft;
  goal: string | null;
  rehearsal: ReturnType<typeof useRehearsal>;
  answerRef: React.RefObject<HTMLTextAreaElement | null>;
  onText: (text: string) => void;
  onDuration: (seconds: number | undefined) => void;
  onSample: (kind: "rough" | "stronger") => void;
  onScore: () => void;
  onLesson: (n: number) => void;
  onDrills: () => void;
}

export function Stage(props: Props) {
  const { prompt, question, draft, goal, rehearsal, answerRef } = props;
  const { phase, supported, error } = rehearsal;
  const busy = phase !== "idle";
  const transcribing = busy && supported;
  const text = transcribing ? rehearsal.liveText : draft.text;
  const words = countWords(text);
  const ready = !busy && words >= MIN_WORDS;

  const recordLabel =
    phase === "finishing"
      ? "Finishing…"
      : phase === "running"
        ? "Stop"
        : !supported
          ? "Start the clock"
          : draft.text
            ? "Record over this"
            : "Record";

  return (
    <section className="stage" aria-labelledby="stage-question">
      {goal && !busy && (
        <p className="goal">
          <strong>This time:</strong> {goal}
        </p>
      )}
      <h2 id="stage-question">{question}</h2>

      <div className="stage-controls">
        <Dial
          seconds={busy ? rehearsal.elapsed : (draft.durationSec ?? 0)}
          arrivals={busy ? (supported ? rehearsal.arrivals : null) : (draft.arrivals ?? null)}
          running={phase === "running"}
        />
        <div className="stage-side">
          <button
            type="button"
            className="record"
            data-running={phase === "running" || undefined}
            disabled={phase === "finishing"}
            onClick={() => (busy ? rehearsal.stop() : rehearsal.start(supported))}
          >
            <span className="record-dot" aria-hidden="true" />
            {recordLabel}
          </button>
          {error ? (
            <p className="stage-error" role="alert">
              {error}
            </p>
          ) : (
            <p className="stage-note">
              {phase === "running"
                ? supported
                  ? "Listening. A lit tick is a second with words in it. A dark one is quiet."
                  : "The clock is running. Say your answer, then stop."
                : supported
                  ? "Your browser may send mic audio to its own speech service. The scoring stays on this page."
                  : "This browser has no speech recognition, so type your answer. The clock still works."}
            </p>
          )}
          <CameraPreview onLesson={props.onLesson} />
          <button type="button" className="text-link" onClick={props.onDrills} disabled={busy}>
            Nervous? Try a quick drill
          </button>
        </div>
      </div>

      <div className="answer">
        <div className="answer-head">
          <label htmlFor="answer">Your answer</label>
          {draft.source === "sample" && !busy && draft.text && <span className="sample-tag">Sample, made up</span>}
          <span className="word-count">{words === 1 ? "1 word" : `${words} words`}</span>
        </div>
        <textarea
          id="answer"
          ref={answerRef}
          rows={7}
          value={text}
          readOnly={transcribing}
          placeholder={transcribing ? "Say your first line…" : "Record, or type or paste your answer here."}
          onChange={(e) => props.onText(e.target.value)}
        />
        {draft.source === "spoken" && !busy && draft.text && (
          <p className="stage-note">
            Check this before you score it. Browsers often leave out um and uh. They skip punctuation too, so each
            phrase break became a period.
          </p>
        )}
        <div className="answer-tools">
          <span className="samples">
            <span>Load a sample answer:</span>
            <button type="button" className="quiet-button" disabled={busy} onClick={() => props.onSample("rough")}>
              Rough
            </button>
            <button type="button" className="quiet-button" disabled={busy} onClick={() => props.onSample("stronger")}>
              Stronger
            </button>
          </span>
          <label className="duration">
            <span>Seconds to say it</span>
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={600}
              disabled={busy}
              value={draft.durationSec ?? ""}
              onChange={(e) => {
                const value = e.target.valueAsNumber;
                props.onDuration(Number.isFinite(value) && value > 0 ? value : undefined);
              }}
            />
          </label>
        </div>
        {prompt.id === "custom" && draft.source === "sample" && draft.text && !busy && (
          <p className="stage-note">This sample answers "Why did you miss the number?", not your own question.</p>
        )}
        <button type="button" className="score-button" disabled={!ready} onClick={props.onScore}>
          Score my answer
        </button>
        {!ready && !busy && words > 0 && (
          <p className="stage-note">Scoring needs at least {MIN_WORDS} words.</p>
        )}
      </div>
    </section>
  );
}

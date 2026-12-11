import { useEffect, useRef, useState } from "react";
import {
  byId,
  groups,
  neverSay,
  principles,
  questions,
  verdictMeta,
  type Question,
  type SampleFill,
  type Track,
  type Verdict,
} from "./bank";
import { displayAsk, nextUnpushed, notesFor, type WorkshopState } from "./model";
import type { useWorkshop } from "./useWorkshop";
import { VerdictPicker } from "./VerdictPicker";

type Workshop = ReturnType<typeof useWorkshop>;

export function Collaborator({ workshop }: { workshop: Workshop }) {
  const { state, dispatch } = workshop;
  const nextId = nextUnpushed(state);
  const [selectedId, setSelectedId] = useState(nextId ?? "goal");
  const [draft, setDraft] = useState("");
  const [verdict, setVerdict] = useState<Verdict>("push");
  const [example, setExample] = useState(false);
  const [armed, setArmed] = useState(false);
  const bankRef = useRef<HTMLDivElement>(null);
  const selected = byId(selectedId) ?? questions[0];

  useEffect(() => {
    const container = bankRef.current;
    const card = container?.querySelector<HTMLElement>(`#q-${selectedId}`);
    if (!container || !card) return;
    const cRect = container.getBoundingClientRect();
    const bRect = card.getBoundingClientRect();
    if (bRect.top < cRect.top) container.scrollTop -= cRect.top - bRect.top + 8;
    else if (bRect.bottom > cRect.bottom) container.scrollTop += bRect.bottom - cRect.bottom + 8;
  }, [selectedId]);

  function select(id: string) {
    setSelectedId(id);
    if (!draft.trim()) {
      const question = byId(id);
      setExample(Boolean(state.sampleLoaded && question?.exampleAnswers));
    }
  }

  function push(id: string) {
    setSelectedId(id);
    dispatch({ type: "push-question", id });
  }

  function arm(question: Question, fill: SampleFill) {
    setSelectedId(question.id);
    setDraft(fill.text);
    setVerdict(fill.verdict);
    setExample(fill.example);
    setArmed(true);
  }

  function pushNote() {
    const text = draft.trim();
    if (!text || !selected) return;
    dispatch({
      type: "add-note",
      questionId: selected.id,
      text,
      verdict,
      example,
    });
    setDraft("");
    setArmed(false);
  }

  const pushedIds = new Set(state.pushed.map((item) => item.id));
  const onBoard = pushedIds.has(selected.id);

  return (
    <div className="backstage" data-testid="collaborator">
      <header className="role-head">
        <div>
          <p className="eyebrow">Collaborator</p>
          <h2>Backstage</h2>
        </div>
        <p className="sync-pill">
          <span className={workshop.channelReady ? "live-dot" : "live-dot off"} />
          {workshop.channelReady ? "Live across open tabs" : "Saved in this browser"}
        </p>
      </header>

      <div className="meta-grid">
        <label>
          Workshop
          <input
            value={state.title}
            maxLength={80}
            placeholder="Untitled workshop"
            autoComplete="off"
            onChange={(event) => dispatch({ type: "set-title", title: event.target.value })}
          />
        </label>
        <label>
          Room
          <input
            value={state.context}
            maxLength={140}
            placeholder="Customer or project"
            autoComplete="off"
            onChange={(event) => dispatch({ type: "set-context", context: event.target.value })}
          />
        </label>
      </div>

      <div className="mode-row">
        <div className="segmented" role="radiogroup" aria-label="Mode">
          <ModeButton
            current={state.track}
            track="startup"
            label="Startup / Intrapreneurship"
            onPick={(track) => dispatch({ type: "set-track", track })}
          />
          <ModeButton
            current={state.track}
            track="builder"
            label="Builder"
            onPick={(track) => dispatch({ type: "set-track", track })}
          />
        </div>
        {state.track === "startup" ? (
          <label className="check">
            <input
              type="checkbox"
              checked={state.intrapreneurship}
              onChange={(event) => dispatch({ type: "set-intra", value: event.target.checked })}
            />
            Intrapreneurship reframes on Q4 and Q6
          </label>
        ) : (
          <p className="mode-note">Builder questions are the suggested path. The diagnostic is still in the bank.</p>
        )}
      </div>

      <div className="session-actions">
        <button type="button" data-testid="reset" onClick={() => dispatch({ type: "reset" })}>
          Reset to clean workshop
        </button>
        <button
          type="button"
          className="primary"
          data-testid="load-sample"
          onClick={() => {
            dispatch({ type: "load-sample" });
            setSelectedId("wedge");
            setDraft("");
          }}
        >
          Load Aetna sample session
        </button>
      </div>

      <details className="principles">
        <summary>How to run the room</summary>
        <ul>
          {principles.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="principles-label">Don't say</p>
        <ul>
          {neverSay.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>

      <div className="bank" ref={bankRef} data-testid="question-bank">
        {groups.map((group) => {
          const items = questions.filter((question) => question.group === group.id);
          const dim =
            (group.id === "startup" && state.track !== "startup") ||
            (group.id === "builder" && state.track !== "builder");
          return (
            <section key={group.id} className={dim ? "group dim" : "group"} aria-label={group.label}>
              <header className="group-label">
                <h3>{group.label}</h3>
                <p>{dim ? "Available — not this mode's path. " : ""}{group.hint}</p>
              </header>
              {items.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  state={state}
                  open={question.id === selected.id}
                  isNext={question.id === nextId}
                  pushed={pushedIds.has(question.id)}
                  live={state.activeId === question.id}
                  onSelect={() => select(question.id)}
                  onPush={() => push(question.id)}
                  onFocus={() => {
                    setSelectedId(question.id);
                    dispatch({ type: "focus", id: question.id });
                  }}
                />
              ))}
            </section>
          );
        })}
      </div>

      <SelectedPanel
        question={selected}
        state={state}
        onArm={(fill) => arm(selected, fill)}
        onVerdict={(id, next) => dispatch({ type: "set-verdict", id, verdict: next })}
        onDelete={(id) => dispatch({ type: "delete-note", id })}
        onEdit={(id, text) => dispatch({ type: "edit-note", id, text })}
      />

      <form
        className={armed ? "composer armed" : "composer"}
        data-testid="composer"
        onSubmit={(event) => {
          event.preventDefault();
          pushNote();
        }}
      >
        <div className="composer-top">
          <p>
            Post-it for <strong>{selected.theme}</strong>
            {onBoard ? "" : " · pushing this also puts the question on the board"}
          </p>
          {state.activeId && state.activeId !== selected.id ? (
            <button type="button" className="texty" onClick={() => select(state.activeId as string)}>
              Room is on {state.pushed.find((item) => item.id === state.activeId)?.theme}. Show it
            </button>
          ) : null}
        </div>
        <textarea
          data-testid="collab-draft"
          value={draft}
          maxLength={500}
          rows={2}
          placeholder="What did the room actually say?"
          onChange={(event) => {
            setDraft(event.target.value);
            setArmed(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              pushNote();
            }
          }}
        />
        <div className="composer-bar">
          <VerdictPicker value={verdict} onChange={setVerdict} label="Verdict for this post-it" />
          <label className="check">
            <input
              type="checkbox"
              checked={example}
              onChange={(event) => setExample(event.target.checked)}
            />
            Example data
          </label>
          <button type="submit" className="primary" data-testid="collab-push-note" disabled={!draft.trim()}>
            Push post-it
          </button>
        </div>
        {selected.exampleAnswers ? (
          <p className="composer-hint">
            Past the live Aetna session, leave Example data on unless this is something the room just said.
          </p>
        ) : null}
      </form>

      <p className="fine-foot">
        Mockup rule: answers after the status-quo question in the Aetna sample are example data, not claims
        about Aetna.{" "}
        <a
          href="https://github.com/garrytan/gstack/blob/main/office-hours/SKILL.md"
          target="_blank"
          rel="noreferrer"
        >
          gstack office hours
        </a>
      </p>
    </div>
  );
}

function ModeButton({
  current,
  track,
  label,
  onPick,
}: {
  current: Track;
  track: Track;
  label: string;
  onPick: (track: Track) => void;
}) {
  return (
    <button type="button" aria-pressed={current === track} onClick={() => onPick(track)}>
      {label}
    </button>
  );
}

function QuestionCard({
  question,
  state,
  open,
  isNext,
  pushed,
  live,
  onSelect,
  onPush,
  onFocus,
}: {
  question: Question;
  state: WorkshopState;
  open: boolean;
  isNext: boolean;
  pushed: boolean;
  live: boolean;
  onSelect: () => void;
  onPush: () => void;
  onFocus: () => void;
}) {
  const ask = displayAsk(question, state);

  return (
    <article
      id={`q-${question.id}`}
      className={open ? "q open" : "q"}
      data-live={live ? "true" : "false"}
      data-testid={`question-${question.id}`}
    >
      <div className="q-row">
        <button type="button" className="q-select" onClick={onSelect} aria-expanded={open}>
          <span className="q-kicker">
            <span className="phase">{question.phase}</span>
            {isNext ? <span className="pill next">Next</span> : null}
            {live ? <span className="pill live">Live in the room</span> : null}
            {pushed && !live ? <span className="pill">On the board</span> : null}
            {question.askIntra && state.intrapreneurship && !pushed ? (
              <span className="pill gold">Reframed</span>
            ) : null}
          </span>
          <span className="ask-line">{ask}</span>
        </button>
        {pushed ? (
          <button type="button" className={live ? "quiet" : ""} onClick={onFocus} data-testid={`focus-${question.id}`}>
            {live ? "Live" : "Make live"}
          </button>
        ) : (
          <button
            type="button"
            className={isNext ? "primary" : ""}
            onClick={onPush}
            data-testid={`push-${question.id}`}
          >
            {isNext ? "Push to whiteboard" : "Push"}
          </button>
        )}
      </div>
    </article>
  );
}

function SelectedPanel({
  question,
  state,
  onArm,
  onVerdict,
  onDelete,
  onEdit,
}: {
  question: Question;
  state: WorkshopState;
  onArm: (fill: SampleFill) => void;
  onVerdict: (id: string, verdict: Verdict) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, text: string) => void;
}) {
  const ask = displayAsk(question, state);
  const pushed = state.pushed.some((item) => item.id === question.id);
  const otherWording =
    question.askIntra && !pushed ? (state.intrapreneurship ? question.ask : question.askIntra) : null;
  const notes = notesFor(state, question.id);

  return (
    <div className="dock" data-testid="selected-panel">
      {question.callout ? <p className="callout">{question.callout}</p> : null}
      <p className="full-ask">{ask}</p>
      {otherWording ? (
        <p className="other-ask">
          <span>{state.intrapreneurship ? "External startup wording" : "Intrapreneurship wording"}: </span>
          {otherWording}
        </p>
      ) : null}
      <div className="cue-grid">
        <div>
          <h4>Cues</h4>
          <ul>
            {question.coaching.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Pushback · say this</h4>
          <ul className="pushbacks">
            {question.pushbacks.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h4>Red flags</h4>
          <ul className="flags">
            {question.redFlags.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      {question.samples.length ? (
        <div className="fills">
          <h4>Quick fill</h4>
          <div className="fill-row">
            {question.samples.map((fill) => (
              <button
                key={fill.id}
                type="button"
                className={`fill verdict-${fill.verdict}`}
                title={fill.text}
                data-testid={`fill-${fill.id}`}
                onClick={() => onArm(fill)}
              >
                <span className="stamp-mini">{fill.example ? "Example data" : "Session"}</span>
                {fill.label}
                <span className="fill-verdict">{verdictMeta[fill.verdict].label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {notes.length ? (
        <ul className="pinned">
          {notes.map((note) => (
            <PinnedNote
              key={note.id}
              noteId={note.id}
              text={note.text}
              verdict={note.verdict}
              example={note.example}
              onVerdict={onVerdict}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PinnedNote({
  noteId,
  text,
  verdict,
  example,
  onVerdict,
  onDelete,
  onEdit,
}: {
  noteId: string;
  text: string;
  verdict: Verdict;
  example: boolean;
  onVerdict: (id: string, verdict: Verdict) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);

  return (
    <li className={`pinned-note verdict-${verdict}`}>
      {editing ? (
        <textarea
          value={draft}
          maxLength={500}
          rows={3}
          onChange={(event) => setDraft(event.target.value)}
        />
      ) : (
        <p>{text}</p>
      )}
      <div className="pinned-bar">
        {example ? <span className="stamp">Example data</span> : <span className="session-chip">Room</span>}
        <VerdictPicker value={verdict} onChange={(next) => onVerdict(noteId, next)} label="Change verdict" />
        {editing ? (
          <button
            type="button"
            onClick={() => {
              onEdit(noteId, draft);
              setEditing(false);
            }}
          >
            Save
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(text);
              setEditing(true);
            }}
          >
            Edit
          </button>
        )}
        <button type="button" onClick={() => onDelete(noteId)}>
          Remove
        </button>
      </div>
    </li>
  );
}

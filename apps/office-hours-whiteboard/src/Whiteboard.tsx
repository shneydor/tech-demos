import { useEffect, useState } from "react";
import { verdictMeta, type Verdict } from "./bank";
import {
  buildSummary,
  notesFor,
  rotationFor,
  type Note,
  type PushedQuestion,
  type WorkshopState,
} from "./model";
import type { useWorkshop } from "./useWorkshop";
import { VerdictPicker } from "./VerdictPicker";

type Workshop = ReturnType<typeof useWorkshop>;

export function Whiteboard({ workshop }: { workshop: Workshop }) {
  const { state, dispatch } = workshop;
  const active = state.pushed.find((question) => question.id === state.activeId) ?? null;
  const summary = active?.id === "wrap";
  const showExample = state.notes.some((note) => note.example);
  const title = state.title.trim() || "Office hours";

  return (
    <div className="board" data-testid="whiteboard">
      <header className="role-head light">
        <div>
          <p className="eyebrow">Workshop leader</p>
          <h2>{title}</h2>
          {state.context ? <p className="context">{state.context}</p> : <p className="context">Waiting for a title from backstage</p>}
        </div>
        <p className="board-count">
          {state.pushed.length === 0
            ? "Nothing pushed yet"
            : summary
              ? "Wrap-up on the board"
              : `${state.pushed.length} question${state.pushed.length === 1 ? "" : "s"} on the board`}
        </p>
      </header>

      <div className="frame">
        <div className={summary ? "paper is-summary" : "paper"}>
          <div className="paper-head">
            <h3>Whiteboard</h3>
            <ul className="legend">
              <li>
                <i className="swatch strong" /> Strong
              </li>
              <li>
                <i className="swatch push" /> Needs a push
              </li>
              <li>
                <i className="swatch flag" /> Red flag
              </li>
            </ul>
          </div>

          {state.pushed.length > 0 ? (
            <div className="trail" aria-label="Questions in the room">
              {state.pushed.map((question, index) => (
                <button
                  key={question.id}
                  type="button"
                  aria-current={question.id === state.activeId ? "true" : undefined}
                  className={question.id === state.activeId ? "trail-btn on" : "trail-btn"}
                  onClick={() => dispatch({ type: "focus", id: question.id })}
                >
                  <span>{index + 1}</span>
                  {question.theme}
                </button>
              ))}
            </div>
          ) : null}

          {showExample ? (
            <aside className="banner-note">
              <span className="stamp">Example data</span>
              <p>
                The live session stopped at the status-quo question. Notes with this stamp are invented
                for the demo. They are not claims about Aetna.
              </p>
            </aside>
          ) : null}

          {state.pushed.length === 0 ? (
            <div className="empty-board" data-testid="board-empty">
              <p className="empty-kicker">The board is clear</p>
              <p>The next question lands here when the collaborator pushes it. The room never sees the bank.</p>
            </div>
          ) : summary ? (
            <div className="live">
              <Summary state={state} />
              <LeaderForm
                exampleDefault={state.sampleLoaded}
                onAdd={(text, verdict, example) =>
                  dispatch({ type: "add-note", questionId: "wrap", text, verdict, example })
                }
              />
            </div>
          ) : active ? (
            <LiveQuestion
              key={active.id}
              state={state}
              question={active}
              onAdd={(text, verdict, example) =>
                dispatch({ type: "add-note", questionId: active.id, text, verdict, example })
              }
              onEdit={(id, text) => dispatch({ type: "edit-note", id, text })}
              onVerdict={(id, verdict) => dispatch({ type: "set-verdict", id, verdict })}
              onDelete={(id) => dispatch({ type: "delete-note", id })}
            />
          ) : null}
        </div>
      </div>

      <p className="fine-foot light">
        {showExample || state.sampleLoaded
          ? "Mockup. Answers after the status-quo question are example data."
          : "This browser only. Nothing here is sent to a server."}
      </p>
    </div>
  );
}

function LiveQuestion({
  state,
  question,
  onAdd,
  onEdit,
  onVerdict,
  onDelete,
}: {
  state: WorkshopState;
  question: PushedQuestion;
  onAdd: (text: string, verdict: Verdict, example: boolean) => void;
  onEdit: (id: string, text: string) => void;
  onVerdict: (id: string, verdict: Verdict) => void;
  onDelete: (id: string) => void;
}) {
  const ordered = state.pushed.flatMap((item) =>
    item.id === "wrap"
      ? []
      : notesFor(state, item.id).map((note) => ({
          note,
          theme: item.theme,
          live: item.id === question.id,
        })),
  );
  const activeCount = notesFor(state, question.id).length;

  return (
    <div className="live">
      <article className="q-hero" data-testid="active-question" aria-live="polite">
        <p className="kicker">Now in the room · {question.phase}</p>
        <h3>{question.ask}</h3>
      </article>
      <div className="notes" data-testid="notes">
        {ordered.map((item, index) => (
          <NoteCard
            key={item.note.id}
            note={item.note}
            theme={item.theme}
            rotation={rotationFor(index)}
            live={item.live}
            onEdit={onEdit}
            onVerdict={onVerdict}
            onDelete={onDelete}
          />
        ))}
        {activeCount === 0 ? (
          <p className="no-notes">No post-its on this question yet. Capture what the room says — don't paraphrase it into a pitch.</p>
        ) : null}
      </div>
      <LeaderForm
        exampleDefault={state.sampleLoaded && question.id !== "goal" && question.id !== "demand"}
        onAdd={onAdd}
      />
    </div>
  );
}

function LeaderForm({
  exampleDefault,
  onAdd,
}: {
  exampleDefault: boolean;
  onAdd: (text: string, verdict: Verdict, example: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [verdict, setVerdict] = useState<Verdict>("push");
  const [example, setExample] = useState(exampleDefault);

  useEffect(() => {
    setExample(exampleDefault);
  }, [exampleDefault]);

  return (
    <form
      className="leader-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        onAdd(text, verdict, example);
        setText("");
        setVerdict("push");
      }}
    >
      <label className="leader-label" htmlFor="leader-draft">
        Add a post-it
      </label>
      <textarea
        id="leader-draft"
        data-testid="leader-draft"
        value={text}
        maxLength={500}
        rows={2}
        placeholder="What the room just said"
        onChange={(event) => setText(event.target.value)}
      />
      <div className="composer-bar">
        <VerdictPicker value={verdict} onChange={setVerdict} label="Verdict for the new post-it" />
        <label className="check">
          <input
            type="checkbox"
            checked={example}
            onChange={(event) => setExample(event.target.checked)}
          />
          Example data
        </label>
        <button type="submit" className="primary" data-testid="leader-add" disabled={!text.trim()}>
          Add post-it
        </button>
      </div>
    </form>
  );
}

function NoteCard({
  note,
  theme,
  rotation,
  live,
  onEdit,
  onVerdict,
  onDelete,
}: {
  note: Note;
  theme: string;
  rotation: number;
  live?: boolean;
  onEdit: (id: string, text: string) => void;
  onVerdict: (id: string, verdict: Verdict) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.text);

  useEffect(() => {
    if (!editing) setDraft(note.text);
  }, [note.text, editing]);

  return (
    <article
      className={live ? `note is-live verdict-${note.verdict}` : `note verdict-${note.verdict}`}
      style={{ ["--rot" as string]: `${rotation}deg` }}
      data-testid="postit"
    >
      <div className="note-card">
        <header>
          <span className="theme">{theme}</span>
          {note.example ? <span className="stamp">Example data</span> : <span className="session-chip">Room</span>}
        </header>
        {editing ? (
          <textarea
            data-testid="postit-editor"
            value={draft}
            maxLength={500}
            rows={4}
            onChange={(event) => setDraft(event.target.value)}
          />
        ) : (
          <p>{note.text}</p>
        )}
        <footer>
          <span>{verdictMeta[note.verdict].label}</span>
          <span className="note-actions">
            {editing ? (
              <button
                type="button"
                data-testid="postit-save"
                onClick={() => {
                  onEdit(note.id, draft);
                  setEditing(false);
                }}
              >
                Save
              </button>
            ) : (
              <button
                type="button"
                data-testid="postit-edit"
                onClick={() => {
                  setDraft(note.text);
                  setEditing(true);
                }}
              >
                Edit
              </button>
            )}
            <button type="button" onClick={() => onDelete(note.id)} aria-label="Remove post-it">
              Remove
            </button>
          </span>
        </footer>
        <VerdictPicker compact value={note.verdict} onChange={(verdict) => onVerdict(note.id, verdict)} label="Post-it verdict" />
      </div>
    </article>
  );
}

function Summary({ state }: { state: WorkshopState }) {
  const model = buildSummary(state);
  return (
    <div className="summary-wrap" data-testid="summary">
      <div className="cluster" aria-hidden={model.sections.length === 0}>
        {state.notes.map((note, index) => {
          const theme = state.pushed.find((question) => question.id === note.questionId)?.theme ?? "Note";
          return (
            <article
              key={note.id}
              className={`mini verdict-${note.verdict}`}
              style={{ ["--rot" as string]: `${rotationFor(index)}deg` }}
            >
              <span>{theme}</span>
              <p>{note.text}</p>
            </article>
          );
        })}
      </div>
      <article className="sheet" aria-label="Clustered summary">
        <p className="sheet-kicker">{model.sample ? "Sample close" : "Design"}</p>
        <h3>{model.title}</h3>
        <p className="sheet-meta">{model.meta}</p>
        <div className="sheet-grid">
          <div>
            <section>
              <h4>Problem</h4>
              <p>{model.problem}</p>
            </section>
            <section>
              <h4>Premises</h4>
              {model.premises.length ? (
                <ol>
                  {model.premises.map((premise) => (
                    <li key={premise}>{premise}</li>
                  ))}
                </ol>
              ) : (
                <p>None pinned yet.</p>
              )}
              <p className="fine">{model.premiseNote}</p>
            </section>
          </div>
          <div>
            <section>
              <h4>{model.sample ? "Recommended approach" : "Wedge"}</h4>
              <p>
                {model.approachTitle ? <strong>{model.approachTitle}. </strong> : null}
                {model.approach}
              </p>
              {model.considered ? <p>{model.considered}</p> : null}
              {model.open ? <p className="fine">{model.open}</p> : null}
            </section>
            <section className="assignment">
              <h4>Next step</h4>
              <p>{model.assignment}</p>
              {model.success ? <p className="fine">{model.success}</p> : null}
            </section>
          </div>
        </div>
        {!model.sample && model.sections.length ? (
          <div className="heard">
            {model.sections.map((section) => (
              <section key={section.theme}>
                <h4>{section.theme}</h4>
                {section.notes.map((note) => (
                  <p key={note.id}>
                    {note.example ? <span className="stamp">Example data</span> : null} {note.text}
                  </p>
                ))}
              </section>
            ))}
          </div>
        ) : null}
        <section>
          <h4>Ask before you leave</h4>
          <ol>
            {model.prompts.map((prompt) => (
              <li key={prompt}>{prompt}</li>
            ))}
          </ol>
        </section>
        {model.exampleFoot ? <p className="fine foot">{model.exampleFoot}</p> : null}
      </article>
    </div>
  );
}

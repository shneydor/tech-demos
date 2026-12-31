import { useCallback, useMemo, useRef, useState } from "react";
import { analyze, firstFix } from "./lib/analyze";
import { addAttempt, browserStore, loadAttempts, saveAttempts, type Attempt } from "./lib/attempts";
import { SOURCE } from "./lib/lessons";
import { promptById, type PromptId } from "./lib/prompts";
import { useRehearsal, type Take } from "./hooks/useRehearsal";
import { LessonsDrawer } from "./components/LessonsDrawer";
import { MarkedTranscript } from "./components/MarkedTranscript";
import { Progress, type ScoredAttempt } from "./components/Progress";
import { PromptPicker } from "./components/PromptPicker";
import { Scorecard } from "./components/Scorecard";
import { Stage, type Draft } from "./components/Stage";

const EMPTY: Draft = { text: "", source: "typed" };

export function App() {
  const [promptId, setPromptId] = useState<PromptId>("miss");
  const [details, setDetails] = useState<Record<PromptId, string>>({ miss: "", next: "the launch", dread: "", custom: "" });
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [attempts, setAttempts] = useState<Attempt[]>(() => loadAttempts(browserStore()));
  const [stored, setStored] = useState(true);
  const [shownId, setShownId] = useState<number | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<number | "top" | null>(null);
  const scoreHeading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLTextAreaElement>(null);

  const prompt = promptById(promptId);
  const question = prompt.ask(details[promptId].trim());

  const onTake = useCallback((take: Take) => {
    setDraft((before) =>
      take.text
        ? { text: take.text, source: "spoken", durationSec: take.durationSec, pauses: take.pauses, arrivals: take.arrivals }
        : // Nothing was transcribed, so keep any typed answer and just record its length.
          { ...before, durationSec: take.durationSec, pauses: undefined, arrivals: undefined },
    );
  }, []);
  const rehearsal = useRehearsal(onTake);

  const history = useMemo<ScoredAttempt[]>(
    () =>
      attempts.flatMap((attempt) => {
        const analysis = analyze(attempt);
        return analysis ? [{ attempt, analysis }] : [];
      }),
    [attempts],
  );
  const shown = history.find((h) => h.attempt.id === shownId) ?? null;

  const updateAttempts = (next: Attempt[]) => {
    setAttempts(next);
    setStored(saveAttempts(browserStore(), next));
  };

  const showAttempt = (id: number) => {
    setShownId(id);
    requestAnimationFrame(() => {
      const heading = scoreHeading.current;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      const { top, bottom } = heading.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight * 0.8) heading.scrollIntoView({ block: "start" });
    });
  };

  const score = () => {
    const { text, source, durationSec, pauses } = draft;
    const last = attempts[attempts.length - 1];
    if (last && last.text === text && last.durationSec === durationSec && last.question === question) {
      showAttempt(last.id);
      return;
    }
    const next = addAttempt(attempts, { at: Date.now(), question, text, source, durationSec, pauses });
    updateAttempts(next);
    showAttempt(next[next.length - 1].id);
  };

  const retry = () => {
    setGoal(shown ? (firstFix(shown.analysis)?.tip ?? null) : null);
    setDraft(EMPTY);
    requestAnimationFrame(() => {
      answer.current?.focus({ preventScroll: true });
      document.getElementById("stage-question")?.scrollIntoView({ block: "center" });
    });
  };

  const choosePrompt = (id: PromptId) => {
    setPromptId(id);
    setGoal(null);
    if (draft.source === "sample") setDraft(EMPTY);
  };

  return (
    <>
      <header className="top">
        <div>
          <h1>Presence Coach</h1>
          <p>Answer one hard question in about a minute. See what to fix. Go again.</p>
        </div>
        <button type="button" className="plain-button" onClick={() => setDrawer("top")}>
          Lessons and drills
        </button>
      </header>

      <main>
        <PromptPicker
          selected={promptId}
          details={details}
          disabled={rehearsal.phase !== "idle"}
          onSelect={choosePrompt}
          onDetail={(id, value) => setDetails({ ...details, [id]: value })}
        />
        <div className="workspace">
          <Stage
            prompt={prompt}
            question={question}
            draft={draft}
            goal={goal}
            rehearsal={rehearsal}
            answerRef={answer}
            onText={(text) => setDraft(text ? { ...draft, text } : EMPTY)}
            onDuration={(durationSec) => setDraft({ ...draft, durationSec })}
            onSample={(kind) => setDraft({ ...prompt.samples[kind], source: "sample" })}
            onScore={score}
            onLesson={setDrawer}
            onDrills={() => setDrawer("top")}
          />
          <Scorecard
            attempt={shown?.attempt ?? null}
            analysis={shown?.analysis ?? null}
            headingRef={scoreHeading}
            onLesson={setDrawer}
            onRetry={retry}
          />
          {shown && <MarkedTranscript attempt={shown.attempt} analysis={shown.analysis} />}
        </div>
        <Progress
          history={history}
          shownId={shownId}
          stored={stored}
          onShow={showAttempt}
          onClear={() => {
            updateAttempts([]);
            setShownId(null);
          }}
        />
      </main>

      <footer>
        <p>
          Based on{" "}
          <a href={SOURCE.url} target="_blank" rel="noreferrer">
            "{SOURCE.title}"
          </a>{" "}
          by {SOURCE.author}.
        </p>
        <p>
          This is an unofficial demo. It is not affiliated with or endorsed by the author, Harvard, Stanford or anyone
          named in the lessons. Sample answers are made up. English only.
        </p>
      </footer>

      {drawer !== null && <LessonsDrawer target={drawer} onClose={() => setDrawer(null)} />}
    </>
  );
}

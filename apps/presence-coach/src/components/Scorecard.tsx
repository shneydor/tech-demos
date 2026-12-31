import { checkMeta, CHECKS, firstFix, type Analysis } from "../lib/analyze";
import type { Attempt } from "../lib/attempts";
import { lessonByNumber } from "../lib/lessons";
import { STATUS_LABEL, StatusIcon } from "./StatusIcon";

interface Props {
  attempt: Attempt | null;
  analysis: Analysis | null;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onLesson: (n: number) => void;
  onRetry: () => void;
}

function Citation({ n, onLesson }: { n: number; onLesson: (n: number) => void }) {
  return (
    <button type="button" className="citation" onClick={() => onLesson(n)}>
      Lesson {n}: {lessonByNumber(n).title}
    </button>
  );
}

export function Scorecard({ attempt, analysis, headingRef, onLesson, onRetry }: Props) {
  if (!attempt || !analysis) {
    return (
      <section className="scorecard" aria-labelledby="score-heading">
        <h2 id="score-heading" ref={headingRef} tabIndex={-1}>
          What gets checked
        </h2>
        <p className="muted">Eight rules read your words and timing. No AI model is involved.</p>
        <ol className="checks">
          {CHECKS.map((check) => (
            <li key={check.id} className="check empty">
              <div>
                <h3>{check.label}</h3>
                <p>{check.question}</p>
                <Citation n={check.lesson} onLesson={onLesson} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  const fix = firstFix(analysis);
  return (
    <section className="scorecard" aria-labelledby="score-heading">
      <div className="score-top">
        <div>
          <h2 id="score-heading" ref={headingRef} tabIndex={-1}>
            {analysis.passed} of {analysis.scored} checks pass
          </h2>
          <p className="muted">
            Attempt {attempt.id}
            {attempt.source === "sample" && ", sample answer with made-up timing"}
            {analysis.scored < CHECKS.length && `, ${CHECKS.length - analysis.scored} not scored`}
          </p>
        </div>
        <button type="button" className="retry" onClick={onRetry}>
          Try again
        </button>
      </div>
      <div className="score-bar" aria-hidden="true">
        {analysis.checks.map((c) => (
          <span key={c.id} className={c.status} />
        ))}
      </div>
      <p className="heuristic">
        <strong>Heuristic demo scoring.</strong> These are simple word and timing rules, not a validated measurement of
        presence.
      </p>

      {fix ? (
        <div className="fix-first">
          <h3>Fix this first</h3>
          <p>{fix.tip}</p>
        </div>
      ) : (
        <div className="fix-first clear">
          <h3>Nothing to fix by these rules</h3>
          <p>Say it once more out loud, to a person who will tell you the truth about it.</p>
        </div>
      )}

      <ol className="checks">
        {analysis.checks.map((check) => {
          const meta = checkMeta(check.id);
          return (
            <li key={check.id} className={`check ${check.status}`}>
              <StatusIcon status={check.status} />
              <div>
                <div className="check-head">
                  <h3>{meta.label}</h3>
                  <span className="check-status">{STATUS_LABEL[check.status]}</span>
                </div>
                <p>{check.evidence}</p>
                <p className="tip">{check.tip}</p>
                <div className="check-foot">
                  <Citation n={meta.lesson} onLesson={onLesson} />
                  <details>
                    <summary>How it's checked</summary>
                    <p>{meta.rule}</p>
                  </details>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  answerTotal,
  beats,
  rotationFor,
  summary,
  verdictLabel,
  type Beat,
} from "./session";

function answeredCount(step: number): number {
  return beats.slice(0, step + 1).filter((beat) => beat.customer).length;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function App() {
  const [step, setStep] = useState(0);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef(new Map<string, HTMLElement>());

  const atEnd = step >= beats.length - 1;
  const answers = answeredCount(step);
  const showExampleBanner = beats
    .slice(0, step + 1)
    .some((beat) => beat.customer?.example);

  const advance = useCallback(() => {
    if (summaryOpen) return;
    if (step < beats.length - 1) {
      setStep((current) => current + 1);
      return;
    }
    setSummaryOpen(true);
  }, [step, summaryOpen]);

  const back = useCallback(() => {
    if (summaryOpen) {
      setSummaryOpen(false);
      return;
    }
    setStep((current) => Math.max(0, current - 1));
  }, [summaryOpen]);

  const restart = useCallback(() => {
    setSummaryOpen(false);
    setStep(0);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        advance();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        back();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, back]);

  useLayoutEffect(() => {
    const scroller = transcriptRef.current;
    const beat = scroller?.querySelector(".beat.fresh");
    if (!scroller || !(beat instanceof HTMLElement)) return;
    const beatRect = beat.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    if (beatRect.height <= scrollerRect.height - 8) {
      const delta = beatRect.bottom - scrollerRect.bottom + 16;
      if (delta > 0) scroller.scrollTop += delta;
      return;
    }
    // The beat is taller than the pane. Opening: keep the question at the top.
    // Later: keep the new question, which is at the bottom.
    const delta =
      step === 0
        ? beatRect.top - scrollerRect.top
        : beatRect.bottom - scrollerRect.bottom + 16;
    scroller.scrollTop += delta;
  }, [step, summaryOpen]);

  useLayoutEffect(() => {
    const nodes = noteRefs.current;
    if (!summaryOpen) {
      nodes.forEach((el) => {
        for (const animation of el.getAnimations()) animation.cancel();
      });
      return;
    }
    if (prefersReducedMotion()) return;
    const paper = paperRef.current;
    if (!paper) return;
    const origin = paper.getBoundingClientRect();
    const pinned = beats.slice(0, step + 1).flatMap((beat) =>
      beat.customer ? [beat.id] : [],
    );
    const mid = (pinned.length - 1) / 2;
    pinned.forEach((id, index) => {
      const el = nodes.get(id);
      if (!el) return;
      const box = el.getBoundingClientRect();
      const dx = origin.left + origin.width * 0.5 - box.width / 2 - box.left + (index - mid) * 14;
      const dy =
        origin.top + origin.height * 0.5 - box.height / 2 - box.top + ((index % 3) - 1) * 10;
      el.animate(
        [
          { transform: "translate(0px, 0px) scale(1)" },
          {
            transform: `translate(${dx}px, ${dy}px) scale(0.64)`,
          },
        ],
        { duration: 700, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" },
      );
    });
  }, [summaryOpen, step]);

  const primaryLabel = summaryOpen ? "Summary is up" : atEnd ? "Assemble summary" : "Next answer";

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <p className="eyebrow">Office hours</p>
          <h1>Clinical study approvals</h1>
          <p className="context">Automat-it · one customer · Aetna Health, New York</p>
        </div>
        <div className="top-meta">
          <p className="mode">Intrapreneurship · startup mode</p>
          <p className="count">
            {summaryOpen ? "One-page design" : `Answer ${answers} of ${answerTotal}`}
          </p>
          <ol className="dots" aria-hidden="true">
            {Array.from({ length: answerTotal }, (_, index) => (
              <li key={index} className={index < answers ? "on" : ""} />
            ))}
          </ol>
        </div>
      </header>

      <main className="stage">
        <section className="transcript" aria-label="Interview">
          <div className="transcript-scroll" ref={transcriptRef}>
            {beats.slice(0, step + 1).map((beat, index) => (
              <BeatView key={beat.id} beat={beat} fresh={index === step} />
            ))}
          </div>
        </section>

        <section className="board-column" aria-label="Whiteboard">
          <div className="frame">
            <div
              className={summaryOpen ? "paper is-summary" : "paper"}
              ref={paperRef}
            >
              <div className="paper-head">
                <h2>Whiteboard</h2>
                <p>One note per answer. Color is the verdict.</p>
              </div>
              {showExampleBanner ? (
                <aside className="banner-note">
                  <span className="stamp">EXAMPLE DATA</span>
                  <p>
                    The live session stopped at the status-quo question. Answers after that
                    are invented for this mockup. They are not claims about Aetna.
                  </p>
                </aside>
              ) : null}
              <div className="notes">
                {beats.slice(0, step + 1).map((beat, index) => {
                  if (!beat.customer) return null;
                  const noteIndex = beats
                    .slice(0, index + 1)
                    .filter((item) => item.customer).length - 1;
                  return (
                    <article
                      key={beat.id}
                      className={`note verdict-${beat.customer.note.verdict}`}
                      style={{ ["--rot" as string]: `${rotationFor(noteIndex)}deg` }}
                      ref={(node) => {
                        if (node) noteRefs.current.set(beat.id, node);
                        else noteRefs.current.delete(beat.id);
                      }}
                    >
                      <div className="note-card">
                        <header>
                          <span className="theme">{beat.customer.note.theme}</span>
                          {beat.customer.example ? (
                            <span className="stamp">EXAMPLE DATA</span>
                          ) : (
                            <span className="session-chip">Session</span>
                          )}
                        </header>
                        <p>{beat.customer.note.summary}</p>
                        <footer>{verdictLabel[beat.customer.note.verdict]}</footer>
                      </div>
                    </article>
                  );
                })}
                {answers === 0 ? (
                  <p className="empty-board">
                    The board stays blank until the first answer. Then each reply pins a note.
                  </p>
                ) : null}
              </div>
              <ul className="legend">
                <li>
                  <i className="swatch strong" /> Strong, specific
                </li>
                <li>
                  <i className="swatch push" /> Needs a push
                </li>
                <li>
                  <i className="swatch flag" /> Red flag
                </li>
              </ul>
              {summaryOpen ? <SummarySheet /> : null}
            </div>
          </div>
        </section>
      </main>

      <footer className="dock">
        <div className="controls">
          <button type="button" onClick={back} disabled={step === 0 && !summaryOpen}>
            Back
          </button>
          <button type="button" onClick={restart}>
            Restart
          </button>
          <button
            type="button"
            className="primary"
            onClick={advance}
            disabled={summaryOpen}
          >
            {primaryLabel}
            {summaryOpen ? null : <span aria-hidden="true"> →</span>}
          </button>
          <p className="keys">
            <kbd>→</kbd> next answer
            <span className="key-gap" />
            <kbd>←</kbd> back
          </p>
        </div>
        <p className="disclaimer">
          Mockup. Answers after the status-quo question are example data.{" "}
          <a
            href="https://github.com/garrytan/gstack/blob/main/office-hours/SKILL.md"
            target="_blank"
            rel="noreferrer"
          >
            gstack office hours
          </a>
        </p>
      </footer>
    </div>
  );
}

function BeatView({ beat, fresh }: { beat: Beat; fresh: boolean }) {
  return (
    <div className={fresh ? "beat fresh" : "beat"}>
      {beat.customer ? (
        <article className="msg customer">
          <header>
            <span className="who">Automat-it</span>
            {beat.customer.example ? (
              <span className="stamp">EXAMPLE DATA</span>
            ) : (
              <span className="session-chip">Session</span>
            )}
          </header>
          {beat.customer.blocks.map((block) => (
            <p key={block.text}>
              {block.lead ? <strong>{block.lead} </strong> : null}
              {block.text}
            </p>
          ))}
        </article>
      ) : null}
      <article className={fresh ? "msg partner is-current" : "msg partner"}>
        <header>
          <span className="who">Office hours</span>
          <span className="phase">{beat.phase}</span>
        </header>
        {beat.partner.map((block) => (
          <p
            key={block.text}
            className={block.ask || block.text.trimEnd().endsWith("?") ? "ask" : ""}
          >
            {block.lead ? <strong className="lead">{block.lead}</strong> : null}
            {block.text}
          </p>
        ))}
      </article>
      {beat.liveSessionEnds ? (
        <p className="session-rule">
          <strong>Live session stopped here.</strong> Office hours had just asked who does the
          work today, what it costs per study, and how many studies a year. Every answer below
          is example data.
        </p>
      ) : null}
    </div>
  );
}

function SummarySheet() {
  return (
    <article className="sheet" aria-label="One-page design">
      <p className="sheet-kicker">Design</p>
      <h3>{summary.title}</h3>
      <p className="sheet-meta">{summary.meta}</p>

      <div className="sheet-grid">
        <div>
          <section>
            <h4>Problem</h4>
            <p>{summary.problem}</p>
          </section>
          <section>
            <h4>Premises</h4>
            <ol>
              {summary.premises.map((premise) => (
                <li key={premise}>{premise}</li>
              ))}
            </ol>
            <p className="fine">{summary.premiseNote}</p>
          </section>
        </div>
        <div>
          <section>
            <h4>Recommended approach</h4>
            <p>
              <strong>{summary.approachTitle}. </strong>
              {summary.approach}
            </p>
            <p>{summary.considered}</p>
            <p className="fine">{summary.open}</p>
          </section>
          <section className="assignment">
            <h4>Next step</h4>
            <p>{summary.assignment}</p>
            <p className="fine">{summary.success}</p>
          </section>
        </div>
      </div>

      <dl className="diagnostic">
        {summary.diagnostic.map((item) => (
          <div key={item.label}>
            <dt>
              {item.label}
              {item.example ? <span className="stamp">EXAMPLE DATA</span> : null}
            </dt>
            <dd>{item.text}</dd>
          </div>
        ))}
      </dl>
      <p className="fine foot">{summary.exampleFoot}</p>
    </article>
  );
}

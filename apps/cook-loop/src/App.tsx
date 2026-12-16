import { useEffect, useState } from "react";
import { criticPrompt, stages } from "./data/stages.ts";
import { referenceStill, rounds, runMeta, type RoundLog } from "./data/run.ts";
import {
  BAR,
  DIMENSIONS,
  DIMENSION_LABEL,
  barMet,
  calibrate,
  formatScore,
  medianScores,
  needsAnotherCritic,
  scoresByDimension,
  stopAllowsShip,
  type Dimension,
} from "./lib/score.ts";
import { StillView, hasStill } from "./stills.tsx";
import "./stills.css";

const STAGE_IDS = stages.map((stage) => stage.id);

const DIMENSION_COLOR: Record<Dimension, string> = {
  composition: "#1a2421",
  light: "#c46a2f",
  color: "#0f6f6a",
  materials: "#8a4b2f",
  detail: "#2f5580",
};

function signed(value: number) {
  const text = value.toFixed(3);
  return text.startsWith("-") ? text : `+${text}`;
}

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`;
}

function readStart() {
  const params = new URLSearchParams(window.location.search);
  const stageParam = params.get("stage");
  const stage = stageParam && STAGE_IDS.includes(stageParam) ? stageParam : "loop";
  const roundNum = Number(params.get("round") ?? "1");
  const view = params.get("view") === "span" ? "span" : "round";
  return {
    stage,
    round: Number.isFinite(roundNum) && roundNum >= 1 ? Math.floor(roundNum) : 1,
    view,
  } as const;
}

function Capture({ shot }: { shot: number | "reference" }) {
  useEffect(() => {
    document.documentElement.classList.add("capture");
    document.body.classList.add("capture");
    return () => {
      document.documentElement.classList.remove("capture");
      document.body.classList.remove("capture");
    };
  }, []);

  return (
    <main className="capture-root">
      <StillView shot={shot} />
    </main>
  );
}

function ShotFrame({
  label,
  alt,
  src,
  liveShot,
  live,
}: {
  label: string;
  alt: string;
  src: string;
  liveShot?: number;
  live: boolean;
}) {
  const showLive = live && liveShot !== undefined && hasStill(liveShot);
  return (
    <figure className="shot">
      <div className="frame-slot">
        {showLive ? <StillView shot={liveShot} /> : <img src={asset(src)} alt={alt} />}
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function ScoreList({
  current,
  previous,
}: {
  current: Record<Dimension, number>;
  previous?: Record<Dimension, number>;
}) {
  return (
    <ol className="scores">
      {DIMENSIONS.map((dimension) => {
        const value = current[dimension];
        const prior = previous?.[dimension];
        const delta = prior === undefined ? null : value - prior;
        return (
          <li key={dimension}>
            <span className="score-label">{DIMENSION_LABEL[dimension]}</span>
            <span className="track" aria-hidden="true">
              <span className="fill" style={{ width: `${Math.min(value, 100)}%` }} />
              <span className="bar-tick" />
            </span>
            <span className="score-num">
              {formatScore(value)}
              {delta !== null && (
                <small className={delta >= 0 ? "up" : "down"}>
                  {delta >= 0 ? "+" : ""}
                  {formatScore(delta)}
                </small>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function GapChart({ selected }: { selected: number }) {
  const width = 320;
  const height = 132;
  const padL = 28;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const points = rounds.map((round) => {
    const median = medianScores(round.critics);
    const calibrated = {} as Record<Dimension, number>;
    for (const dimension of DIMENSIONS) {
      calibrated[dimension] = calibrate(median[dimension], runMeta.calibrationOffset);
    }
    return calibrated;
  });

  function x(index: number) {
    if (rounds.length === 1) return padL + innerW / 2;
    return padL + (index / (rounds.length - 1)) * innerW;
  }
  function y(value: number) {
    return padT + (1 - value / 100) * innerH;
  }

  return (
    <div className="chart-block">
      <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label="Calibrated critic medians across rounds">
        {[0, 50, 100].map((tick) => (
          <g key={tick}>
            <line x1={padL} x2={width - padR} y1={y(tick)} y2={y(tick)} className="grid-line" />
            <text x={0} y={y(tick) + 3} className="grid-label">
              {tick}
            </text>
          </g>
        ))}
        <line x1={padL} x2={width - padR} y1={y(BAR)} y2={y(BAR)} className="bar-line" />
        {DIMENSIONS.map((dimension) => {
          const d = points
            .map((row, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(row[dimension])}`)
            .join(" ");
          return (
            <g key={dimension}>
              <path d={d} fill="none" stroke={DIMENSION_COLOR[dimension]} strokeWidth="2" />
              {points.map((row, index) => (
                <circle
                  key={index}
                  cx={x(index)}
                  cy={y(row[dimension])}
                  r={rounds[index]?.n === selected ? 3.5 : 2.2}
                  fill={DIMENSION_COLOR[dimension]}
                />
              ))}
            </g>
          );
        })}
        {rounds.map((round, index) => (
          <text key={round.n} x={x(index)} y={height - 4} textAnchor="middle" className="grid-label">
            {round.n}
          </text>
        ))}
      </svg>
      <ul className="legend">
        {DIMENSIONS.map((dimension) => (
          <li key={dimension}>
            <i style={{ background: DIMENSION_COLOR[dimension] }} />
            {DIMENSION_LABEL[dimension]}
          </li>
        ))}
        <li>
          <i className="legend-bar" />
          Bar {BAR}
        </li>
      </ul>
    </div>
  );
}

function CriticCard({ critic }: { critic: RoundLog["critics"][number] }) {
  return (
    <article className="critic">
      <header>
        <h3>{critic.name}</h3>
        <p>{critic.model}</p>
      </header>
      <p className="critic-line">
        {DIMENSIONS.map((dimension) => `${DIMENSION_LABEL[dimension]} ${formatScore(critic.scores[dimension])}`).join(", ")}
      </p>
      <ol>
        {critic.gaps.map((gap) => (
          <li key={gap}>{gap}</li>
        ))}
      </ol>
      <p className="weakest">
        <span>Weakest: </span>
        {critic.weakest}
      </p>
    </article>
  );
}

function Explainer() {
  const start = readStart();
  const [stageId, setStageId] = useState(start.stage);
  const [roundN, setRoundN] = useState(start.round);
  const [view, setView] = useState<"round" | "span">(start.view);
  const [live, setLive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ownOpen, setOwnOpen] = useState(false);

  const stage = stages.find((item) => item.id === stageId) ?? stages[5]!;
  const round = rounds.find((item) => item.n === roundN) ?? rounds[0];
  const roundIndex = round ? rounds.indexOf(round) : -1;
  const previous = roundIndex > 0 ? rounds[roundIndex - 1] : undefined;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.delete("capture");
    params.set("stage", stage.id);
    params.set("view", view);
    if (round) params.set("round", String(round.n));
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", next);
  }, [stage.id, view, round]);

  useEffect(() => {
    if (!playing || rounds.length === 0) return;
    const timer = window.setInterval(() => {
      setRoundN((current) => {
        const known = rounds.some((item) => item.n === current) ? current : rounds[0]!.n;
        const index = rounds.findIndex((item) => item.n === known);
        if (index >= rounds.length - 1) {
          setPlaying(false);
          return known;
        }
        return rounds[index + 1]!.n;
      });
    }, 1700);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      if (rounds.length === 0) return;
      event.preventDefault();
      setPlaying(false);
      setRoundN((current) => {
        const index = Math.max(0, rounds.findIndex((item) => item.n === current));
        const next = event.key === "ArrowRight" ? index + 1 : index - 1;
        return rounds[Math.min(rounds.length - 1, Math.max(0, next))]!.n;
      });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const calibrated = round
    ? (Object.fromEntries(
        DIMENSIONS.map((dimension) => [
          dimension,
          calibrate(medianScores(round.critics)[dimension], runMeta.calibrationOffset),
        ]),
      ) as Record<Dimension, number>)
    : null;
  const previousCalibrated = previous
    ? (Object.fromEntries(
        DIMENSIONS.map((dimension) => [
          dimension,
          calibrate(medianScores(previous.critics)[dimension], runMeta.calibrationOffset),
        ]),
      ) as Record<Dimension, number>)
    : undefined;

  const spreadColumns = round ? Object.values(scoresByDimension(round.critics)) : [];
  const ship = calibrated
    ? stopAllowsShip({
        calibrated,
        cappedJob: runMeta.cappedJob,
        floorReached: false,
        stillsApproved: runMeta.stillsApproved,
        finalChecked: runMeta.finalChecked,
      })
    : false;

  const last = rounds[rounds.length - 1];
  const first = rounds[0];

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Cook Loop</h1>
          <p className="lede">
            Cook is an agent skill for visual work that has to hold up next to a reference. One intake,
            then a loop: build, capture a still, ask fresh critics, fix the weakest part, and repeat.
            This page runs that loop on one original still.
          </p>
        </div>
        <nav className="links" aria-label="Sources">
          <a href="https://github.com/Leonxlnx/cook" target="_blank" rel="noreferrer">
            Cook repo
          </a>
          <a href="https://github.com/Leonxlnx/athenaion" target="_blank" rel="noreferrer">
            Athenaion
          </a>
          <a href="https://x.com/OhadZa/status/2127832364164505688" target="_blank" rel="noreferrer">
            Bookmark
          </a>
        </nav>
      </header>

      <div className="rail-wrap">
        <div className="stages" role="tablist" aria-label="Cook stages">
          {stages.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === stage.id}
              onClick={() => setStageId(item.id)}
            >
              {item.title}
            </button>
          ))}
        </div>
        <section className="stage" aria-live="polite">
          <h2>{stage.title}</h2>
          <p>{stage.summary}</p>
          <p className="in-run">{stage.inThisRun}</p>
          <details>
            <summary>The rules for this step</summary>
            <ul>
              {stage.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </details>
          {stage.id === "loop" && (
            <details>
              <summary>Stills rubric sent to each reviewer</summary>
              <pre>{criticPrompt}</pre>
            </details>
          )}
        </section>
      </div>

      <section className="run" aria-label="Teaching run">
        <div className="run-head">
          <div>
            <h2>{runMeta.title}</h2>
            <p>
              Started {runMeta.started}. Hard cap of {runMeta.capLabel}. Shot {runMeta.shot}. Calibration
              offset {runMeta.calibrationOffset} ({runMeta.calibrationNote})
            </p>
          </div>
          <p className="honest">
            {runMeta.scoreKind === "fresh-critics"
              ? "Reviewers saw only the side-by-side image and the rubric. Medians are eyeballed. Color deltas were measured. The builder's own score does not decide."
              : "Marked self-scored. A fresh reviewer did not score this run. Color deltas were still measured."}
          </p>
        </div>

        {rounds.length === 0 || !round || !calibrated ? (
          <p className="empty">No round is in the ledger yet.</p>
        ) : (
          <>
            <div className="hero">
              <div className="compare">
                <div className="compare-tools">
                  <div className="scrubber" role="tablist" aria-label="Rounds">
                    {rounds.map((item) => (
                      <button
                        key={item.n}
                        type="button"
                        role="tab"
                        aria-selected={item.n === round.n}
                        onClick={() => {
                          setPlaying(false);
                          setRoundN(item.n);
                        }}
                      >
                        Round {item.n}
                      </button>
                    ))}
                  </div>
                  <div className="tool-row">
                    <button
                      type="button"
                      onClick={() => {
                        if (playing) {
                          setPlaying(false);
                          return;
                        }
                        if (round.n === last?.n && first) setRoundN(first.n);
                        setView("round");
                        setPlaying(true);
                      }}
                    >
                      {playing ? "Pause" : "Play rounds"}
                    </button>
                    <button
                      type="button"
                      aria-pressed={view === "span"}
                      onClick={() => setView(view === "span" ? "round" : "span")}
                      disabled={rounds.length < 2}
                    >
                      {view === "span" ? "Show this round" : "Round 1 and last"}
                    </button>
                    <button type="button" aria-pressed={live} onClick={() => setLive((value) => !value)}>
                      {live ? "Show screenshots" : "Show live component"}
                    </button>
                  </div>
                </div>

                <div className={view === "span" ? "frames trio" : "frames pair"}>
                  <ShotFrame
                    label="Reference"
                    alt="Reference still. A lantern on a post at a stone quay, dusk, with a rowboat and a headland."
                    src={referenceStill}
                    live={false}
                  />
                  {view === "span" && first ? (
                    <>
                      <ShotFrame
                        label="Round 1"
                        alt="Round 1 screenshot of the component."
                        src={first.still}
                        liveShot={first.n}
                        live={live}
                      />
                      {last && (
                        <ShotFrame
                          label={`Round ${last.n}`}
                          alt={`Round ${last.n} screenshot of the component.`}
                          src={last.still}
                          liveShot={last.n}
                          live={live}
                        />
                      )}
                    </>
                  ) : (
                    <ShotFrame
                      label={`Round ${round.n}`}
                      alt={`Round ${round.n} screenshot of the component.`}
                      src={round.still}
                      liveShot={round.n}
                      live={live}
                    />
                  )}
                </div>
                <p className="focus">
                  <strong>Focus. </strong>
                  {round.focus}
                </p>
                <ul className="changes">
                  {round.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
                {live && <p className="live-note">Live component. The reviewers scored the screenshot of this markup.</p>}
              </div>

              <aside className="dossier">
                <h3>Critic median</h3>
                <p className="fine">
                  Eyeballed, after calibration. Offset {runMeta.calibrationOffset}. The mark on each track is {BAR}.
                  {needsAnotherCritic(spreadColumns) && round.critics.length < 3 &&
                    " A dimension differs by more than 10, which calls for another reviewer."}
                  {needsAnotherCritic(spreadColumns) && round.critics.length >= 3 &&
                    " Spread stays above 10 after the extra reviewer. The median is the score."}
                </p>
                <ScoreList current={calibrated} previous={previousCalibrated} />
                <GapChart selected={round.n} />
                <h3>Measured color</h3>
                <p className="measured">
                  Saturation mean {signed(round.measured.saturationMean)}, worst cell{" "}
                  {signed(round.measured.saturationWorst)}. Brightness mean {signed(round.measured.brightnessMean)},
                  worst cell {signed(round.measured.brightnessWorst)}.
                  {round.measured.saturationMean < 0
                    ? " A negative saturation delta means the render is greyer than the reference."
                    : " Saturation sits at or above the reference on average."}{" "}
                  Mean absolute RGB difference {round.measured.pixelMae.toFixed(3)} on a 0 to 255 scale. Pixels that
                  differ: {round.measured.changedPixels.toLocaleString("en-US")} of 172,800.
                </p>
                <p className="fine">
                  Color resize is 192 by 256 for this 3:4 still. The skill's sample uses 256 by 144 for 16:9.
                  {round.reviewNote ? ` ${round.reviewNote}` : ""}
                </p>
                {round.notChecked.length > 0 && (
                  <p className="fine">Not checked: {round.notChecked.join(" ")}</p>
                )}
                <h3>Stop check</h3>
                <ul className="stop">
                  <li>
                    {barMet(calibrated)
                      ? "Bar met on every dimension."
                      : `Bar not met. Under 99.9: ${DIMENSIONS.filter((dimension) => calibrated[dimension] < BAR)
                          .map((dimension) => `${DIMENSION_LABEL[dimension]} ${formatScore(calibrated[dimension])}`)
                          .join(", ")}.`}
                  </li>
                  <li>Time: hard cap, no floor. {round.n < rounds.length ? "Cap not reached." : "Cap reached."}</li>
                  <li>{runMeta.stillsApproved ? "Stills approved." : "Stills not approved."}</li>
                  <li>{runMeta.finalChecked ? "Final file checked." : "Final export not started."}</li>
                  <li>{ship ? "Stop check passes." : "Stop check does not pass."}</li>
                </ul>
                <p className="fine">Next: {round.nextFocus}</p>
              </aside>
            </div>

            <div className="notes">
              <h3>Critic notes, round {round.n}</h3>
              <div className="critic-grid">
                {round.critics.map((critic) => (
                  <CriticCard key={critic.name} critic={critic} />
                ))}
              </div>
              <button type="button" className="text-button" aria-expanded={ownOpen} onClick={() => setOwnOpen((value) => !value)}>
                {ownOpen ? "Hide the builder's own score" : "Builder's own score, logged, does not decide"}
              </button>
              {ownOpen && (
                <p className="own">
                  {DIMENSIONS.map((dimension) => `${DIMENSION_LABEL[dimension]} ${formatScore(round.own[dimension])}`).join(", ")}
                  . Written before the reviewers replied. It is not in the median.
                </p>
              )}
              <details className="compare-file">
                <summary>Side-by-side file the reviewers saw</summary>
                <img src={asset(round.compare)} alt={`Reference on the left, round ${round.n} on the right.`} />
              </details>
            </div>

            <p className="table-note">Calibrated critic median for each round. Click a row to open that round.</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Round</th>
                    {DIMENSIONS.map((dimension) => (
                      <th key={dimension} scope="col">
                        {DIMENSION_LABEL[dimension]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((item) => {
                    const median = medianScores(item.critics);
                    return (
                      <tr
                        key={item.n}
                        className={item.n === round.n ? "is-selected" : undefined}
                        onClick={() => {
                          setPlaying(false);
                          setRoundN(item.n);
                        }}
                      >
                        <th scope="row">{item.n}</th>
                        {DIMENSIONS.map((dimension) => (
                          <td key={dimension}>{formatScore(calibrate(median[dimension], runMeta.calibrationOffset))}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default function App() {
  const capture = new URLSearchParams(window.location.search).get("capture");
  if (capture === "reference") return <Capture shot="reference" />;
  if (capture === "1" || capture === "2" || capture === "3" || capture === "4") {
    return <Capture shot={Number(capture)} />;
  }
  return <Explainer />;
}

import { useEffect, useRef, useState } from "react";
import SuperglassApp from "@sg/App";
import { useRun } from "@sg/factory";
import { useDoc } from "@sg/store/docStore";
import { useUI } from "@sg/store/uiStore";
import { documentSummary, landedJson, patchJson } from "./lib/documentJson";
import type { DemoScenario } from "./lib/types";
import { REPLAY } from "./lib/replay";
import {
  RELEASE_SCENARIO,
  applyReplayStep,
  errorText,
  fitWhenReady,
  loadFactory,
  pauseRun,
  presentStory,
  presentationSlides,
  showFlat,
  showStacked,
  simulateLoad,
  stepPresentation,
  stopMotion,
} from "./lib/stageActions";

const BOOKMARK = "https://x.com/RoyOsherove/status/2133273257134436530";
const SITE = "https://superglass.dev/";
const REPO = "https://github.com/royosherove/superglass";

interface ReplayState {
  index: number;
  playing: boolean;
  error: string | null;
  warnings: string[];
  landed: string | null;
}

function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function App() {
  const doc = useDoc((state) => state.doc);
  const viewMode = useUI((state) => state.viewMode);
  const presenting = useUI((state) => state.presenting);
  const factoryView = useUI((state) => state.factoryView);
  const beat = useRun((state) => state.beat);
  const playing = useRun((state) => state.playing);
  const time = useRun((state) => state.time);
  const [replay, setReplay] = useState<ReplayState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const kickoff = useRef<number | null>(null);
  const indexRef = useRef(-1);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearInterval(timer.current);
      if (kickoff.current !== null) window.clearTimeout(kickoff.current);
    };
  }, []);

  function clearTimer(): void {
    if (timer.current !== null) window.clearInterval(timer.current);
    if (kickoff.current !== null) window.clearTimeout(kickoff.current);
    timer.current = null;
    kickoff.current = null;
  }

  function haltReplay(): void {
    clearTimer();
    setReplay((current) => (current ? { ...current, playing: false } : current));
  }

  function applyIndex(index: number, playing: boolean): boolean {
    const step = REPLAY[index];
    if (!step) {
      clearTimer();
      setReplay((current) => (current ? { ...current, playing: false } : current));
      return false;
    }
    try {
      const result = applyReplayStep(step);
      const ids = step.ops.map((op) => (typeof op.id === "string" ? op.id : "")).filter(Boolean);
      indexRef.current = index;
      setReplay({
        index,
        playing,
        error: null,
        warnings: result.warnings,
        landed: landedJson(result.doc, ids),
      });
      return true;
    } catch (error) {
      clearTimer();
      indexRef.current = index;
      setReplay({
        index,
        playing: false,
        error: errorText(error),
        warnings: [],
        landed: null,
      });
      return false;
    }
  }

  function arm(from: number): void {
    clearTimer();
    const tick = (): void => {
      const next = indexRef.current + 1;
      if (next >= REPLAY.length) {
        clearTimer();
        setReplay((current) => (current ? { ...current, playing: false } : current));
        return;
      }
      if (!applyIndex(next, true)) clearTimer();
    };
    indexRef.current = from - 1;
    kickoff.current = window.setTimeout(() => {
      kickoff.current = null;
      tick();
      timer.current = window.setInterval(tick, 1700);
    }, from <= 0 ? 700 : 40);
  }

  function beginReplay(auto: boolean): void {
    stopMotion();
    clearTimer();
    setBusy(null);
    try {
      loadFactory();
    } catch (error) {
      indexRef.current = -1;
      setReplay({ index: -1, playing: false, error: errorText(error), warnings: [], landed: null });
      return;
    }
    useUI.getState().setViewMode("3d");
    useUI.getState().setFactoryView("build");
    window.setTimeout(() => fitWhenReady(), 40);
    indexRef.current = -1;
    setReplay({ index: -1, playing: auto, error: null, warnings: [], landed: null });
    if (auto) arm(0);
  }

  function playEdits(): void {
    if (replay && replay.index >= 0 && replay.index < REPLAY.length - 1 && !replay.error) {
      setReplay({ ...replay, playing: true });
      arm(replay.index + 1);
      return;
    }
    beginReplay(true);
  }

  function nextEdit(): void {
    clearTimer();
    if (!replay || replay.error || replay.index < 0) {
      beginReplay(false);
      window.setTimeout(() => applyIndex(0, false), 400);
      return;
    }
    if (replay.index >= REPLAY.length - 1) {
      setReplay({ ...replay, playing: false });
      return;
    }
    applyIndex(replay.index + 1, false);
  }

  async function onPresent(): Promise<void> {
    haltReplay();
    setReplay(null);
    setBusy("present");
    try {
      await presentStory();
    } finally {
      setBusy(null);
    }
  }

  async function onSimulate(): Promise<void> {
    haltReplay();
    setReplay(null);
    setBusy("simulate");
    try {
      await simulateLoad();
    } finally {
      setBusy(null);
    }
  }

  function onFlat(): void {
    haltReplay();
    setReplay(null);
    showFlat();
  }

  function onStacked(): void {
    haltReplay();
    setReplay(null);
    showStacked();
  }

  function onReset(): void {
    clearTimer();
    stopMotion();
    setReplay(null);
    loadFactory();
    showFlat();
  }

  const step = replay && replay.index >= 0 ? REPLAY[replay.index] : null;
  const scenario = doc.factory?.scenarios?.find((item: DemoScenario) => item.id === RELEASE_SCENARIO);
  const storyStep = scenario?.steps?.[beat];
  const slides = presenting ? presentationSlides() : null;
  const simulating = factoryView === "simulate" && !replay;

  let status = viewMode === "3d" ? "Stacked 3D layers. The sheets are the four bands of the factory." : "2D plan. The four layers share one sheet, north to south.";
  if (presenting && slides) {
    const place = slides.count > 0 ? `Step ${slides.at} of ${slides.count}` : "Presentation";
    const title = storyStep?.title || storyStep?.say;
    status = title ? `${place}. ${title}` : `${place}. A chat message becomes a release.`;
  } else if (simulating) {
    status = `Load simulation of “${scenario?.name ?? "the release"}”. ${formatClock(time)} on the clock${playing ? ", running" : ""}.`;
  } else if (replay) {
    status = step
      ? `Scripted replay ${replay.index + 1} of ${REPLAY.length}. ${step.say}`
      : "Scripted replay ready. The sample is loaded again. The next patch has not been applied.";
  }

  const json = step ? patchJson(step, replay?.index ?? 0, REPLAY.length) : documentSummary(doc);
  const replayLabel =
    replay && step
      ? `Scripted replay · ${replay.index + 1} of ${REPLAY.length} · ${step.title} · not a live agent`
      : replay
        ? "Scripted replay · not a live agent"
        : null;

  return (
    <div className="shell">
      <header className="top">
        <div className="identity">
          <p className="eyebrow">Superglass · MIT · static gallery build</p>
          <h1>AI software factory</h1>
        </div>
        <p className="lede">
          The real Superglass editor, on the built-in factory diagram. Flip the plan into stacked layers, step the
          story, run a day of load, or play a scripted sequence of agent edits. The edits are JSON patches replayed
          in this browser.
        </p>
        <nav className="credits" aria-label="Credits">
          <a href={SITE}>superglass.dev</a>
          <a href={REPO}>royosherove/superglass</a>
          <a href={BOOKMARK}>Nir’s bookmark</a>
        </nav>
      </header>

      <div className="workspace">
        <div className="stage-column">
          {replayLabel ? (
            <p className="replay-flag" role="status">
              {replayLabel}
            </p>
          ) : null}
          <div className="stage-host">
            <SuperglassApp />
          </div>
        </div>
        <aside className="json" aria-label="Diagram JSON">
          <div className="json-head">
            <h2>{step ? "Agent edit" : "Diagram JSON"}</h2>
            <p>{step ? "This patch is a script. No agent is connected." : "The open diagram, counted."}</p>
          </div>
          <pre>{json}</pre>
          {replay?.landed ? <pre className="landed">{replay.landed}</pre> : null}
          {replay?.warnings.length ? <p className="warn">{replay.warnings.join(" ")}</p> : null}
          {replay?.error ? <p className="error">{replay.error}</p> : null}
        </aside>
      </div>

      <footer className="bar">
        <p className="status" role="status">
          {status}
        </p>
        <div className="controls">
          <button type="button" aria-pressed={viewMode === "2d" && !presenting && !simulating && !replay} onClick={onFlat}>
            2D
          </button>
          <button type="button" aria-pressed={viewMode === "3d" && !presenting && !simulating && !replay} onClick={onStacked}>
            3D layers
          </button>
          <button type="button" aria-pressed={presenting} disabled={busy === "present"} onClick={() => void onPresent()}>
            Present
          </button>
          <button type="button" disabled={!presenting} onClick={() => stepPresentation("back")}>
            Previous step
          </button>
          <button type="button" disabled={!presenting} onClick={() => stepPresentation("next")}>
            Next step
          </button>
          <button type="button" aria-pressed={simulating && playing} disabled={busy === "simulate"} onClick={() => void onSimulate()}>
            Simulate load
          </button>
          <button type="button" disabled={!playing} onClick={pauseRun}>
            Pause
          </button>
          <button type="button" aria-pressed={Boolean(replay?.playing)} onClick={playEdits}>
            Play agent edits
          </button>
          <button type="button" onClick={nextEdit}>
            Next edit
          </button>
          <button type="button" onClick={onReset}>
            Reset
          </button>
        </div>
      </footer>
    </div>
  );
}

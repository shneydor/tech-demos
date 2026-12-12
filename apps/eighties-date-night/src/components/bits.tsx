import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { nextRound, type Screen } from "../game";
import { useGame } from "./context";

export function RoundHead({
  kicker,
  title,
  index,
  total,
}: {
  kicker: string;
  title: string;
  index: number;
  total: number;
}) {
  const { dispatch } = useGame();
  return (
    <header className="round-head">
      <button type="button" className="text-btn" data-testid="to-map" onClick={() => dispatch({ type: "go", screen: "hub" })}>
        מפת הערב
      </button>
      <p className="kicker">{kicker}</p>
      <h1>{title}</h1>
      <p className="progress">
        כרטיס {index} מתוך {total}
      </p>
    </header>
  );
}

export function ResultActions({ screen, finale }: { screen: Screen; finale?: boolean }) {
  const { dispatch } = useGame();
  return (
    <div className="stack tight">
      <button
        type="button"
        className="btn primary"
        data-testid="next-round"
        onClick={() => dispatch({ type: "go", screen: nextRound(screen) })}
      >
        {finale ? "אל הכתר ואל הדלת" : "הסיבוב הבא"}
      </button>
      <button type="button" className="btn ghost" onClick={() => dispatch({ type: "go", screen: "hub" })}>
        מפת הערב
      </button>
    </div>
  );
}

export function Countdown({ seconds, active }: { seconds: number; active: boolean }) {
  const [end, setEnd] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) {
      setEnd(null);
      return;
    }
    setEnd(Date.now() + seconds * 1000);
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [active, seconds]);

  const left = end == null ? seconds : Math.max(0, Math.ceil((end - now) / 1000));
  const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <p className={left === 0 ? "timer done" : left <= 5 ? "timer hot" : "timer"} aria-live="polite" data-testid="timer">
      {left === 0 ? "הזמן נגמר" : text}
    </p>
  );
}

export function ScoreLine({ label, points }: { label: string; points: [number, number] }) {
  const { state } = useGame();
  return (
    <p className="score-line">
      <span>{label}</span>
      <strong>
        {state.players[0].name} {points[0]} · {state.players[1].name} {points[1]}
      </strong>
    </p>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <section className="card stack">{children}</section>;
}

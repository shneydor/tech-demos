import { useEffect, useState } from "react";
import { WHO } from "../content";
import { breakdown } from "../game";
import { StickerGraphic } from "./art";
import { Card, ResultActions, RoundHead, ScoreLine } from "./bits";
import { useGame } from "./context";

export function WhoRound() {
  const { state, dispatch } = useGame();
  const who = state.who;
  const item = WHO[who.index];
  const [armed, setArmed] = useState(false);
  const [count, setCount] = useState(3);

  useEffect(() => {
    setArmed(false);
  }, [who.index, who.step]);

  useEffect(() => {
    if (who.step !== "countdown") return;
    setCount(3);
    let current = 3;
    const id = window.setInterval(() => {
      current -= 1;
      if (current <= 0) {
        window.clearInterval(id);
        dispatch({ type: "who-reveal" });
      } else {
        setCount(current);
      }
    }, 700);
    return () => window.clearInterval(id);
  }, [who.step, who.index, dispatch]);

  if (who.step === "results" || !item) {
    const scores = breakdown(state);
    const matches = who.picks.filter((pair, index) => who.scored[index] && pair[0] != null && pair[0] === pair[1]).length;
    return (
      <Card>
        <p className="kicker">הקסטות חזרו למארז</p>
        <h1>
          הסכמתם ב-{matches} מתוך {WHO.length}
        </h1>
        <p>כל הסכמה שווה 14 נקודות לשניכם. מחלוקת שווה צחוק, וזה גם נחשב ערב.</p>
        <ScoreLine label="הנקודות מהסיבוב" points={scores.who} />
        <ResultActions screen="who" />
      </Card>
    );
  }

  const voter: 0 | 1 = who.step === "p1" ? 1 : 0;
  const picks = who.picks[who.index] ?? [null, null];

  return (
    <div className="stack">
      <RoundHead kicker="סיבוב 4 · מי מאיתנו?" title="שלטי קסטות" index={who.index + 1} total={WHO.length} />
      <Card>
        <h2>{item.prompt}</h2>

        {(who.step === "p0" || who.step === "p1") && !armed && (
          <>
            <p>מרימים קסטה בשקט. התור של {state.players[voter].name}, השני לא מציץ.</p>
            <button type="button" className="btn primary" data-testid="who-arm" onClick={() => setArmed(true)}>
              הקסטות אצל {state.players[voter].name}
            </button>
          </>
        )}

        {(who.step === "p0" || who.step === "p1") && armed && (
          <div className="paddle-row">
            {([0, 1] as const).map((choice) => (
              <button
                type="button"
                key={choice}
                className="paddle"
                data-testid={`who-cassette-${choice}`}
                onClick={() => dispatch({ type: "who-pick", player: voter, choice })}
              >
                <StickerGraphic id="tape" />
                <span>{state.players[choice].name}</span>
              </button>
            ))}
          </div>
        )}

        {who.step === "countdown" && (
          <div className="countdown" data-testid="who-countdown">
            <p className="count-num">{count}</p>
            <p>שלוף קסטה!</p>
          </div>
        )}

        {who.step === "reveal" && picks[0] != null && picks[1] != null && (
          <>
            <p className="kicker">3-2-1 שלוף קסטה!</p>
            <div className="paddle-row reveal">
              {([0, 1] as const).map((player) => (
                <div className="paddle static" key={player} data-testid={`who-reveal-${player}`}>
                  <StickerGraphic id="tape" />
                  <span>
                    הקסטה של {state.players[player].name}: {state.players[picks[player] ?? 0].name}
                  </span>
                </div>
              ))}
            </div>
            <p className={picks[0] === picks[1] ? "verdict" : "verdict no"} data-testid="who-verdict">
              {picks[0] === picks[1] ? item.match : item.clash}
            </p>
            <button type="button" className="btn primary" data-testid="who-next" onClick={() => dispatch({ type: "who-next" })}>
              {who.index + 1 === WHO.length ? "לסיכום" : "לשאלה הבאה"}
            </button>
          </>
        )}
      </Card>
    </div>
  );
}

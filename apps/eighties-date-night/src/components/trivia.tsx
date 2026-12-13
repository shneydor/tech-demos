import { useEffect, useState } from "react";
import { LETTERS, TRIVIA } from "../content";
import { asimonLeft, breakdown } from "../game";
import { Card, Countdown, ResultActions, RoundHead, ScoreLine } from "./bits";
import { useGame } from "./context";

export function TriviaRound() {
  const { state, dispatch } = useGame();
  const trivia = state.trivia;
  const item = TRIVIA[trivia.index];
  const player = (trivia.index % 2) as 0 | 1;
  const tokens = asimonLeft(state, player);
  const [drop, setDrop] = useState<"fifty" | "phone" | null>(null);

  useEffect(() => {
    setDrop(null);
  }, [trivia.index]);

  if (trivia.phase === "results" || !item) {
    const scores = breakdown(state);
    const correct = trivia.picks.filter((pick, index) => pick === TRIVIA[index]?.answer).length;
    return (
      <Card>
        <p className="kicker">סוף הטריוויה</p>
        <h1>
          {correct} תשובות נכונות מתוך {TRIVIA.length}
        </h1>
        <p>בלי אסימון שווה 20. אסימון אחד מוריד ל-12, ושניים ל-8. מי שטעה לא נשרף, רק לא צובר.</p>
        <ScoreLine label="הנקודות מהסיבוב" points={scores.trivia} />
        <ResultActions screen="trivia" />
      </Card>
    );
  }

  const eliminated = new Set(trivia.eliminated[trivia.index] ?? []);
  const picked = trivia.picks[trivia.index];

  function spend(kind: "fifty" | "phone") {
    if (tokens < 1) return;
    setDrop(kind);
    dispatch({ type: kind === "fifty" ? "trivia-fifty" : "trivia-phone" });
  }

  return (
    <div className="stack">
      <RoundHead kicker="סיבוב 2 · טריוויה" title="אהבה באייטיז" index={trivia.index + 1} total={TRIVIA.length} />
      <Card>
        <p className="kicker">עונה {state.players[player].name}</p>
        <h2>{item.question}</h2>
        <div className={drop ? "payphone drop" : "payphone"} data-testid="payphone">
          <div className="slot" aria-hidden="true" />
          <p>
            ל{state.players[player].name} נשארו {tokens} אסימונים
          </p>
          {trivia.phase === "ask" && (
            <div className="row">
              <button
                type="button"
                className="btn tiny"
                data-testid="trivia-fifty"
                disabled={tokens < 1 || trivia.fiftyUsed[trivia.index]}
                onClick={() => spend("fifty")}
              >
                אסימון · חצי-חצי
              </button>
              <button
                type="button"
                className="btn tiny"
                data-testid="trivia-phone"
                disabled={tokens < 1 || trivia.phoneUsed[trivia.index]}
                onClick={() => spend("phone")}
              >
                אסימון · חבר טלפוני
              </button>
            </div>
          )}
        </div>

        {trivia.phoneUsed[trivia.index] && trivia.phase === "ask" && (
          <div className="hint" data-testid="phone-hint">
            <Countdown seconds={45} active />
            <p>
              <strong>החבר אומר: </strong>
              {item.hint}
            </p>
          </div>
        )}

        <div className="stack tight">
          {item.options.map((option, optionIndex) => {
            const gone = eliminated.has(optionIndex);
            const showResult = trivia.phase === "reveal";
            const correct = optionIndex === item.answer;
            const chosen = picked === optionIndex;
            const className = [
              "choice",
              gone && trivia.phase === "ask" ? "gone" : "",
              showResult && correct ? "correct" : "",
              showResult && chosen && !correct ? "wrong" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                type="button"
                key={option}
                className={className}
                data-testid={`trivia-option-${optionIndex}`}
                disabled={trivia.phase !== "ask" || gone}
                onClick={() => dispatch({ type: "trivia-answer", option: optionIndex })}
              >
                <span className="letter">{LETTERS[optionIndex]}</span>
                {gone && trivia.phase === "ask" ? "ירד מהקו" : option}
              </button>
            );
          })}
        </div>

        {trivia.phase === "reveal" && (
          <>
            <p className="note">{item.note}</p>
            <button type="button" className="btn primary" data-testid="trivia-next" onClick={() => dispatch({ type: "trivia-next" })}>
              {trivia.index + 1 === TRIVIA.length ? "לסיכום" : "לשאלה הבאה"}
            </button>
          </>
        )}
      </Card>
    </div>
  );
}

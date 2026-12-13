import { useEffect, useState } from "react";
import { LETTERS, QUIZ } from "../content";
import { breakdown, matchCount, verdict } from "../game";
import { Card, ResultActions, RoundHead, ScoreLine } from "./bits";
import { useGame } from "./context";

export function QuizRound() {
  const { state, dispatch } = useGame();
  const quiz = state.quiz;
  const item = QUIZ[quiz.index];
  const [locked, setLocked] = useState<[boolean, boolean]>([false, false]);

  useEffect(() => {
    setLocked([false, false]);
  }, [quiz.index]);

  if (quiz.step === "results" || !item) {
    const matches = matchCount(state);
    const copy = verdict(matches);
    const scores = breakdown(state);
    return (
      <Card>
        <p className="kicker">גיליון מעריב לנוער · הערב</p>
        <h1>{copy.title}</h1>
        <p className="stamp" data-testid="match-score">
          {matches} מתוך {QUIZ.length}
        </p>
        <p className="lede">{copy.body}</p>
        <ScoreLine label="הנקודות מהשאלון" points={scores.quiz} />
        <p className="note">התאמה שווה עשר נקודות לכל אחד. חוץ מזה, לכל תשובה יש משקל משלה, אז מותר לא להסכים.</p>
        <ResultActions screen="quiz" />
      </Card>
    );
  }

  const pair = quiz.picks[quiz.index] ?? [null, null];
  const answering: 0 | 1 = pair[0] == null ? 0 : 1;

  return (
    <div className="stack">
      <RoundHead kicker="סיבוב 1 · בחן את עצמך" title="כמו במעריב לנוער" index={quiz.index + 1} total={QUIZ.length} />

      {quiz.step === "cover" && (
        <Card>
          {!quiz.scored.some(Boolean) && (
            <div className="mode-pick">
              <button type="button" className={quiz.mode === "pass" ? "chip on" : "chip"} onClick={() => dispatch({ type: "quiz-mode", mode: "pass" })}>
                מעבירים טלפון
              </button>
              <button type="button" className={quiz.mode === "together" ? "chip on" : "chip"} onClick={() => dispatch({ type: "quiz-mode", mode: "together" })}>
                עונים ביחד
              </button>
            </div>
          )}
          <h2>{quiz.mode === "pass" ? `הטלפון אצל ${state.players[0].name}` : "עונים ביחד, כל אחד בטור שלו"}</h2>
          <p>אחרי הבחירה התשובה ננעלת. חושפים רק כששניכם מוכנים.</p>
          <button type="button" className="btn primary" data-testid="quiz-ready" onClick={() => dispatch({ type: "quiz-begin" })}>
            אפשר להראות את השאלה
          </button>
        </Card>
      )}

      {quiz.step === "handoff" && (
        <Card>
          <h2>העבירו את הטלפון אל {state.players[1].name}</h2>
          <p>הבחירה של {state.players[0].name} כבר בקסטה. לא מציצים.</p>
          <button type="button" className="btn primary" data-testid="quiz-ready" onClick={() => dispatch({ type: "quiz-begin" })}>
            הטלפון אצל {state.players[1].name}
          </button>
        </Card>
      )}

      {quiz.step === "answer" && quiz.mode === "pass" && (
        <Card>
          <p className="kicker">תור של {state.players[answering].name}</p>
          <h2>{item.prompt}</h2>
          <div className="stack tight">
            {item.options.map((option, optionIndex) => (
              <button
                type="button"
                key={option.text}
                className="choice"
                data-testid={`quiz-option-${optionIndex}`}
                onClick={() => dispatch({ type: "quiz-pick", player: answering, option: optionIndex })}
              >
                <span className="letter">{LETTERS[optionIndex]}</span>
                {option.text}
              </button>
            ))}
          </div>
        </Card>
      )}

      {quiz.step === "answer" && quiz.mode === "together" && (
        <Card>
          <h2>{item.prompt}</h2>
          <div className="split">
            {([0, 1] as const).map((player) => (
              <div key={player} className="stack tight">
                <h3>{state.players[player].name}</h3>
                {locked[player] ? (
                  <button
                    type="button"
                    className="choice on"
                    onClick={() => setLocked((current) => (player === 0 ? [false, current[1]] : [current[0], false]))}
                  >
                    נעול בקסטה · לשינוי
                  </button>
                ) : (
                  item.options.map((option, optionIndex) => (
                    <button
                      type="button"
                      key={option.text}
                      className={pair[player] === optionIndex ? "choice on" : "choice"}
                      data-testid={`quiz-option-${player}-${optionIndex}`}
                      onClick={() => {
                        dispatch({ type: "quiz-pick", player, option: optionIndex });
                        setLocked((current) => (player === 0 ? [true, current[1]] : [current[0], true]));
                      }}
                    >
                      <span className="letter">{LETTERS[optionIndex]}</span>
                      {option.text}
                    </button>
                  ))
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn primary"
            data-testid="quiz-reveal"
            disabled={pair[0] == null || pair[1] == null}
            onClick={() => dispatch({ type: "quiz-reveal" })}
          >
            חושפים
          </button>
        </Card>
      )}

      {quiz.step === "reveal" && pair[0] != null && pair[1] != null && (
        <Card>
          <p className={pair[0] === pair[1] ? "stamp" : "stamp no"}>{pair[0] === pair[1] ? "מאץ׳!" : "לא אותו ערוץ"}</p>
          <h2>{item.prompt}</h2>
          {([0, 1] as const).map((player) => {
            const choice = pair[player];
            return (
              <p key={player}>
                <strong>{state.players[player].name}: </strong>
                {choice == null ? "" : item.options[choice]?.text}
              </p>
            );
          })}
          <button type="button" className="btn primary" data-testid="quiz-next" onClick={() => dispatch({ type: "quiz-next" })}>
            {quiz.index + 1 === QUIZ.length ? "אל הפסק הדין" : "לשאלה הבאה"}
          </button>
        </Card>
      )}
    </div>
  );
}

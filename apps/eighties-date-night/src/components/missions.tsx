import { MISSIONS } from "../content";
import { breakdown } from "../game";
import { Card, Countdown, ResultActions, RoundHead, ScoreLine } from "./bits";
import { useGame } from "./context";

export function MissionsRound() {
  const { state, dispatch } = useGame();
  const missions = state.missions;
  const item = MISSIONS[missions.index];
  const lead = (missions.index % 2) as 0 | 1;

  if (missions.phase === "results" || !item) {
    const scores = breakdown(state);
    const wins = missions.results.filter((result) => result === "success").length;
    return (
      <Card>
        <p className="kicker">סוף המשימות</p>
        <h1>
          הצלחתם ב-{wins} מתוך {MISSIONS.length}
        </h1>
        <p>מי שהוביל את המשימה מקבל 24, בן או בת הזוג 12. דילוג לא שובר כלום, רק לא מוסיף.</p>
        <ScoreLine label="הנקודות מהסיבוב" points={scores.missions} />
        <ResultActions screen="missions" />
      </Card>
    );
  }

  return (
    <div className="stack">
      <RoundHead kicker="סיבוב 3 · משימות" title={item.title} index={missions.index + 1} total={MISSIONS.length} />
      <Card>
        <p className="kicker">{item.kicker}</p>
        <p className="note">מוביל: {state.players[lead].name}</p>
        {missions.phase !== "secret" && <p className="lede">{item.text}</p>}

        {missions.phase === "intro" && item.secret && (
          <button type="button" className="btn primary" data-testid="mission-secret" onClick={() => dispatch({ type: "mission-secret" })}>
            רק {state.players[lead].name} רואה את הפתק
          </button>
        )}
        {missions.phase === "intro" && !item.secret && (
          <button type="button" className="btn primary" data-testid="mission-start" onClick={() => dispatch({ type: "mission-play" })}>
            מתחילים את השעון
          </button>
        )}

        {missions.phase === "secret" && (
          <>
            <div className="secret" data-testid="mission-prompt">
              <p className="kicker">פתק סודי</p>
              <p>{item.secret}</p>
            </div>
            <button type="button" className="btn primary" data-testid="mission-start" onClick={() => dispatch({ type: "mission-play" })}>
              החבא והתחל
            </button>
          </>
        )}

        {missions.phase === "play" && (
          <>
            <Countdown seconds={item.seconds} active />
            <div className="row">
              <button type="button" className="btn good" data-testid="mission-success" onClick={() => dispatch({ type: "mission-mark", result: "success" })}>
                הצלחנו! (+נקודות)
              </button>
              <button type="button" className="btn ghost" data-testid="mission-skip" onClick={() => dispatch({ type: "mission-mark", result: "skip" })}>
                דלג
              </button>
            </div>
          </>
        )}

        {missions.phase === "logged" && (
          <>
            <p className="stamp">{missions.results[missions.index] === "success" ? "נכנס לניקוד" : "דילגתם יפה"}</p>
            <button type="button" className="btn primary" data-testid="mission-next" onClick={() => dispatch({ type: "mission-next" })}>
              {missions.index + 1 === MISSIONS.length ? "לסיכום" : "למשימה הבאה"}
            </button>
          </>
        )}
      </Card>
    </div>
  );
}

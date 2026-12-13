import { CONFESSIONS, REACTIONS } from "../content";
import { breakdown } from "../game";
import { Card, ResultActions, RoundHead, ScoreLine } from "./bits";
import { useGame } from "./context";

export function ConfessionsRound() {
  const { state, dispatch } = useGame();
  const confessions = state.confessions;
  const item = CONFESSIONS[confessions.index];
  const speaker = (confessions.index % 2) as 0 | 1;

  if (confessions.phase === "results" || !item) {
    const scores = breakdown(state);
    const brave = confessions.confessed.filter((value) => value === "yes").length;
    return (
      <Card>
        <p className="kicker">סוף הווידויים</p>
        <h1>{brave} וידויים אמיצים</h1>
        <p>כל וידוי שנאמר בקול שווה 16 למי שדיבר. כרטיס שנשמר לאחר כך פשוט נשאר בקופסה.</p>
        <ScoreLine label="הנקודות מהסיבוב" points={scores.confessions} />
        <ResultActions screen="confessions" finale />
      </Card>
    );
  }

  const reaction = confessions.reactions[confessions.index];

  return (
    <div className="stack">
      <RoundHead kicker="סיבוב 5 · וידויים" title="כרטיס הפוך" index={confessions.index + 1} total={CONFESSIONS.length} />
      {confessions.phase === "cover" && (
        <button type="button" className="card flip" data-testid="confession-flip" onClick={() => dispatch({ type: "confess-open" })}>
          <p className="kicker">תור של {state.players[speaker].name}</p>
          <h2>הופכים את הכרטיס</h2>
          <p>השני רק מקשיב. מותר להגיב אחר כך במדבקה, לא באמצע המשפט.</p>
        </button>
      )}
      {confessions.phase === "open" && (
        <Card>
          <p className="kicker">{state.players[speaker].name} מקריא</p>
          <h2>{item.title}</h2>
          <p className="lede">{item.text}</p>
          <div className="row">
            <button
              type="button"
              className="btn good"
              data-testid="confession-brave"
              disabled={confessions.scored[confessions.index]}
              onClick={() => dispatch({ type: "confess-mark", result: "yes" })}
            >
              וידוי אמיץ! (+נקודות)
            </button>
            <button
              type="button"
              className="btn ghost"
              data-testid="confession-skip"
              disabled={confessions.scored[confessions.index]}
              onClick={() => dispatch({ type: "confess-mark", result: "skip" })}
            >
              נשמור לאחר כך
            </button>
          </div>
          <div className="reactions" role="group" aria-label="מדבקת תגובה">
            {REACTIONS.map((itemReaction) => (
              <button
                type="button"
                key={itemReaction.id}
                className={reaction === itemReaction.id ? "chip on" : "chip"}
                onClick={() => dispatch({ type: "confess-react", reaction: itemReaction.id })}
              >
                {itemReaction.label}
              </button>
            ))}
          </div>
          {confessions.scored[confessions.index] && (
            <button type="button" className="btn primary" data-testid="confession-next" onClick={() => dispatch({ type: "confess-next" })}>
              {confessions.index + 1 === CONFESSIONS.length ? "לסיכום" : "לכרטיס הבא"}
            </button>
          )}
        </Card>
      )}
    </div>
  );
}

import { useState } from "react";
import { AVATARS, type AvatarId } from "../content";
import { firstOpenRound } from "../game";
import { AvatarBadge } from "./art";
import { useGame } from "./context";

export function Setup() {
  const { state, dispatch } = useGame();
  const [names, setNames] = useState<[string, string]>([
    state.started ? state.players[0].name : "",
    state.started ? state.players[1].name : "",
  ]);
  const [avatars, setAvatars] = useState<[AvatarId, AvatarId]>([state.players[0].avatar, state.players[1].avatar]);
  const [mode, setMode] = useState<"pass" | "together">(state.quiz.mode);

  function start(screen: "quiz" | "hub") {
    dispatch({ type: "start", names, avatars, mode, screen });
  }

  return (
    <div className="stack">
      <section className="hero">
        <p className="kicker">גיליון הספה · האייטיז</p>
        <h1>ערב זוגי באייטיז</h1>
        <p className="lede">
          שאלות, משימות והפתעות לשעה עד שעה וחצי על הספה. חמישה סיבובים ברצף, או קפיצה לסיבוב אחד. המשחק נשמר אצלכם בדפדפן.
        </p>
      </section>

      <form
        className="card stack"
        onSubmit={(event) => {
          event.preventDefault();
          start("quiz");
        }}
      >
        <h2>מי על הספה</h2>
        {([0, 1] as const).map((index) => (
          <div className="player-setup" key={index}>
            <h3>שחקן {index === 0 ? "ראשון" : "שני"}</h3>
            <label className="field">
              <span>שם</span>
              <input
                data-testid={`input-name-${index}`}
                maxLength={18}
                placeholder={index === 0 ? "כרית" : "אסימון"}
                value={names[index]}
                onChange={(event) => {
                  const next: [string, string] = [names[0], names[1]];
                  next[index] = event.target.value;
                  setNames(next);
                }}
              />
            </label>
            <div className="avatars" role="radiogroup" aria-label="תג כריות כתפיים">
              {AVATARS.map((avatar) => (
                <button
                  type="button"
                  key={avatar.id}
                  className={avatars[index] === avatar.id ? "avatar-btn on" : "avatar-btn"}
                  aria-pressed={avatars[index] === avatar.id}
                  data-testid={`avatar-${index}-${avatar.id}`}
                  onClick={() => {
                    const next: [AvatarId, AvatarId] = [avatars[0], avatars[1]];
                    next[index] = avatar.id;
                    setAvatars(next);
                  }}
                >
                  <span className="avatar">
                    <AvatarBadge id={avatar.id} />
                  </span>
                  <span>{avatar.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="mode-pick">
          <h3>איך עונים על השאלון</h3>
          <button
            type="button"
            className={mode === "pass" ? "chip on" : "chip"}
            aria-pressed={mode === "pass"}
            onClick={() => setMode("pass")}
          >
            מעבירים טלפון
          </button>
          <button
            type="button"
            className={mode === "together" ? "chip on" : "chip"}
            aria-pressed={mode === "together"}
            data-testid="mode-together"
            onClick={() => setMode("together")}
          >
            עונים ביחד על המסך
          </button>
        </div>

        <button type="submit" className="btn primary" data-testid="btn-start">
          מתחילים את הערב
        </button>
        <button type="button" className="btn ghost" data-testid="btn-map" onClick={() => start("hub")}>
          קודם מפת הסיבובים
        </button>
        <p className="note">אם מדלגים על השם, תיכנסו ככרית וכאסימון. אפשר לתקן אחר כך.</p>
      </form>
    </div>
  );
}

export function Hub() {
  const { state, dispatch, scores } = useGame();
  const done = ["quiz", "trivia", "missions", "who", "confessions"].filter((id) => {
    if (id === "quiz") return state.quiz.scored.every(Boolean);
    if (id === "trivia") return state.trivia.scored.every(Boolean);
    if (id === "missions") return state.missions.scored.every(Boolean);
    if (id === "who") return state.who.scored.every(Boolean);
    return state.confessions.scored.every(Boolean);
  }).length;

  return (
    <div className="stack">
      <section className="hero">
        <p className="kicker">משחקים בקצב שלכם</p>
        <h1>מפת הערב</h1>
        <p className="lede">
          סיימתם {done} מתוך 5. הנקודות כרגע {scores.total[0]} ל{state.players[0].name} ו-{scores.total[1]} ל
          {state.players[1].name}. אפשר לצאת באמצע ולחזור, אותו דפדפן זוכר.
        </p>
        <button type="button" className="btn primary" data-testid="continue" onClick={() => dispatch({ type: "go", screen: firstOpenRound(state) })}>
          {done === 5 ? "אל הדלת והמדבקות" : "ממשיכים מאיפה שהפסקנו"}
        </button>
      </section>

      <ol className="map">
        <MapItem id="quiz" title="בחן את עצמך" blurb="מאץ׳ של מעריב לנוער" done={state.quiz.scored.every(Boolean)} />
        <MapItem id="trivia" title="טריוויה" blurb="אסימון אם נתקעתם" done={state.trivia.scored.every(Boolean)} />
        <MapItem id="missions" title="משימות" blurb="פנטומימה, ליפ סינק, סלואו" done={state.missions.scored.every(Boolean)} />
        <MapItem id="who" title="מי מאיתנו?" blurb="שולפים קסטה" done={state.who.scored.every(Boolean)} />
        <MapItem id="confessions" title="וידויים" blurb="כרטיס אחד, בתורות" done={state.confessions.scored.every(Boolean)} />
        <li>
          <button type="button" className="map-item finale-link" data-testid="round-finale" onClick={() => dispatch({ type: "go", screen: "finale" })}>
            <span className="num">★</span>
            <span>
              <strong>דלת הארון</strong>
              <small>הכתר, הגיליון, והמדבקות</small>
            </span>
          </button>
        </li>
      </ol>
    </div>
  );
}

function MapItem({ id, title, blurb, done }: { id: "quiz" | "trivia" | "missions" | "who" | "confessions"; title: string; blurb: string; done: boolean }) {
  const { dispatch } = useGame();
  const number = { quiz: "1", trivia: "2", missions: "3", who: "4", confessions: "5" }[id];
  return (
    <li>
      <button type="button" className={done ? "map-item done" : "map-item"} data-testid={`round-${id}`} onClick={() => dispatch({ type: "go", screen: id })}>
        <span className="num">{number}</span>
        <span>
          <strong>{title}</strong>
          <small>{done ? "הושלם · אפשר לחזור" : blurb}</small>
        </span>
      </button>
    </li>
  );
}

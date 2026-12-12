import { useEffect, useState } from "react";
import { PLAYLIST, spotifyUrl, youtubeUrl } from "../content";
import { asimonLeft } from "../game";
import { AvatarBadge } from "./art";
import { useGame } from "./context";

export function LightOrgan({ on }: { on: boolean }) {
  return (
    <div className={on ? "organ on" : "organ"} aria-hidden="true">
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
      <span className="blob b4" />
    </div>
  );
}

export function TopBar({ onPlaylist }: { onPlaylist: () => void }) {
  const { state, dispatch, scores } = useGame();
  const [confirming, setConfirming] = useState(false);

  return (
    <header className="topbar">
      <div className="score-row">
        {state.players.map((player, index) => {
          const playerIndex = index as 0 | 1;
          return (
            <div className="score-chip" key={player.name + index}>
              <span className="avatar tiny">
                <AvatarBadge id={player.avatar} />
              </span>
              <span className="who-name">{player.name}</span>
              <strong data-testid={`score-${index}`}>{scores.total[playerIndex]}</strong>
              <span className="token" data-testid={`asimon-${index}`}>
                אסימון {asimonLeft(state, playerIndex)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="top-actions">
        <button
          type="button"
          className={state.lights ? "icon-btn on" : "icon-btn"}
          aria-pressed={state.lights}
          data-testid="light-toggle"
          onClick={() => dispatch({ type: "toggle-lights" })}
        >
          אורגן אורות
        </button>
        <button type="button" className="icon-btn" data-testid="playlist-toggle" onClick={onPlaylist}>
          פלייליסט
        </button>
        {state.started &&
          (confirming ? (
            <span className="confirm">
              <button type="button" className="icon-btn danger" data-testid="reset-yes" onClick={() => dispatch({ type: "reset" })}>
                מוחקים
              </button>
              <button type="button" className="icon-btn" onClick={() => setConfirming(false)}>
                בעצם לא
              </button>
            </span>
          ) : (
            <button type="button" className="icon-btn" data-testid="reset" onClick={() => setConfirming(true)}>
              איפוס
            </button>
          ))}
      </div>
    </header>
  );
}

export function Playlist({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  let side = "";
  return (
    <div className="drawer-back" onClick={onClose} data-testid="playlist-drawer">
      <aside className="drawer" role="dialog" aria-label="פלייליסט אייטיז" onClick={(event) => event.stopPropagation()}>
        <header className="drawer-head">
          <p className="kicker">כמו במקלט</p>
          <h2>פלייליסט לערב</h2>
          <button type="button" className="icon-btn" onClick={onClose} data-testid="playlist-close">
            סוגרים
          </button>
        </header>
        <ol className="tracklist">
          {PLAYLIST.map((track) => {
            const showSide = track.side !== side;
            side = track.side;
            return (
              <li key={track.query}>
                {showSide && <p className="side-label">צד {track.side}</p>}
                <div className="track">
                  <div>
                    <strong>{track.title}</strong>
                    <span>
                      {track.artist} · {track.year}
                    </span>
                  </div>
                  <div className="track-links">
                    <a href={spotifyUrl(track.query)} target="_blank" rel="noreferrer">
                      ספוטיפיי
                    </a>
                    <a href={youtubeUrl(track.query)} target="_blank" rel="noreferrer">
                      יוטיוב
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="note">הקישורים נפתחים בחיפוש, בלי לנגן מתוך המשחק. תבחרו שיר ותחזרו לספה.</p>
      </aside>
    </div>
  );
}

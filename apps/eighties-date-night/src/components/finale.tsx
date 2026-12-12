import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { STICKERS, type StickerId } from "../content";
import { crown } from "../game";
import { StickerGraphic } from "./art";
import { ScoreLine } from "./bits";
import { useGame } from "./context";

type Drag =
  | { kind: "new"; sticker: StickerId; x: number; y: number; startX: number; startY: number }
  | { kind: "move"; uid: string; sticker: StickerId; x: number; y: number; startX: number; startY: number };

export function Finale() {
  const { state, dispatch, scores } = useGame();
  const prize = crown(state, scores);
  const doorRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const placed = new Set(state.door.map((item) => item.sticker));

  function setDragBoth(value: Drag | null) {
    dragRef.current = value;
    setDrag(value);
  }

  function pointFor(clientX: number, clientY: number, fallback: boolean): { x: number; y: number } {
    const door = doorRef.current?.getBoundingClientRect();
    if (!fallback && door && clientX >= door.left && clientX <= door.right && clientY >= door.top && clientY <= door.bottom) {
      return {
        x: ((clientX - door.left) / door.width) * 100,
        y: ((clientY - door.top) / door.height) * 100,
      };
    }
    const index = state.door.length;
    return { x: 22 + (index % 3) * 26, y: 22 + Math.floor(index / 3) * 18 };
  }

  function inside(clientX: number, clientY: number): boolean {
    const door = doorRef.current?.getBoundingClientRect();
    return Boolean(door && clientX >= door.left && clientX <= door.right && clientY >= door.top && clientY <= door.bottom);
  }

  function onUp(event: ReactPointerEvent) {
    const current = dragRef.current;
    setDragBoth(null);
    if (!current) return;
    const moved = Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 10;
    if (current.kind === "new") {
      if (!moved || inside(event.clientX, event.clientY)) {
        const point = pointFor(event.clientX, event.clientY, !moved || !inside(event.clientX, event.clientY));
        const uid = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now()}`;
        dispatch({ type: "stick", uid, sticker: current.sticker, x: point.x, y: point.y });
      }
      return;
    }
    if (inside(event.clientX, event.clientY)) {
      const point = pointFor(event.clientX, event.clientY, false);
      dispatch({ type: "move-sticker", uid: current.uid, x: point.x, y: point.y });
    } else if (moved) {
      dispatch({ type: "peel", uid: current.uid });
    }
  }

  return (
    <div className="stack">
      <section className="hero">
        <p className="kicker">ולזוכה</p>
        <h1 data-testid="crown-title">{prize.title}</h1>
        <p className="lede">{prize.body}</p>
      </section>

      <section className="card stack">
        <h2>הניקוד</h2>
        <ScoreLine label="שאלון" points={scores.quiz} />
        <ScoreLine label="טריוויה" points={scores.trivia} />
        <ScoreLine label="משימות" points={scores.missions} />
        <ScoreLine label="מי מאיתנו" points={scores.who} />
        <ScoreLine label="וידויים" points={scores.confessions} />
        <ScoreLine label="סך הכל" points={scores.total} />
        <button type="button" className="btn ghost" data-testid="to-map" onClick={() => dispatch({ type: "go", screen: "hub" })}>
          חזרה למפה
        </button>
      </section>

      <section className="finale-layout">
        <div className="door-wrap">
          <div className="door" dir="ltr" ref={doorRef} data-testid="door">
            <div className="door-title" dir="rtl">
              דלת הארון
            </div>
            {state.door.map((item) => (
              <div
                key={item.uid}
                className="placed"
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                data-testid={`placed-${item.sticker}`}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setDragBoth({
                    kind: "move",
                    uid: item.uid,
                    sticker: item.sticker,
                    x: event.clientX,
                    y: event.clientY,
                    startX: event.clientX,
                    startY: event.clientY,
                  });
                }}
                onPointerMove={(event) => {
                  if (!dragRef.current || dragRef.current.kind !== "move" || dragRef.current.uid !== item.uid) return;
                  setDragBoth({ ...dragRef.current, x: event.clientX, y: event.clientY });
                }}
                onPointerUp={onUp}
              >
                <StickerGraphic id={item.sticker} />
                <button
                  type="button"
                  className="peel"
                  aria-label="לקלף"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => dispatch({ type: "peel", uid: item.uid })}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="card stack">
          <h2>גיליון מדבקות אייטיז</h2>
          <p className="note">לוחצים להדביק, או גוררים אל הדלת. גרירה החוצה מקלפת. המדבקות נשמרות עם הערב.</p>
          <div className="sheet">
            {STICKERS.map((sticker) => {
              const used = placed.has(sticker.id);
              return (
                <button
                  type="button"
                  key={sticker.id}
                  className={used ? "sticker-btn used" : "sticker-btn"}
                  disabled={used}
                  data-testid={`sticker-${sticker.id}`}
                  onPointerDown={(event) => {
                    if (used) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDragBoth({
                      kind: "new",
                      sticker: sticker.id,
                      x: event.clientX,
                      y: event.clientY,
                      startX: event.clientX,
                      startY: event.clientY,
                    });
                  }}
                  onPointerMove={(event) => {
                    if (!dragRef.current || dragRef.current.kind !== "new" || dragRef.current.sticker !== sticker.id) return;
                    setDragBoth({ ...dragRef.current, x: event.clientX, y: event.clientY });
                  }}
                  onPointerUp={onUp}
                >
                  <StickerGraphic id={sticker.id} />
                  <span>{sticker.label}</span>
                </button>
              );
            })}
          </div>
          {state.door.length > 0 && (
            <button type="button" className="text-btn" data-testid="peel-all" onClick={() => dispatch({ type: "peel-all" })}>
              קלפו הכל
            </button>
          )}
        </div>
      </section>

      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          <StickerGraphic id={drag.sticker} />
        </div>
      )}
    </div>
  );
}

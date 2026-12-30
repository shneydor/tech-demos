import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { rankAttention } from "../lib/attention";
import { stopSpeaking } from "../lib/speech";
import { store, useNow, useSeat } from "../lib/store";
import { EssayMap } from "./EssayMap";
import { InHand } from "./InHand";
import { Knowledge } from "./Knowledge";
import { Talk } from "./Talk";

export const FAR_URL = "?view=far";
const SOUND_KEY = "tech-demos/the-seat/sound";

function useHash(): string {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => decodeURIComponent(location.hash.slice(1)),
  );
}

function readSound(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function NearView() {
  const { state } = useSeat();
  const now = useNow();
  const hash = useHash();
  const [aloud, setAloud] = useState(readSound);
  const [blocked, setBlocked] = useState(false);
  const [asking, setAsking] = useState(false);
  const main = useRef<HTMLElement>(null);

  const page = hash.startsWith("knowledge") ? "knowledge" : hash === "essay" ? "essay" : "hand";
  const note = page === "knowledge" ? hash.slice("knowledge/".length) : "";

  const handKey = JSON.stringify(state.inHand);
  useEffect(() => {
    // A new item starts at its top, even if the last one was scrolled.
    if (page === "hand" && window.scrollY > 0) window.scrollTo({ top: 0 });
  }, [handKey, page]);

  useEffect(() => {
    // Hash links to these pages match no element, so the browser keeps the old scroll position.
    if (page !== "hand") window.scrollTo({ top: 0 });
  }, [page, note]);

  const inHandId = state.inHand?.kind === "item" ? state.inHand.id : null;
  const others = rankAttention(state.items, now).filter((r) => r.item.id !== inHandId);

  const openFar = () => {
    const w = window.open(FAR_URL, "the-seat-far", "popup,width=1280,height=720");
    setBlocked(!w);
    w?.focus();
  };

  return (
    <div className="near">
      <header className="bar">
        <a className="brand" href="#">
          The Seat
        </a>
        <nav aria-label="Near view">
          <a href="#" aria-current={page === "hand" ? "page" : undefined}>
            In hand
          </a>
          <a href="#knowledge/index.md" aria-current={page === "knowledge" ? "page" : undefined}>
            Knowledge
          </a>
          <a href="#essay" aria-current={page === "essay" ? "page" : undefined}>
            The essay
          </a>
        </nav>
        <button type="button" className="outline small far-button" onClick={openFar}>
          Open far view
        </button>
      </header>
      {blocked && (
        <p className="blocked" role="alert">
          The browser blocked the new window.{" "}
          <a href={FAR_URL} target="_blank" rel="noopener">
            Open the far view in a tab
          </a>
        </p>
      )}

      <div className="near-body" data-page={page}>
        <main ref={main}>
          {page === "hand" && (
            <>
              <p className="example">Example day. The agents are simulated.</p>
              <InHand state={state} now={now} />
              {others.length > 0 && state.inHand?.kind !== "resume" && (
                <section className="queue" aria-labelledby="queue-title">
                  <h2 id="queue-title">{inHandId ? "Also waiting" : "Needs you"}</h2>
                  <ul className="rows needs">
                    {others.slice(0, 4).map(({ item, level, reasons }) => (
                      <li key={item.id} data-level={level}>
                        <button type="button" onClick={() => store.dispatch({ type: "take", what: { kind: "item", id: item.id } })}>
                          <strong>{item.ask || item.result?.title}</strong>
                          <span>
                            {item.threadTitle}. {reasons.join(". ")}.
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
          {page === "knowledge" && <Knowledge path={note} state={state} now={now} />}
          {page === "essay" && <EssayMap />}
        </main>
        <Talk
          aloud={aloud}
          onSay={() => {
            if (page !== "hand") location.hash = "";
          }}
        />
      </div>

      <footer>
        <p>
          An unofficial recreation of <a href="https://mattwood.blog/the-seat/">The Seat</a> by Matt Wood. The agents are simulated and the day is made up. There is no
          affiliation with Matt Wood.
        </p>
        <div className="settings">
          <button
            type="button"
            className="link"
            aria-pressed={aloud}
            onClick={() => {
              if (aloud) stopSpeaking();
              try {
                localStorage.setItem(SOUND_KEY, aloud ? "off" : "on");
              } catch {
                // The choice then lasts until the page closes.
              }
              setAloud(!aloud);
            }}
          >
            Spoken replies: {aloud ? "on" : "off"}
          </button>
          {asking ? (
            <span className="confirm">
              Clear everything you added?{" "}
              <button
                type="button"
                className="link"
                onClick={() => {
                  store.reset();
                  setAsking(false);
                  location.hash = "";
                }}
              >
                Yes, reset
              </button>{" "}
              <button type="button" className="link" onClick={() => setAsking(false)}>
                Keep it
              </button>
            </span>
          ) : (
            <button type="button" className="link" onClick={() => setAsking(true)}>
              Reset the example day
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

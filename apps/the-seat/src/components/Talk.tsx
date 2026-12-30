import { useEffect, useRef, useState } from "react";
import { store, useSeat } from "../lib/store";
import { speakAloud, stopSpeaking, useTalk } from "../lib/speech";

const SAMPLES = [
  "Find out what it costs to insulate the garden studio",
  "Make the bread timer ring once and then go quiet",
  "I've been thinking a good tool should be quiet by default",
  "Find a free morning next week for the studio visit",
  "Draft a closing paragraph for the slow tools essay",
  "I changed my mind, no heater in the studio",
];

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const isControl = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest("button, a, summary, [role=button]");

export function Talk({ aloud, onSay }: { aloud: boolean; onSay: () => void }) {
  const { state, live } = useSeat();
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // Replies are spoken only to someone who spoke, and only in the window they spoke to.
  const spokeAt = useRef(0);

  const send = (text: string, byVoice: boolean) => {
    if (!text.trim()) return;
    stopSpeaking();
    spokeAt.current = byVoice ? Date.now() : 0;
    store.dispatch({ type: "say", text });
    onSay();
  };
  const talk = useTalk((text) => send(text, true));
  const { supported, phase, latched, words, problem, press, release, cancel } = talk;
  const mustType = !supported || (!!problem && problem.code !== "no-speech");
  const showField = typing || mustType;

  useEffect(() => {
    if (phase !== "idle") store.setLive({ text: words, mode: "listening" });
    else if (draft.trim()) store.setLive({ text: draft, mode: "typing" });
    else store.setLive({ text: "", mode: "idle" });
  }, [phase, words, draft]);

  const reply = state.reply;
  useEffect(() => {
    // A job's result can arrive some time after the request, so allow a minute.
    if (aloud && reply?.text && spokeAt.current && Date.now() - spokeAt.current < 60_000) speakAloud(reply.text);
  }, [aloud, reply?.at, reply?.text]);

  useEffect(() => {
    if (!supported) return;
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
      if (e.code !== "Space" || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      if (isControl(e.target) && e.target !== button.current) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space" || isTypingTarget(e.target)) return;
      // Firefox clicks a focused button on key up, which would start listening again.
      if (e.target === button.current) e.preventDefault();
      release();
    };
    // After a mouse click, let go of the button, so Space goes back to talking.
    const click = (e: MouseEvent) => {
      if (e.detail > 0 && isControl(e.target) && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    };
    window.addEventListener("click", click);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("click", click);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [supported, press, release, cancel]);

  const label =
    phase === "starting" ? "Opening the microphone" : phase === "finishing" ? "Got it" : phase === "listening" ? (latched ? "Listening. Tap to send" : "Listening. Let go to send") : "Hold to talk";

  const heard = live.text || (phase === "idle" ? state.heard?.text : "");

  return (
    <section className="talk" aria-label="Talk to the Seat">
      <div className="exchange">
        <p className={live.text ? "heard heard-live" : "heard"}>
          <span className="who">You</span>
          <span>{heard || (phase === "idle" ? "Say what you want, or tap a sample." : "…")}</span>
        </p>
        <div aria-live="polite">
          {phase === "idle" && !live.text && reply && (
            <p className="reply">
              <span className="who">Seat</span>
              <span>
                {reply.text}
                {reply.note && <span className="reply-note">{reply.note}</span>}
              </span>
            </p>
          )}
        </div>
        {problem && (
          <p className="problem" role="alert">
            {problem.text}
          </p>
        )}
        {!supported && <p className="problem">This browser has no speech recognition. Type, or tap a sample.</p>}
      </div>

      <div className="samples" role="group" aria-label="Sample requests">
        {SAMPLES.map((text) => (
          <button key={text} type="button" className="sample" onClick={() => send(text, false)}>
            {text}
          </button>
        ))}
      </div>

      {showField && (
        <form
          className="type"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft, false);
            setDraft("");
          }}
        >
          <input
            ref={field}
            value={draft}
            maxLength={400}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type what you would say"
            aria-label="Type what you would say"
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" className="solid" disabled={!draft.trim()}>
            Send
          </button>
        </form>
      )}

      <div className="controls" data-silent={!supported || undefined}>
        <button
          type="button"
          className="quiet"
          aria-expanded={showField}
          disabled={mustType}
          onClick={() => {
            setTyping(!typing);
            if (!typing) requestAnimationFrame(() => field.current?.focus());
          }}
        >
          {typing || mustType ? "Hide typing" : "Type instead"}
        </button>
        <div className="ring" data-phase={phase} style={{ "--swell": phase === "listening" ? words.length % 5 : 0 } as React.CSSProperties}>
          <button
            ref={button}
            type="button"
            className="mic"
            disabled={!supported}
            aria-label={label}
            aria-pressed={phase !== "idle"}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              press();
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onContextMenu={(e) => e.preventDefault()}
            // Screen readers and switch devices send a click with no pointer.
            onClick={(e) => {
              if (e.detail === 0) {
                press();
                release();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
              if (e.key === "Enter" && !e.repeat) {
                press();
                release();
              }
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" />
            </svg>
          </button>
        </div>
        <button
          type="button"
          className="where"
          onClick={() => {
            stopSpeaking();
            store.dispatch({ type: "resume" });
            onSay();
          }}
        >
          Where were we?
        </button>
        <p className="hint" aria-hidden="true">
          {supported ? label : "Speech is not available here"}
          {supported && phase === "idle" && <span className="hint-key">, or hold Space</span>}
        </p>
      </div>
    </section>
  );
}

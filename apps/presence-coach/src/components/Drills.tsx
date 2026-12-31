import { useCallback, useEffect, useRef, useState } from "react";
import { useCamera } from "../hooks/useCamera";

interface Cue {
  until: number;
  text: string;
}

const EXCITED: Cue[] = [
  { until: 6, text: "Let the nerves stay. Don't tell yourself to calm down." },
  { until: 12, text: "Say it out loud, once: \"I am excited.\"" },
  { until: 20, text: "Pick the one thing you want people to get. You'll say that first." },
];
const SILENT: Cue[] = [
  { until: 5, text: "Look at the camera and start your talk." },
  { until: 30, text: "Keep going. This is only your opening." },
];

function useCountdown(total: number, onDone: () => void) {
  const [left, setLeft] = useState<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const running = left !== null;
  useEffect(() => {
    if (!running) return;
    const endsAt = performance.now() + total * 1000;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, (endsAt - performance.now()) / 1000);
      if (remaining > 0) {
        setLeft(remaining);
        return;
      }
      setLeft(null);
      done.current();
    }, 100);
    return () => window.clearInterval(timer);
  }, [running, total]);

  const start = useCallback(() => setLeft(total), [total]);
  const cancel = useCallback(() => setLeft(null), []);
  return { left, start, cancel };
}

function Countdown({ left, total, cues }: { left: number; total: number; cues: Cue[] }) {
  const gone = total - left;
  const cue = cues.find((c) => gone < c.until) ?? cues[cues.length - 1];
  return (
    <div className="countdown">
      <span className="countdown-time" role="timer">
        {Math.ceil(left)}
      </span>
      <p aria-live="polite">{cue.text}</p>
      <span className="countdown-bar" style={{ transform: `scaleX(${left / total})` }} aria-hidden="true" />
    </div>
  );
}

function ExcitedDrill() {
  const [finished, setFinished] = useState(false);
  const { left, start, cancel } = useCountdown(20, () => setFinished(true));
  return (
    <article className="drill">
      <h3>"I am excited"</h3>
      <p className="muted">20 seconds, somewhere nobody can hear you. Lesson 1.</p>
      {left !== null && <Countdown left={left} total={20} cues={EXCITED} />}
      {finished && left === null && <p className="drill-done">Done. Now go and say your one thing first.</p>}
      <button type="button" className="plain-button" onClick={left === null ? start : cancel}>
        {left !== null ? "Stop" : finished ? "Go again" : "Start 20 seconds"}
      </button>
    </article>
  );
}

function SilentDrill() {
  const camera = useCamera();
  const [finished, setFinished] = useState(false);
  const [clip, setClip] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const canFilm = typeof MediaRecorder !== "undefined";

  const { left, start, cancel } = useCountdown(30, () => {
    setFinished(true);
    recorder.current?.stop();
    recorder.current = null;
  });

  useEffect(() => {
    if (preview.current) preview.current.srcObject = camera.stream;
  }, [camera.stream, left]);

  useEffect(() => () => {
    if (clip) URL.revokeObjectURL(clip);
  }, [clip]);

  useEffect(() => () => {
    if (recorder.current) recorder.current.onstop = null;
  }, []);

  const reset = () => {
    setClip(null);
    setFinished(false);
  };

  const film = async () => {
    reset();
    const stream = await camera.start();
    if (!stream) return;
    const chunks: Blob[] = [];
    const next = new MediaRecorder(stream);
    next.ondataavailable = (e) => chunks.push(e.data);
    next.onstop = () => {
      setClip(URL.createObjectURL(new Blob(chunks, { type: next.mimeType })));
      camera.stop();
    };
    next.start();
    recorder.current = next;
    start();
  };

  const stopEarly = () => {
    if (recorder.current) recorder.current.onstop = null;
    recorder.current = null;
    camera.stop();
    cancel();
  };

  return (
    <article className="drill">
      <h3>The silent half minute</h3>
      <p className="muted">Film your first 30 seconds, then watch with no sound. Lesson 3.</p>
      {left !== null && camera.stream && (
        <video ref={preview} className="drill-video" autoPlay muted playsInline aria-label="Camera preview" />
      )}
      {left !== null && <Countdown left={left} total={30} cues={SILENT} />}
      {clip && left === null && (
        <video className="drill-video" src={clip} controls autoPlay muted playsInline aria-label="Your silent clip" />
      )}
      {finished && left === null && (
        <p className="drill-done">Write down the mood you see. Then start again, the way you'd greet a friend.</p>
      )}
      {camera.error && <p className="drill-error">{camera.error} You can film on your phone and use the timer.</p>}
      <div className="drill-actions">
        {left !== null ? (
          <button type="button" className="plain-button" onClick={stopEarly}>
            Stop
          </button>
        ) : (
          <>
            {canFilm && (
              <button type="button" className="plain-button" onClick={() => void film()}>
                Film 30 seconds
              </button>
            )}
            <button
              type="button"
              className="plain-button"
              onClick={() => {
                reset();
                start();
              }}
            >
              Timer only
            </button>
            {clip && (
              <button type="button" className="plain-button" onClick={reset}>
                Delete clip
              </button>
            )}
          </>
        )}
      </div>
      <p className="muted small">The clip has no sound, stays in this tab and is gone when you close this panel.</p>
    </article>
  );
}

export function Drills() {
  return (
    <div className="drills">
      <ExcitedDrill />
      <SilentDrill />
    </div>
  );
}

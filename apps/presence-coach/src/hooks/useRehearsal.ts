import { useCallback, useEffect, useRef, useState } from "react";
import { countWords } from "../lib/text";
import { joinPhrases, pausesFrom } from "../lib/transcript";

export const TARGET_SEC = 60;
const LIMIT_SEC = 90;
const FINISH_WAIT_MS = 1500;
const RESTART_WAIT_MS = 200;

interface RecognitionAlternative {
  transcript: string;
}
interface RecognitionEvent {
  results: ArrayLike<ArrayLike<RecognitionAlternative> & { isFinal: boolean }>;
}
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
  const w = window as unknown as Record<string, RecognitionConstructor | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface Take {
  /** Empty when only the clock ran or nothing was heard. */
  text: string;
  durationSec: number;
  pauses?: number[];
  arrivals: number[];
}

export type Phase = "idle" | "running" | "finishing";

const ERRORS: Record<string, string> = {
  "not-allowed": "The browser blocked the microphone. Allow it for this page, or type your answer below.",
  "service-not-allowed": "This browser doesn't allow speech recognition here. Type your answer below.",
  "audio-capture": "No microphone was found. Type your answer below.",
  network: "The browser's speech service couldn't be reached. Type your answer below.",
  "language-not-supported": "The browser's speech service doesn't offer English here. Type your answer below.",
};

interface Session {
  startedAt: number;
  recognition: Recognition | null;
  earlier: string[];
  current: string[];
  arrivals: number[];
  wordCount: number;
  stopping: boolean;
  timers: number[];
}

export function useRehearsal(onTake: (take: Take) => void) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [liveText, setLiveText] = useState("");
  const [arrivals, setArrivals] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const supported = recognitionConstructor() !== null;

  const session = useRef<Session | null>(null);
  const onTakeRef = useRef(onTake);
  useEffect(() => {
    onTakeRef.current = onTake;
  }, [onTake]);

  const close = useCallback(() => {
    const s = session.current;
    if (!s) return;
    session.current = null;
    s.timers.forEach((t) => window.clearTimeout(t));
    if (s.recognition) {
      s.recognition.onresult = s.recognition.onerror = s.recognition.onend = null;
      s.recognition.abort();
    }
    setPhase("idle");
  }, []);

  const finish = useCallback(() => {
    const s = session.current;
    if (!s) return;
    const text = joinPhrases([...s.earlier, ...s.current]);
    const clock = (performance.now() - s.startedAt) / 1000;
    const durationSec = text ? (s.arrivals[s.arrivals.length - 1] ?? clock) : clock;
    close();
    setElapsed(durationSec);
    onTakeRef.current({
      text,
      durationSec: Math.max(1, Math.round(durationSec)),
      pauses: text ? pausesFrom(s.arrivals) : undefined,
      arrivals: s.arrivals,
    });
  }, [close]);

  const stop = useCallback(() => {
    const s = session.current;
    if (!s || s.stopping) return;
    s.stopping = true;
    if (!s.recognition) {
      finish();
      return;
    }
    // The last phrase arrives after stop(), just before onend.
    setPhase("finishing");
    s.recognition.stop();
    s.timers.push(window.setTimeout(finish, FINISH_WAIT_MS));
  }, [finish]);

  const start = useCallback(
    (transcribe: boolean) => {
      if (session.current) return;
      const Constructor = transcribe ? recognitionConstructor() : null;
      const s: Session = {
        startedAt: performance.now(),
        recognition: Constructor ? new Constructor() : null,
        earlier: [],
        current: [],
        arrivals: [],
        wordCount: 0,
        stopping: false,
        timers: [],
      };
      session.current = s;
      setError(null);
      setLiveText("");
      setArrivals([]);
      setElapsed(0);
      setPhase("running");

      const recognition = s.recognition;
      if (!recognition) return;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.onresult = (event) => {
        s.current = Array.from(event.results, (r) => r[0]?.transcript ?? "");
        const words = countWords([...s.earlier, ...s.current].join(" "));
        if (words > s.wordCount) {
          s.wordCount = words;
          s.arrivals.push((performance.now() - s.startedAt) / 1000);
          setArrivals([...s.arrivals]);
        }
        setLiveText(joinPhrases([...s.earlier, ...s.current]));
      };
      recognition.onerror = ({ error: code }) => {
        const message = ERRORS[code];
        if (!message) return;
        setError(message);
        if (s.wordCount > 0) finish();
        else close();
      };
      recognition.onend = () => {
        if (s.stopping) {
          finish();
          return;
        }
        // Browsers end a session after a silence. Keep listening until the speaker stops.
        s.earlier.push(...s.current);
        s.current = [];
        s.timers.push(
          window.setTimeout(() => {
            if (session.current !== s || s.stopping) return;
            try {
              recognition.start();
            } catch {
              setError("Speech recognition stopped. You can keep going by typing.");
              finish();
            }
          }, RESTART_WAIT_MS),
        );
      };
      try {
        recognition.start();
      } catch {
        setError("Speech recognition couldn't start. Type your answer below.");
        close();
      }
    },
    [close, finish],
  );

  useEffect(() => {
    if (phase !== "running") return;
    const timer = window.setInterval(() => {
      const s = session.current;
      if (!s) return;
      const seconds = (performance.now() - s.startedAt) / 1000;
      setElapsed(seconds);
      if (seconds >= LIMIT_SEC) stop();
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, stop]);

  useEffect(() => close, [close]);

  return { phase, elapsed, liveText, arrivals, error, supported, start, stop };
}

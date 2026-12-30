import { useCallback, useEffect, useRef, useState } from "react";

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const PROBLEMS: Record<string, string> = {
  "not-allowed": "The microphone is blocked for this page. Allow it in the site settings, or type.",
  "service-not-allowed": "Speech is turned off in this browser. You can type.",
  "audio-capture": "No microphone was found. You can type.",
  network: "The browser's speech service did not answer. You can type.",
  "language-not-supported": "This browser cannot listen in English. You can type.",
  "no-speech": "I didn't hear anything. Try again, a little closer.",
};

export type TalkPhase = "idle" | "starting" | "listening" | "finishing";

const TAP_MS = 350;

export interface Talk {
  supported: boolean;
  phase: TalkPhase;
  /** Listening without a held button, after a quick tap. */
  latched: boolean;
  words: string;
  problem: { code: string; text: string } | null;
  press: () => void;
  release: () => void;
  cancel: () => void;
}

/** Hold to talk. A quick tap also starts, and the next tap stops. */
export function useTalk(onSaid: (text: string) => void): Talk {
  const [phase, setPhase] = useState<TalkPhase>("idle");
  const [latched, setLatched] = useState(false);
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState<Talk["problem"]>(null);
  const said = useRef(onSaid);
  said.current = onSaid;
  const live = useRef<{ rec: Recognition; phase: TalkPhase; text: string; held: boolean; pressedAt: number; dropped: boolean } | null>(null);

  const finish = useCallback(() => {
    const l = live.current;
    if (!l) return;
    l.phase = "finishing";
    setPhase("finishing");
    l.rec.stop();
  }, []);

  const press = useCallback(() => {
    if (live.current) {
      if (!live.current.held) finish();
      return;
    }
    const Class = recognitionClass();
    if (!Class) return;
    stopSpeaking();
    setProblem(null);
    setWords("");
    const rec = new Class();
    // The router reads English, so a non-English browser still listens in English.
    rec.lang = navigator.language.startsWith("en") ? navigator.language : "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    const l = { rec, phase: "starting" as TalkPhase, text: "", held: true, pressedAt: Date.now(), dropped: false };
    live.current = l;
    setPhase("starting");
    rec.onstart = () => {
      if (l.phase !== "starting") return;
      l.phase = "listening";
      setPhase("listening");
    };
    rec.onresult = (e) => {
      l.text = Array.from(e.results, (r) => r[0].transcript.trim()).join(" ").trim();
      setWords(l.text);
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      setProblem({ code: e.error, text: PROBLEMS[e.error] ?? "Listening stopped early. You can type." });
    };
    rec.onend = () => {
      if (live.current !== l) return;
      live.current = null;
      setPhase("idle");
      setLatched(false);
      setWords("");
      if (l.text && !l.dropped) said.current(l.text);
    };
    try {
      rec.start();
    } catch {
      live.current = null;
      setPhase("idle");
      setProblem({ code: "start", text: "Listening could not start. You can type." });
    }
  }, [finish]);

  const release = useCallback(() => {
    const l = live.current;
    if (!l?.held) return;
    l.held = false;
    // Letting go to answer the permission prompt also lands here, before listening has begun.
    if (l.phase === "starting" || Date.now() - l.pressedAt < TAP_MS) setLatched(true);
    else if (l.phase === "listening") finish();
  }, [finish]);

  const cancel = useCallback(() => {
    const l = live.current;
    if (!l) return;
    l.dropped = true;
    l.rec.abort();
  }, []);

  useEffect(() => cancel, [cancel]);

  return { supported: !!recognitionClass(), phase, latched, words, problem, press, release, cancel };
}

export function speakAloud(text: string) {
  if (!text || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.replace(/[“”]/g, ""));
  utterance.lang = "en-US";
  speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

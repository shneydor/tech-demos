/** The parts of the Web Speech API this demo uses. TypeScript does not ship the constructor. */
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  start(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | undefined {
  const scope = globalThis as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export const speechAvailable = (): boolean => recognitionConstructor() !== undefined;

export type VoiceSource = "speech" | "sample";

export const SAMPLE_PROMPTS = [
  "Add a dark mode toggle to the settings page and remember the choice",
  "Wait until I stop typing before the search box sends a request",
  "Write a test for signing in with an empty password",
];

const WORD_MS = 120;
/** Recognizers end on their own after silence. Ending this fast, repeatedly, means it is broken. */
const QUICK_END_MS = 400;
const MAX_QUICK_ENDS = 3;

const ERROR_REASONS: Record<string, string> = {
  "not-allowed": "Microphone access was not allowed",
  "service-not-allowed": "This browser does not allow speech recognition here",
  "audio-capture": "No microphone was found",
  network: "The browser's speech service could not be reached",
};

export interface DictationHandlers {
  onListening(source: VoiceSource): void;
  onInterim(text: string): void;
  onFinal(text: string): void;
  /** Real speech failed and sample text is taking over. */
  onFallback(reason: string): void;
}

export class Dictation {
  private handlers: DictationHandlers;
  private stopCurrent: (() => void) | null = null;
  private sampleIndex = 0;

  constructor(handlers: DictationHandlers) {
    this.handlers = handlers;
  }

  start(source: VoiceSource): void {
    this.stop();
    const Constructor = source === "speech" ? recognitionConstructor() : undefined;
    if (Constructor) this.startSpeech(Constructor);
    else this.startSample();
  }

  stop(): void {
    this.stopCurrent?.();
    this.stopCurrent = null;
  }

  private startSample(): void {
    const words = SAMPLE_PROMPTS[this.sampleIndex % SAMPLE_PROMPTS.length]!.split(" ");
    this.sampleIndex += 1;
    this.handlers.onListening("sample");
    let next = 0;
    const timer = setInterval(() => {
      this.handlers.onFinal(words[next]!);
      next += 1;
      if (next === words.length) clearInterval(timer);
    }, WORD_MS);
    this.stopCurrent = () => clearInterval(timer);
  }

  private startSpeech(Constructor: RecognitionConstructor): void {
    const recognition = new Constructor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";
    let startedAt = 0;
    let quickEnds = 0;

    const detach = () => {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      recognition.abort();
    };
    const fallBack = (reason: string) => {
      detach();
      this.handlers.onFallback(reason);
      this.startSample();
    };
    const listen = () => {
      startedAt = performance.now();
      try {
        recognition.start();
      } catch {
        fallBack("Speech recognition could not start");
      }
    };

    recognition.onstart = () => this.handlers.onListening("speech");
    recognition.onresult = (event) => {
      quickEnds = 0;
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]!;
        if (result.isFinal) this.handlers.onFinal(result[0].transcript);
        else interim += result[0].transcript;
      }
      this.handlers.onInterim(interim);
    };
    recognition.onerror = ({ error }) => {
      if (error === "no-speech" || error === "aborted") return;
      fallBack(ERROR_REASONS[error] ?? `Speech recognition failed (${error})`);
    };
    recognition.onend = () => {
      quickEnds = performance.now() - startedAt < QUICK_END_MS ? quickEnds + 1 : 0;
      if (quickEnds >= MAX_QUICK_ENDS) fallBack("Speech recognition kept stopping");
      else listen();
    };

    this.stopCurrent = detach;
    listen();
  }
}

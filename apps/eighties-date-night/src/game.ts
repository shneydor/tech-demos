import {
  AVATARS,
  CONFESSIONS,
  MISSIONS,
  QUIZ,
  ROUNDS,
  STICKERS,
  TRIVIA,
  WHO,
  type AvatarId,
  type ReactionId,
  type RoundId,
  type StickerId,
} from "./content";

export type Screen = "setup" | "hub" | RoundId | "finale";

export type Player = {
  name: string;
  avatar: AvatarId;
};

export type DoorSticker = {
  uid: string;
  sticker: StickerId;
  x: number;
  y: number;
};

export type GameState = {
  started: boolean;
  screen: Screen;
  lights: boolean;
  players: [Player, Player];
  quiz: {
    index: number;
    step: "cover" | "answer" | "handoff" | "reveal" | "results";
    mode: "pass" | "together";
    picks: [number | null, number | null][];
    scored: boolean[];
  };
  trivia: {
    index: number;
    phase: "ask" | "reveal" | "results";
    picks: (number | null)[];
    scored: boolean[];
    eliminated: number[][];
    fiftyUsed: boolean[];
    phoneUsed: boolean[];
  };
  missions: {
    index: number;
    phase: "intro" | "secret" | "play" | "logged" | "results";
    results: ("success" | "skip" | null)[];
    scored: boolean[];
  };
  who: {
    index: number;
    step: "p0" | "p1" | "countdown" | "reveal" | "results";
    picks: [0 | 1 | null, 0 | 1 | null][];
    scored: boolean[];
  };
  confessions: {
    index: number;
    phase: "cover" | "open" | "results";
    confessed: ("yes" | "skip" | null)[];
    reactions: (ReactionId | null)[];
    scored: boolean[];
  };
  door: DoorSticker[];
};

export type Action =
  | { type: "start"; names: [string, string]; avatars: [AvatarId, AvatarId]; mode: "pass" | "together"; screen: Screen }
  | { type: "go"; screen: Screen }
  | { type: "profile"; index: 0 | 1; name: string; avatar: AvatarId }
  | { type: "toggle-lights" }
  | { type: "reset" }
  | { type: "quiz-mode"; mode: "pass" | "together" }
  | { type: "quiz-begin" }
  | { type: "quiz-pick"; player: 0 | 1; option: number }
  | { type: "quiz-reveal" }
  | { type: "quiz-next" }
  | { type: "trivia-fifty" }
  | { type: "trivia-phone" }
  | { type: "trivia-answer"; option: number }
  | { type: "trivia-next" }
  | { type: "mission-secret" }
  | { type: "mission-play" }
  | { type: "mission-mark"; result: "success" | "skip" }
  | { type: "mission-next" }
  | { type: "who-pick"; player: 0 | 1; choice: 0 | 1 }
  | { type: "who-reveal" }
  | { type: "who-next" }
  | { type: "confess-open" }
  | { type: "confess-mark"; result: "yes" | "skip" }
  | { type: "confess-react"; reaction: ReactionId }
  | { type: "confess-next" }
  | { type: "stick"; uid: string; sticker: StickerId; x: number; y: number }
  | { type: "move-sticker"; uid: string; x: number; y: number }
  | { type: "peel"; uid: string }
  | { type: "peel-all" };

const STORAGE_KEY = "eighties-date-night-v1";

const SCREENS: Screen[] = ["setup", "hub", "quiz", "trivia", "missions", "who", "confessions", "finale"];

export const STARTING_ASIMON = 3;

function pairNulls(n: number): [number | null, number | null][] {
  return Array.from({ length: n }, () => [null, null]);
}

function flags(n: number): boolean[] {
  return Array.from({ length: n }, () => false);
}

export function initialState(): GameState {
  return {
    started: false,
    screen: "setup",
    lights: false,
    players: [
      { name: "כרית", avatar: "pads" },
      { name: "אסימון", avatar: "tape" },
    ],
    quiz: {
      index: 0,
      step: "cover",
      mode: "pass",
      picks: pairNulls(QUIZ.length),
      scored: flags(QUIZ.length),
    },
    trivia: {
      index: 0,
      phase: "ask",
      picks: Array.from({ length: TRIVIA.length }, () => null),
      scored: flags(TRIVIA.length),
      eliminated: Array.from({ length: TRIVIA.length }, () => []),
      fiftyUsed: flags(TRIVIA.length),
      phoneUsed: flags(TRIVIA.length),
    },
    missions: {
      index: 0,
      phase: "intro",
      results: Array.from({ length: MISSIONS.length }, () => null),
      scored: flags(MISSIONS.length),
    },
    who: {
      index: 0,
      step: "p0",
      picks: Array.from({ length: WHO.length }, () => [null, null]),
      scored: flags(WHO.length),
    },
    confessions: {
      index: 0,
      phase: "cover",
      confessed: Array.from({ length: CONFESSIONS.length }, () => null),
      reactions: Array.from({ length: CONFESSIONS.length }, () => null),
      scored: flags(CONFESSIONS.length),
    },
    door: [],
  };
}

function isAvatar(value: unknown): value is AvatarId {
  return AVATARS.some((item) => item.id === value);
}

function isSticker(value: unknown): value is StickerId {
  return STICKERS.some((item) => item.id === value);
}

export function normalize(input: GameState): GameState {
  const fresh = initialState();
  if (!input?.players || input.players.length !== 2) return fresh;
  const players: [Player, Player] = [0, 1].map((index) => {
    const player = input.players[index];
    const fallback = fresh.players[index];
    const name = typeof player?.name === "string" ? player.name.trim().slice(0, 18) : "";
    return {
      name: name || fallback.name,
      avatar: isAvatar(player?.avatar) ? player.avatar : fallback.avatar,
    };
  }) as [Player, Player];

  const screen = SCREENS.includes(input.screen) ? input.screen : "setup";
  let next: GameState = {
    ...fresh,
    ...input,
    players,
    screen,
    started: Boolean(input.started),
    lights: Boolean(input.lights),
    door: [],
  };

  if (input.quiz?.picks?.length !== QUIZ.length || input.quiz.scored?.length !== QUIZ.length) {
    next = { ...next, quiz: fresh.quiz };
  }
  if (input.trivia?.picks?.length !== TRIVIA.length || input.trivia.fiftyUsed?.length !== TRIVIA.length) {
    next = { ...next, trivia: fresh.trivia };
  }
  if (input.missions?.results?.length !== MISSIONS.length) {
    next = { ...next, missions: fresh.missions };
  }
  if (input.who?.picks?.length !== WHO.length) {
    next = { ...next, who: fresh.who };
  }
  if (input.confessions?.confessed?.length !== CONFESSIONS.length) {
    next = { ...next, confessions: fresh.confessions };
  }

  if (Array.isArray(input.door)) {
    next.door = input.door
      .filter((item) => item && isSticker(item.sticker) && typeof item.uid === "string")
      .slice(0, 24)
      .map((item) => ({
        uid: item.uid,
        sticker: item.sticker,
        x: clamp(item.x),
        y: clamp(item.y),
      }));
  }

  return next;
}

function clamp(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(90, Math.max(10, value));
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as { v?: number; state?: GameState };
    if (parsed.v !== 1 || !parsed.state) return initialState();
    return normalize(parsed.state);
  } catch {
    return initialState();
  }
}

export function saveState(state: GameState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, state }));
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY);
}

function cleanName(value: string, fallback: string): string {
  const name = value.trim().slice(0, 18);
  return name || fallback;
}

function openScreen(state: GameState, screen: Screen): GameState {
  if (screen === "quiz") {
    const index = state.quiz.scored.findIndex((done) => !done);
    if (index === -1) return { ...state, screen, quiz: { ...state.quiz, step: "results" } };
    const picks = state.quiz.picks.map((pair, item) => (item === index ? [null, null] : pair)) as GameState["quiz"]["picks"];
    return { ...state, screen, quiz: { ...state.quiz, index, step: "cover", picks } };
  }
  if (screen === "trivia") {
    const index = state.trivia.scored.findIndex((done) => !done);
    if (index === -1) return { ...state, screen, trivia: { ...state.trivia, phase: "results" } };
    return { ...state, screen, trivia: { ...state.trivia, index, phase: "ask" } };
  }
  if (screen === "missions") {
    const index = state.missions.scored.findIndex((done) => !done);
    if (index === -1) return { ...state, screen, missions: { ...state.missions, phase: "results" } };
    return { ...state, screen, missions: { ...state.missions, index, phase: "intro" } };
  }
  if (screen === "who") {
    const index = state.who.scored.findIndex((done) => !done);
    if (index === -1) return { ...state, screen, who: { ...state.who, step: "results" } };
    const picks = state.who.picks.map((pair, item) => (item === index ? [null, null] : pair)) as GameState["who"]["picks"];
    return { ...state, screen, who: { ...state.who, index, step: "p0", picks } };
  }
  if (screen === "confessions") {
    const index = state.confessions.scored.findIndex((done) => !done);
    if (index === -1) return { ...state, screen, confessions: { ...state.confessions, phase: "results" } };
    return { ...state, screen, confessions: { ...state.confessions, index, phase: "cover" } };
  }
  return { ...state, screen };
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "start": {
      const fresh = initialState();
      fresh.started = true;
      fresh.players = [
        { name: cleanName(action.names[0], "כרית"), avatar: action.avatars[0] },
        { name: cleanName(action.names[1], "אסימון"), avatar: action.avatars[1] },
      ];
      fresh.quiz.mode = action.mode;
      return openScreen(fresh, action.screen === "setup" ? "hub" : action.screen);
    }
    case "go":
      return openScreen(state, action.screen);
    case "profile": {
      const players = state.players.map((player, index) =>
        index === action.index
          ? { name: cleanName(action.name, player.name), avatar: action.avatar }
          : player,
      ) as [Player, Player];
      return { ...state, players };
    }
    case "toggle-lights":
      return { ...state, lights: !state.lights };
    case "reset":
      return initialState();
    case "quiz-mode": {
      if (state.quiz.scored.some(Boolean)) return state;
      return { ...state, quiz: { ...state.quiz, mode: action.mode } };
    }
    case "quiz-begin":
      return { ...state, quiz: { ...state.quiz, step: "answer" } };
    case "quiz-pick": {
      const quiz = state.quiz;
      const index = quiz.index;
      if (quiz.scored[index] || quiz.step !== "answer") return state;
      const picks = quiz.picks.map((pair) => [pair[0], pair[1]] as [number | null, number | null]);
      const current = picks[index];
      if (!current) return state;
      if (quiz.mode === "pass") {
        const expected = current[0] == null ? 0 : 1;
        if (action.player !== expected) return state;
        current[action.player] = action.option;
        if (expected === 0) {
          return { ...state, quiz: { ...quiz, picks, step: "handoff" } };
        }
        const scored = quiz.scored.slice();
        scored[index] = true;
        return { ...state, quiz: { ...quiz, picks, scored, step: "reveal" } };
      }
      current[action.player] = action.option;
      return { ...state, quiz: { ...quiz, picks } };
    }
    case "quiz-reveal": {
      const quiz = state.quiz;
      const index = quiz.index;
      const pair = quiz.picks[index];
      if (!pair || pair[0] == null || pair[1] == null) return state;
      const scored = quiz.scored.slice();
      scored[index] = true;
      return { ...state, quiz: { ...quiz, scored, step: "reveal" } };
    }
    case "quiz-next": {
      const index = state.quiz.index + 1;
      if (index >= QUIZ.length) return { ...state, quiz: { ...state.quiz, step: "results" } };
      return { ...state, quiz: { ...state.quiz, index, step: "cover" } };
    }
    case "trivia-fifty":
    case "trivia-phone": {
      const trivia = state.trivia;
      const index = trivia.index;
      const player = (index % 2) as 0 | 1;
      if (trivia.phase !== "ask" || trivia.scored[index]) return state;
      const used = action.type === "trivia-fifty" ? trivia.fiftyUsed : trivia.phoneUsed;
      if (used[index] || asimonLeft(state, player) < 1) return state;
      if (action.type === "trivia-fifty") {
        const keep = new Set<number>(TRIVIA[index]?.fiftyKeep ?? []);
        const eliminated = trivia.eliminated.map((row) => row.slice());
        eliminated[index] = [0, 1, 2, 3].filter((option) => !keep.has(option));
        const fiftyUsed = trivia.fiftyUsed.slice();
        fiftyUsed[index] = true;
        return { ...state, trivia: { ...trivia, eliminated, fiftyUsed } };
      }
      const phoneUsed = trivia.phoneUsed.slice();
      phoneUsed[index] = true;
      return { ...state, trivia: { ...trivia, phoneUsed } };
    }
    case "trivia-answer": {
      const trivia = state.trivia;
      const index = trivia.index;
      if (trivia.phase !== "ask" || trivia.scored[index]) return state;
      if (trivia.eliminated[index]?.includes(action.option)) return state;
      const picks = trivia.picks.slice();
      picks[index] = action.option;
      const scored = trivia.scored.slice();
      scored[index] = true;
      return { ...state, trivia: { ...trivia, picks, scored, phase: "reveal" } };
    }
    case "trivia-next": {
      const index = state.trivia.index + 1;
      if (index >= TRIVIA.length) return { ...state, trivia: { ...state.trivia, phase: "results" } };
      return { ...state, trivia: { ...state.trivia, index, phase: "ask" } };
    }
    case "mission-secret": {
      if (!MISSIONS[state.missions.index]?.secret) return state;
      return { ...state, missions: { ...state.missions, phase: "secret" } };
    }
    case "mission-play":
      return { ...state, missions: { ...state.missions, phase: "play" } };
    case "mission-mark": {
      const missions = state.missions;
      const index = missions.index;
      if (missions.scored[index]) return state;
      const results = missions.results.slice();
      results[index] = action.result;
      const scored = missions.scored.slice();
      scored[index] = true;
      return { ...state, missions: { ...missions, results, scored, phase: "logged" } };
    }
    case "mission-next": {
      const index = state.missions.index + 1;
      if (index >= MISSIONS.length) return { ...state, missions: { ...state.missions, phase: "results" } };
      return { ...state, missions: { ...state.missions, index, phase: "intro" } };
    }
    case "who-pick": {
      const who = state.who;
      const index = who.index;
      if (who.scored[index]) return state;
      const expected = who.step === "p0" ? 0 : who.step === "p1" ? 1 : -1;
      if (expected < 0 || action.player !== expected) return state;
      const picks = who.picks.map((pair) => [pair[0], pair[1]] as [0 | 1 | null, 0 | 1 | null]);
      const current = picks[index];
      if (!current) return state;
      current[action.player] = action.choice;
      if (expected === 0) return { ...state, who: { ...who, picks, step: "p1" } };
      return { ...state, who: { ...who, picks, step: "countdown" } };
    }
    case "who-reveal": {
      if (state.who.step !== "countdown") return state;
      const scored = state.who.scored.slice();
      scored[state.who.index] = true;
      return { ...state, who: { ...state.who, scored, step: "reveal" } };
    }
    case "who-next": {
      const index = state.who.index + 1;
      if (index >= WHO.length) return { ...state, who: { ...state.who, step: "results" } };
      return { ...state, who: { ...state.who, index, step: "p0" } };
    }
    case "confess-open":
      return { ...state, confessions: { ...state.confessions, phase: "open" } };
    case "confess-mark": {
      const confessions = state.confessions;
      const index = confessions.index;
      if (confessions.scored[index]) return state;
      const confessed = confessions.confessed.slice();
      confessed[index] = action.result;
      const scored = confessions.scored.slice();
      scored[index] = true;
      return { ...state, confessions: { ...confessions, confessed, scored } };
    }
    case "confess-react": {
      const reactions = state.confessions.reactions.slice();
      reactions[state.confessions.index] = action.reaction;
      return { ...state, confessions: { ...state.confessions, reactions } };
    }
    case "confess-next": {
      const index = state.confessions.index + 1;
      if (index >= CONFESSIONS.length) {
        return { ...state, confessions: { ...state.confessions, phase: "results" } };
      }
      return { ...state, confessions: { ...state.confessions, index, phase: "cover" } };
    }
    case "stick": {
      if (state.door.some((item) => item.sticker === action.sticker)) return state;
      return {
        ...state,
        door: [...state.door, { uid: action.uid, sticker: action.sticker, x: clamp(action.x), y: clamp(action.y) }],
      };
    }
    case "move-sticker":
      return {
        ...state,
        door: state.door.map((item) =>
          item.uid === action.uid ? { ...item, x: clamp(action.x), y: clamp(action.y) } : item,
        ),
      };
    case "peel":
      return { ...state, door: state.door.filter((item) => item.uid !== action.uid) };
    case "peel-all":
      return { ...state, door: [] };
    default:
      return state;
  }
}

export type ScorePart = [number, number];

export type Breakdown = {
  quiz: ScorePart;
  trivia: ScorePart;
  missions: ScorePart;
  who: ScorePart;
  confessions: ScorePart;
  total: ScorePart;
};

function add(part: ScorePart, player: 0 | 1, points: number): void {
  part[player] += points;
}

export function breakdown(state: GameState): Breakdown {
  const quiz: ScorePart = [0, 0];
  state.quiz.scored.forEach((done, index) => {
    if (!done) return;
    const pair = state.quiz.picks[index];
    const item = QUIZ[index];
    if (!pair || !item || pair[0] == null || pair[1] == null) return;
    quiz[0] += item.options[pair[0]]?.points ?? 0;
    quiz[1] += item.options[pair[1]]?.points ?? 0;
    if (pair[0] === pair[1]) {
      quiz[0] += 10;
      quiz[1] += 10;
    }
  });

  const trivia: ScorePart = [0, 0];
  state.trivia.scored.forEach((done, index) => {
    if (!done) return;
    const item = TRIVIA[index];
    if (!item || state.trivia.picks[index] !== item.answer) return;
    const helps = (state.trivia.fiftyUsed[index] ? 1 : 0) + (state.trivia.phoneUsed[index] ? 1 : 0);
    const points = helps === 0 ? 20 : helps === 1 ? 12 : 8;
    add(trivia, (index % 2) as 0 | 1, points);
  });

  const missions: ScorePart = [0, 0];
  state.missions.scored.forEach((done, index) => {
    if (!done || state.missions.results[index] !== "success") return;
    const lead = (index % 2) as 0 | 1;
    const support = lead === 0 ? 1 : 0;
    add(missions, lead, 24);
    add(missions, support, 12);
  });

  const who: ScorePart = [0, 0];
  state.who.scored.forEach((done, index) => {
    if (!done) return;
    const pair = state.who.picks[index];
    if (!pair || pair[0] == null || pair[1] == null || pair[0] !== pair[1]) return;
    who[0] += 14;
    who[1] += 14;
  });

  const confessions: ScorePart = [0, 0];
  state.confessions.scored.forEach((done, index) => {
    if (!done || state.confessions.confessed[index] !== "yes") return;
    add(confessions, (index % 2) as 0 | 1, 16);
  });

  const total: ScorePart = [
    quiz[0] + trivia[0] + missions[0] + who[0] + confessions[0],
    quiz[1] + trivia[1] + missions[1] + who[1] + confessions[1],
  ];
  return { quiz, trivia, missions, who, confessions, total };
}

export function asimonLeft(state: GameState, player: 0 | 1): number {
  let used = 0;
  state.trivia.fiftyUsed.forEach((spent, index) => {
    if (spent && index % 2 === player) used += 1;
  });
  state.trivia.phoneUsed.forEach((spent, index) => {
    if (spent && index % 2 === player) used += 1;
  });
  return Math.max(0, STARTING_ASIMON - used);
}

export function matchCount(state: GameState): number {
  return state.quiz.scored.reduce((count, done, index) => {
    const pair = state.quiz.picks[index];
    if (!done || !pair || pair[0] == null || pair[0] !== pair[1]) return count;
    return count + 1;
  }, 0);
}

export function verdict(matches: number): { title: string; body: string } {
  if (matches >= 7) {
    return {
      title: "מאץ׳ של שער מעריב לנוער",
      body: "אם הייתם באותה כיתה ב-1986, מישהו כבר היה כותב את השמות שלכם ביחד על הקיר בטיול. לא בטוח שהייתם מודים בזה בהפסקה, אבל הקסטה הייתה עוברת מתחת לשולחן.",
    };
  }
  if (matches >= 5) {
    return {
      title: "הייתם מחליפים קסטות בהפסקה",
      body: "לא חתונה ישר אחרי הבגרות, אבל דייט אמיתי כן. אחד מקליט, השני שומר, ושניכם מעמידים פנים שזה רק מוזיקה.",
    };
  }
  if (matches >= 3) {
    return {
      title: "דייט אחד אחרי מסיבת סוף שנה",
      body: "באייטיז הייתם מסתדרים לערב טוב: קולנוע, פלאפל, ושיחה על הפוסטר. אחר כך כל אחד חוזר לכיתה שלו. הערב, על הספה, זה כבר סיפור אחר.",
    };
  }
  return {
    title: "שכבות מקבילות, אותו בית ספר",
    body: "אחד במקלט ואחד מול המבחן באזרחות. ב-1986 אולי לא הייתם נפגשים בהפסקה. עכשיו אתם על אותה ספה, וזה מאץ׳ שהשאלון לא ידע לחזות.",
  };
}

export function crown(state: GameState, scores: Breakdown): { title: string; body: string; winner: 0 | 1 | null } {
  const [left, right] = scores.total;
  const winner = left === right ? null : left > right ? 0 : 1;
  const name = winner == null ? "" : state.players[winner].name;
  const quizDone = state.quiz.scored.every(Boolean);
  const matched = quizDone && matchCount(state) >= 6;
  if (winner == null) {
    return {
      title: "תיקו של קסטה כפולה",
      body: `אותו ניקוד, אותה ספה, אותו ערב. שניכם לוקחים את גיליון המדבקות.${matched ? " והשאלון אומר: היה לכם מאץ׳ גם באייטיז." : ""}`,
      winner,
    };
  }
  const close = Math.abs(left - right) < 30;
  return {
    title: close ? `${name} על הכתר, בהפרש של הפסקה` : `${name} מקבל את דלת הארון`,
    body: close
      ? `קרוב כמו שיר שהקריין נכנס בו באמצע. הגיליון של ${name}, והדלת גדולה מספיק לשניכם.${matched ? " והשאלון אומר: היה לכם מאץ׳ גם באייטיז." : ""}`
      : `ניצחון נקי. המדבקות מחכות ל${name}, ומי שיושב ליד בוחר איפה שמים את הלב.${matched ? " והשאלון אומר: היה לכם מאץ׳ גם באייטיז." : ""}`,
    winner,
  };
}

export function roundDone(state: GameState, round: RoundId): boolean {
  if (round === "quiz") return state.quiz.scored.every(Boolean);
  if (round === "trivia") return state.trivia.scored.every(Boolean);
  if (round === "missions") return state.missions.scored.every(Boolean);
  if (round === "who") return state.who.scored.every(Boolean);
  return state.confessions.scored.every(Boolean);
}

export function nextRound(screen: Screen): Screen {
  const order: Screen[] = ["quiz", "trivia", "missions", "who", "confessions", "finale"];
  const index = order.indexOf(screen);
  if (index < 0 || index === order.length - 1) return "finale";
  return order[index + 1] ?? "finale";
}

export function firstOpenRound(state: GameState): Screen {
  const found = ROUNDS.find((round) => !roundDone(state, round.id));
  return found ? found.id : "finale";
}

export type Exercise = "press" | "squat";
export type PressDepth = "shoulders" | "full";
export type Phase = "searching" | "bottom" | "driving" | "lockout" | "lowering";

export type RepState = {
  phase: Phase;
  reps: number;
  armed: boolean;
  pendingTop: number;
  lastRepSec: number | null;
  sinceRep: number;
  prevSignal: number | null;
};

export type RepInput = {
  exercise: Exercise;
  depth: PressDepth;
  elbow: number | null;
  /** More bent and straighter elbow. When omitted, both match `elbow`. */
  elbowMin?: number | null;
  elbowMax?: number | null;
  knee: number | null;
  wristsAbove: boolean;
  dt: number;
  discontinuity: boolean;
};

const MIN_REP_GAP = 0.35;

export function createRepState(): RepState {
  return {
    phase: "searching",
    reps: 0,
    armed: false,
    pendingTop: 0,
    lastRepSec: null,
    sinceRep: 0,
    prevSignal: null,
  };
}

export function phaseLabel(phase: Phase, exercise: Exercise): string {
  if (phase === "searching") return "Finding the pose";
  if (phase === "bottom") return exercise === "squat" ? "In the hole" : "At the bottom";
  if (phase === "driving") return exercise === "squat" ? "Standing up" : "Driving up";
  if (phase === "lockout") return exercise === "squat" ? "Standing" : "Lockout";
  return "Lowering";
}

export function stepRep(state: RepState, input: RepInput): { state: RepState; counted: boolean } {
  if (input.discontinuity) {
    return {
      state: {
        ...createRepState(),
        reps: state.reps,
        lastRepSec: state.lastRepSec,
      },
      counted: false,
    };
  }

  const signal = input.exercise === "squat" ? input.knee : input.elbow;
  const previous = state.prevSignal;
  const base: RepState = {
    ...state,
    sinceRep: state.sinceRep + Math.max(0, input.dt),
    prevSignal: signal,
  };
  if (signal == null) {
    return { state: { ...base, phase: state.phase }, counted: false };
  }

  return input.exercise === "squat"
    ? stepSquat(base, signal, previous, input.dt)
    : stepPress(base, input, signal, previous);
}

function finish(
  state: RepState,
  phase: Phase,
  armed: boolean,
  pendingTop: number,
  count: boolean,
): { state: RepState; counted: boolean } {
  if (!count) return { state: { ...state, phase, armed, pendingTop }, counted: false };
  return {
    state: {
      ...state,
      phase,
      armed: false,
      pendingTop: 0,
      reps: state.reps + 1,
      lastRepSec: state.sinceRep,
      sinceRep: 0,
    },
    counted: true,
  };
}

function stepPress(
  state: RepState,
  input: RepInput,
  elbow: number,
  previous: number | null,
): { state: RepState; counted: boolean } {
  const low = input.elbowMin ?? elbow;
  const high = input.elbowMax ?? elbow;
  const depthCut = input.depth === "full" ? 80 : 118;
  // Bottom follows the more bent arm. Lockout asks both arms to be open,
  // so one stuck-straight landmark cannot hide the descent or fake the top.
  const atBottom = low <= depthCut;
  const atLockout = high >= 152 && low >= 142 && input.wristsAbove;
  const armed = state.armed || atBottom;
  const pendingTop = atLockout ? state.pendingTop + 1 : 0;
  const rising = previous != null && elbow > previous + 0.4;

  let phase: Phase;
  if (atBottom) phase = "bottom";
  else if (atLockout) phase = "lockout";
  else if (!rising && (state.phase === "lockout" || state.phase === "lowering")) phase = "lowering";
  else phase = "driving";

  // Two quick frames confirm a lockout at video rate. One slow frame is enough
  // when inference itself already spanned a third of a second.
  const confirmedTop = pendingTop >= 2 || (atLockout && input.dt >= 0.3);
  const count = confirmedTop && armed && state.sinceRep >= MIN_REP_GAP;
  return finish(state, phase, armed, pendingTop, count);
}

function stepSquat(
  state: RepState,
  knee: number,
  previous: number | null,
  dt: number,
): { state: RepState; counted: boolean } {
  const atBottom = knee <= 115;
  const atStand = knee >= 158;
  const armed = state.armed || atBottom;
  const pendingTop = atStand ? state.pendingTop + 1 : 0;
  const rising = previous != null && knee > previous + 0.4;

  let phase: Phase;
  if (atBottom) phase = "bottom";
  else if (atStand) phase = "lockout";
  else if (!rising && (state.phase === "lockout" || state.phase === "lowering")) phase = "lowering";
  else phase = "driving";

  const confirmedTop = pendingTop >= 2 || (atStand && dt >= 0.3);
  const count = confirmedTop && armed && state.sinceRep >= MIN_REP_GAP;
  return finish(state, phase, armed, pendingTop, count);
}

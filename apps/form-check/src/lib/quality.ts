import type { Measured } from "./measure";
import type { Exercise, Phase, PressDepth } from "./reps";

export type Grade = "good" | "fair" | "off" | "dim";

export type Grades = {
  elbowL: Grade;
  elbowR: Grade;
  shoulderL: Grade;
  shoulderR: Grade;
  hip: Grade;
  kneeL: Grade;
  kneeR: Grade;
  flareL: Grade;
  flareR: Grade;
};

const RANK: Record<Grade, number> = { good: 0, dim: 1, fair: 2, off: 3 };

export function worse(a: Grade, b: Grade): Grade {
  if (a === "dim") return b;
  if (b === "dim") return a;
  return RANK[a] >= RANK[b] ? a : b;
}

export function gradeAngle(value: number | null, min: number, max: number, slack: number): Grade {
  if (value == null || Number.isNaN(value)) return "dim";
  if (value >= min && value <= max) return "good";
  if (value >= min - slack && value <= max + slack) return "fair";
  return "off";
}

export function gradeLabel(grade: Grade): string {
  if (grade === "good") return "In range";
  if (grade === "fair") return "Close";
  if (grade === "off") return "Outside";
  return "—";
}

function gradeElbow(angle: number | null, phase: Phase, depth: PressDepth): Grade {
  if (angle == null) return "dim";
  if (phase === "lockout" || (phase === "driving" && angle > 145)) {
    return gradeAngle(angle, 160, 180, 14);
  }
  if (phase === "bottom") {
    return depth === "full" ? gradeAngle(angle, 40, 90, 15) : gradeAngle(angle, 70, 115, 16);
  }
  if (angle < 30) return "off";
  return "fair";
}

function gradeShoulder(angle: number | null, phase: Phase): Grade {
  if (angle == null) return "dim";
  if (phase === "lockout" || (phase === "driving" && angle > 140)) return gradeAngle(angle, 150, 180, 16);
  if (phase === "bottom") return gradeAngle(angle, 50, 125, 20);
  if (angle < 25) return "off";
  return "fair";
}

/** A deeply flexed hip on a press is treated as seated, not as a standing fault. */
function gradeHip(angle: number | null, exercise: Exercise): Grade {
  if (angle == null) return "dim";
  if (exercise === "press" && angle < 125) return "dim";
  return gradeAngle(angle, 158, 185, 14);
}

function gradeKnee(angle: number | null, phase: Phase, exercise: Exercise): Grade {
  if (exercise !== "squat" || angle == null) return "dim";
  if (phase === "lockout") return gradeAngle(angle, 165, 180, 12);
  if (phase === "bottom") return gradeAngle(angle, 70, 120, 15);
  if (angle < 40) return "off";
  return "fair";
}

function gradeFlare(flare: number | null, phase: Phase, exercise: Exercise): Grade {
  if (exercise !== "press" || phase !== "bottom" || flare == null) return "dim";
  if (flare > 0.28) return "off";
  if (flare > 0.14) return "fair";
  return "good";
}

export function gradePose(measured: Measured, phase: Phase, exercise: Exercise, depth: PressDepth): Grades {
  let elbowL = exercise === "press" ? gradeElbow(measured.elbowL, phase, depth) : "dim";
  let elbowR = exercise === "press" ? gradeElbow(measured.elbowR, phase, depth) : "dim";
  if (exercise === "press" && phase === "lockout" && measured.elbowL != null && measured.elbowR != null) {
    if (Math.abs(measured.elbowL - measured.elbowR) > 18) {
      if (measured.elbowL < measured.elbowR) elbowL = worse(elbowL, "fair");
      else elbowR = worse(elbowR, "fair");
    }
  }
  return {
    elbowL,
    elbowR,
    shoulderL: exercise === "press" ? gradeShoulder(measured.shoulderL, phase) : "dim",
    shoulderR: exercise === "press" ? gradeShoulder(measured.shoulderR, phase) : "dim",
    hip: gradeHip(measured.hip, exercise),
    kneeL: gradeKnee(measured.kneeL, phase, exercise),
    kneeR: gradeKnee(measured.kneeR, phase, exercise),
    flareL: gradeFlare(measured.flareL, phase, exercise),
    flareR: gradeFlare(measured.flareR, phase, exercise),
  };
}

export type BoneId =
  | "face"
  | "upperArmL"
  | "upperArmR"
  | "forearmL"
  | "forearmR"
  | "torso"
  | "hip"
  | "thighL"
  | "thighR"
  | "shankL"
  | "shankR"
  | "hand";

export function boneGrade(id: BoneId, grades: Grades, exercise: Exercise): Grade {
  switch (id) {
    case "upperArmL":
      return worse(grades.elbowL, grades.shoulderL);
    case "upperArmR":
      return worse(grades.elbowR, grades.shoulderR);
    case "forearmL":
      return worse(grades.elbowL, grades.flareL);
    case "forearmR":
      return worse(grades.elbowR, grades.flareR);
    case "torso":
    case "hip":
      return grades.hip;
    case "thighL":
    case "shankL":
      return exercise === "squat" ? grades.kneeL : grades.hip;
    case "thighR":
    case "shankR":
      return exercise === "squat" ? grades.kneeR : grades.hip;
    default:
      return "dim";
  }
}

export const GRADE_COLOR: Record<Grade, string> = {
  good: "#3DDC97",
  fair: "#FFC857",
  off: "#FF5C7A",
  dim: "#D5DDD4",
};

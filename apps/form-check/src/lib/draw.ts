import { ghostUnit } from "./ghost";
import { IDX, landmarkToCanvas, seen, type FrameRect, type Point } from "./geometry";
import type { View } from "./measure";
import { GRADE_COLOR, boneGrade, type BoneId, type Grades } from "./quality";
import type { Exercise } from "./reps";

const BONES: Array<[number, number, BoneId]> = [
  [IDX.leftEar, IDX.nose, "face"],
  [IDX.rightEar, IDX.nose, "face"],
  [IDX.leftEar, IDX.leftShoulder, "face"],
  [IDX.rightEar, IDX.rightShoulder, "face"],
  [IDX.leftShoulder, IDX.rightShoulder, "torso"],
  [IDX.leftShoulder, IDX.leftElbow, "upperArmL"],
  [IDX.leftElbow, IDX.leftWrist, "forearmL"],
  [IDX.leftWrist, IDX.leftIndex, "hand"],
  [IDX.rightShoulder, IDX.rightElbow, "upperArmR"],
  [IDX.rightElbow, IDX.rightWrist, "forearmR"],
  [IDX.rightWrist, IDX.rightIndex, "hand"],
  [IDX.leftShoulder, IDX.leftHip, "torso"],
  [IDX.rightShoulder, IDX.rightHip, "torso"],
  [IDX.leftHip, IDX.rightHip, "hip"],
  [IDX.leftHip, IDX.leftKnee, "thighL"],
  [IDX.leftKnee, IDX.leftAnkle, "shankL"],
  [IDX.rightHip, IDX.rightKnee, "thighR"],
  [IDX.rightKnee, IDX.rightAnkle, "shankR"],
];

const JOINTS: Array<[number, BoneId]> = [
  [IDX.leftElbow, "upperArmL"],
  [IDX.rightElbow, "upperArmR"],
  [IDX.leftShoulder, "upperArmL"],
  [IDX.rightShoulder, "upperArmR"],
  [IDX.leftWrist, "forearmL"],
  [IDX.rightWrist, "forearmR"],
  [IDX.leftHip, "hip"],
  [IDX.rightHip, "hip"],
  [IDX.leftKnee, "thighL"],
  [IDX.rightKnee, "thighR"],
  [IDX.nose, "face"],
];

function strokeBone(
  ctx: CanvasRenderingContext2D,
  a: { x: number; y: number },
  b: { x: number; y: number },
  color: string,
  width: number,
) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = width + 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  args: {
    landmarks: Point[];
    boxW: number;
    boxH: number;
    rect: FrameRect;
    mirror: boolean;
    grades: Grades;
    exercise: Exercise;
    view: View;
    faceSign: number;
  },
) {
  const { landmarks, boxW, boxH, rect, mirror, grades, exercise, view, faceSign } = args;
  ctx.clearRect(0, 0, boxW, boxH);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const at = (index: number) => {
    const point = landmarks[index];
    if (!seen(point, 0.35)) return null;
    return landmarkToCanvas(point, rect, mirror);
  };

  const leftHip = at(IDX.leftHip);
  const rightHip = at(IDX.rightHip);
  const hip =
    leftHip && rightHip
      ? { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 }
      : leftHip ?? rightHip;

  const leftShoulder = at(IDX.leftShoulder);
  const rightShoulder = at(IDX.rightShoulder);
  const shoulderPx =
    leftShoulder && rightShoulder ? Math.hypot(leftShoulder.x - rightShoulder.x, leftShoulder.y - rightShoulder.y) : 0;
  const shoulderMid =
    leftShoulder && rightShoulder
      ? { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 }
      : leftShoulder ?? rightShoulder;
  const torsoPx = hip && shoulderMid ? Math.hypot(hip.x - shoulderMid.x, hip.y - shoulderMid.y) : 0;
  const unit = ghostUnit(view, shoulderPx, torsoPx);

  // Lockout target grows out of the detected shoulders, so it stays a faint
  // overhead shape even when the hip estimate sits high in a rear view.
  if (unit > 4 && shoulderMid) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = Math.max(4, unit * 0.07);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#9fd4ff";
    const reach = exercise === "press" ? Math.max(unit * 1.45, torsoPx * 0.85) : unit * 0.55;
    const shoulders = view === "side" || !leftShoulder || !rightShoulder
      ? [shoulderMid]
      : [leftShoulder, rightShoulder];
    if (exercise === "press") {
      for (const shoulder of shoulders) {
        const wrist = {
          x: shoulder.x + (view === "side" ? faceSign * unit * 0.08 : 0),
          y: shoulder.y - reach,
        };
        ctx.beginPath();
        ctx.moveTo(shoulder.x, shoulder.y);
        ctx.lineTo(wrist.x, wrist.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(wrist.x, wrist.y, Math.max(4, unit * 0.06), 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      for (const shoulder of shoulders) {
        ctx.beginPath();
        ctx.moveTo(shoulder.x, shoulder.y);
        ctx.lineTo(shoulder.x, shoulder.y + reach);
        ctx.stroke();
      }
    }
    if (hip) {
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(shoulderMid.x, shoulderMid.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const [start, end, id] of BONES) {
    const a = at(start);
    const b = at(end);
    if (!a || !b) continue;
    const grade = boneGrade(id, grades, exercise);
    strokeBone(ctx, a, b, GRADE_COLOR[grade], id === "face" || id === "hand" ? 2.5 : 4.5);
  }

  for (const [index, id] of JOINTS) {
    const point = at(index);
    if (!point) continue;
    const grade = boneGrade(id, grades, exercise);
    ctx.beginPath();
    ctx.arc(point.x, point.y, id === "face" ? 3.5 : 5, 0, Math.PI * 2);
    ctx.fillStyle = GRADE_COLOR[grade];
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(8, 10, 8, 0.7)";
    ctx.stroke();
  }
}

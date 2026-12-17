import { IDX, angleAt, average, distPx, seen, type Point } from "./geometry";

export type View = "front" | "side";

export type Measured = {
  elbow: number | null;
  elbowL: number | null;
  elbowR: number | null;
  shoulder: number | null;
  shoulderL: number | null;
  shoulderR: number | null;
  hip: number | null;
  knee: number | null;
  kneeL: number | null;
  kneeR: number | null;
  wristsAbove: boolean;
  flareL: number | null;
  flareR: number | null;
  view: View;
  handYPx: number | null;
  hipYPx: number | null;
  shoulderPx: number;
  torsoPx: number;
  faceSign: number;
};

function joint(image: Point[], world: Point[] | undefined, a: number, b: number, c: number): number | null {
  // Image-plane angles match the skeleton on screen. World angles are the fallback
  // when a joint is out of frame.
  if (seen(image[a]) && seen(image[b]) && seen(image[c])) {
    const flat = (point: Point): Point => ({ x: point.x, y: point.y, z: 0, visibility: point.visibility });
    return angleAt(flat(image[a]!), flat(image[b]!), flat(image[c]!));
  }
  const fromWorld = world?.[a] && world[b] && world[c] ? world : undefined;
  if (fromWorld && seen(fromWorld[a]) && seen(fromWorld[b]) && seen(fromWorld[c])) {
    return angleAt(fromWorld[a]!, fromWorld[b]!, fromWorld[c]!);
  }
  return null;
}

function mid(a: Point | undefined, b: Point | undefined): Point | null {
  if (seen(a) && seen(b)) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: ((a.z ?? 0) + (b.z ?? 0)) / 2 };
  if (seen(a)) return a;
  if (seen(b)) return b;
  return null;
}

export function measurePose(
  image: Point[],
  world: Point[] | undefined,
  videoWidth: number,
  videoHeight: number,
): Measured {
  const elbowL = joint(image, world, IDX.leftShoulder, IDX.leftElbow, IDX.leftWrist);
  const elbowR = joint(image, world, IDX.rightShoulder, IDX.rightElbow, IDX.rightWrist);
  const shoulderL = joint(image, world, IDX.leftHip, IDX.leftShoulder, IDX.leftElbow);
  const shoulderR = joint(image, world, IDX.rightHip, IDX.rightShoulder, IDX.rightElbow);
  const hipL = joint(image, world, IDX.leftShoulder, IDX.leftHip, IDX.leftKnee);
  const hipR = joint(image, world, IDX.rightShoulder, IDX.rightHip, IDX.rightKnee);
  const kneeL = joint(image, world, IDX.leftHip, IDX.leftKnee, IDX.leftAnkle);
  const kneeR = joint(image, world, IDX.rightHip, IDX.rightKnee, IDX.rightAnkle);

  const leftShoulder = image[IDX.leftShoulder];
  const rightShoulder = image[IDX.rightShoulder];
  const leftHip = image[IDX.leftHip];
  const rightHip = image[IDX.rightHip];
  const shoulderMid = mid(leftShoulder, rightShoulder);
  const hipMid = mid(leftHip, rightHip);

  let shoulderPx = 0;
  if (seen(leftShoulder) && seen(rightShoulder)) {
    shoulderPx = distPx(leftShoulder, rightShoulder, videoWidth, videoHeight);
  }
  let torsoPx = 0;
  if (shoulderMid && hipMid) {
    torsoPx = distPx(shoulderMid, hipMid, videoWidth, videoHeight);
  }

  const torsoNorm = videoHeight > 0 ? torsoPx / videoHeight : 0;
  const margin = Math.max(0.012, torsoNorm * 0.1);
  const sides: boolean[] = [];
  const consider = (wristIndex: number, shoulderIndex: number) => {
    const wrist = image[wristIndex];
    const shoulder = image[shoulderIndex];
    if (!seen(wrist) || !seen(shoulder)) return;
    sides.push(wrist.y < shoulder.y - margin);
  };
  consider(IDX.leftWrist, IDX.leftShoulder);
  consider(IDX.rightWrist, IDX.rightShoulder);

  // A true side view stacks the shoulders. A rear or front view keeps them wide
  // even when the torso looks long in the frame.
  const view: View = torsoPx > 8 && shoulderPx < torsoPx * 0.34 ? "side" : "front";

  const flareOf = (wristIndex: number, elbowIndex: number, shoulderIndex: number): number | null => {
    if (view !== "front") return null;
    const wrist = image[wristIndex];
    const elbow = image[elbowIndex];
    const shoulder = image[shoulderIndex];
    if (!seen(wrist) || !seen(elbow) || !seen(shoulder) || !shoulderMid) return null;
    if (!seen(leftShoulder) || !seen(rightShoulder)) return null;
    const width = Math.abs(leftShoulder.x - rightShoulder.x);
    if (width < 0.02) return null;
    const wristOut = Math.abs(wrist.x - shoulderMid.x);
    const elbowOut = Math.abs(elbow.x - shoulder.x);
    return (wristOut - elbowOut) / width;
  };

  const wristYs: number[] = [];
  for (const index of [IDX.leftWrist, IDX.rightWrist]) {
    const wrist = image[index];
    if (seen(wrist)) wristYs.push(wrist.y * videoHeight);
  }

  const nose = image[IDX.nose];
  const faceSign = seen(nose) && hipMid ? (nose.x >= hipMid.x ? 1 : -1) : 1;

  return {
    elbow: average([elbowL, elbowR]),
    elbowL,
    elbowR,
    shoulder: average([shoulderL, shoulderR]),
    shoulderL,
    shoulderR,
    hip: average([hipL, hipR]),
    knee: average([kneeL, kneeR]),
    kneeL,
    kneeR,
    wristsAbove: sides.length > 0 && sides.every(Boolean),
    flareL: flareOf(IDX.leftWrist, IDX.leftElbow, IDX.leftShoulder),
    flareR: flareOf(IDX.rightWrist, IDX.rightElbow, IDX.rightShoulder),
    view,
    handYPx: wristYs.length ? wristYs.reduce((sum, value) => sum + value, 0) / wristYs.length : null,
    hipYPx: hipMid ? hipMid.y * videoHeight : null,
    shoulderPx,
    torsoPx,
    faceSign,
  };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { containRect } from "./lib/geometry";
import { drawOverlay } from "./lib/draw";
import { createPoseLandmarker, fetchHeavyModel, type Delegate } from "./lib/landmarker";
import { measurePose, type Measured, type View } from "./lib/measure";
import { gradePose, worse, type Grade, type Grades } from "./lib/quality";
import {
  createRepState,
  phaseLabel,
  stepRep,
  type Exercise,
  type Phase,
  type PressDepth,
  type RepState,
} from "./lib/reps";
import { createSpeed, powerWatts, pxPerMeter, stepSpeed, type SpeedState } from "./lib/speed";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";

const SAMPLE_URL = `${import.meta.env.BASE_URL}samples/overhead-press.mp4`;

export type Source =
  | { id: "sample" }
  | { id: "camera"; stream: MediaStream }
  | { id: "upload"; url: string; name: string };

export type Boot = {
  status: "loading" | "ready" | "error";
  ratio: number;
  label: string;
  error: string | null;
  delegate: Delegate | null;
};

export type Readout = {
  reps: number;
  phase: Phase;
  phaseText: string;
  elbow: number | null;
  elbowL: number | null;
  elbowR: number | null;
  shoulder: number | null;
  hip: number | null;
  knee: number | null;
  elbowGrade: Grade;
  shoulderGrade: Grade;
  hipGrade: Grade;
  kneeGrade: Grade;
  hipNote: string | null;
  upMps: number;
  peakMps: number;
  watts: number;
  tempo: number | null;
  pose: boolean;
  spark: number[];
  view: View;
};

const EMPTY: Readout = {
  reps: 0,
  phase: "searching",
  phaseText: "Finding the pose",
  elbow: null,
  elbowL: null,
  elbowR: null,
  shoulder: null,
  hip: null,
  knee: null,
  elbowGrade: "dim",
  shoulderGrade: "dim",
  hipGrade: "dim",
  kneeGrade: "dim",
  hipNote: null,
  upMps: 0,
  peakMps: 0,
  watts: 0,
  tempo: null,
  pose: false,
  spark: [],
  view: "front",
};

type DrawArgs = {
  landmarks: Parameters<typeof drawOverlay>[1]["landmarks"];
  grades: Grades;
  exercise: Exercise;
  view: View;
  faceSign: number;
  mirror: boolean;
};

type Motion = {
  reps: RepState;
  speed: SpeedState;
  spark: number[];
  lastVideoTime: number;
  lastNow: number;
  lastTs: number;
  lastElbow: number | null;
  misses: number;
};

function elbowPair(left: number | null, right: number | null): { min: number | null; max: number | null } {
  if (left == null && right == null) return { min: null, max: null };
  if (left == null) return { min: right, max: right };
  if (right == null) return { min: left, max: left };
  return { min: Math.min(left, right), max: Math.max(left, right) };
}

/** Straighter elbow. An occluded arm often reads as bent and would hide a lockout. */
function widerElbow(left: number | null, right: number | null): number | null {
  return elbowPair(left, right).max;
}

function freshMotion(): Motion {
  return {
    reps: createRepState(),
    speed: createSpeed(),
    spark: [],
    lastVideoTime: -1,
    lastNow: 0,
    lastTs: -1,
    lastElbow: null,
    misses: 0,
  };
}

function release(source: Source) {
  if (source.id === "camera") {
    for (const track of source.stream.getTracks()) track.stop();
  }
  if (source.id === "upload") URL.revokeObjectURL(source.url);
}

function fitCanvas(canvas: HTMLCanvasElement, stage: HTMLElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (width < 2 || height < 2) return null;
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

export function useFormCheck() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const modelRef = useRef<Uint8Array | null>(null);
  const motionRef = useRef<Motion>(freshMotion());
  const lastDraw = useRef<DrawArgs | null>(null);
  const sourceRef = useRef<Source>({ id: "sample" });
  const settingsRef = useRef({
    exercise: "press" as Exercise,
    depth: "shoulders" as PressDepth,
    heightCm: 170,
    loadKg: 10,
  });
  const fallbackTried = useRef(false);
  const fatalRef = useRef(false);
  const outgoing = useRef<Source | null>(null);

  const [bootAttempt, setBootAttempt] = useState(0);
  const [boot, setBoot] = useState<Boot>({
    status: "loading",
    ratio: 0,
    label: "Starting",
    error: null,
    delegate: null,
  });
  const [source, setSource] = useState<Source>({ id: "sample" });
  const [exercise, setExerciseState] = useState<Exercise>("press");
  const [depth, setDepthState] = useState<PressDepth>("shoulders");
  const [heightCm, setHeightCm] = useState(170);
  const [loadKg, setLoadKg] = useState(10);
  const [readout, setReadout] = useState<Readout>(EMPTY);
  const [paused, setPaused] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [uploadName, setUploadName] = useState<string | null>(null);

  settingsRef.current = { exercise, depth, heightCm, loadKg };
  sourceRef.current = source;

  const resetMotion = useCallback((keepClock: boolean) => {
    const clock = motionRef.current.lastTs;
    motionRef.current = freshMotion();
    if (keepClock) motionRef.current.lastTs = clock;
    lastDraw.current = null;
    setReadout(EMPTY);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fallbackTried.current = false;
    fatalRef.current = false;
    const run = async () => {
      setBoot({ status: "loading", ratio: 0.02, label: "Starting", error: null, delegate: null });
      try {
        const model = await fetchHeavyModel((ratio, label) => {
          if (!cancelled) {
            setBoot((current) => ({ ...current, status: "loading", ratio, label }));
          }
        });
        if (cancelled) return;
        modelRef.current = model;
        let delegate: Delegate = "GPU";
        let landmarker: PoseLandmarker;
        try {
          landmarker = await createPoseLandmarker(model.slice(), "GPU");
        } catch {
          delegate = "CPU";
          landmarker = await createPoseLandmarker(model.slice(), "CPU");
        }
        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        motionRef.current.lastTs = -1;
        setBoot({ status: "ready", ratio: 1, label: "Ready", error: null, delegate });
      } catch (error) {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "The landmarker did not start.";
        setBoot({ status: "error", ratio: 0, label: "", error: message, delegate: null });
      }
    };
    void run();
    return () => {
      cancelled = true;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, [bootAttempt]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (outgoing.current && outgoing.current !== source) release(outgoing.current);
    outgoing.current = source;

    if (source.id === "camera") {
      video.srcObject = source.stream;
      video.removeAttribute("src");
    } else {
      video.srcObject = null;
      video.src = source.id === "upload" ? source.url : SAMPLE_URL;
      video.load();
    }
    video.loop = true;
    resetMotion(true);
    const play = video.play();
    void play?.then(() => setNeedsGesture(false)).catch(() => setNeedsGesture(true));

    const onPlay = () => setPaused(false);
    const onPause = () => setPaused(true);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
    };
  }, [source, resetMotion]);

  useEffect(() => {
    return () => {
      if (outgoing.current) release(outgoing.current);
    };
  }, []);

  useEffect(() => {
    if (boot.status !== "ready") return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const landmarker = landmarkerRef.current;
      if (!video || !canvas || !stage || !landmarker) return;
      const fitted = fitCanvas(canvas, stage);
      if (!fitted) return;
      const { ctx, width, height } = fitted;
      const mirror = sourceRef.current.id === "camera";

      const paint = () => {
        const last = lastDraw.current;
        if (!last || video.videoWidth === 0) {
          ctx.clearRect(0, 0, width, height);
          return;
        }
        drawOverlay(ctx, {
          ...last,
          mirror,
          boxW: width,
          boxH: height,
          rect: containRect(width, height, video.videoWidth, video.videoHeight),
        });
      };

      if (video.readyState < 2 || video.videoWidth === 0 || video.paused) {
        paint();
        return;
      }
      if (video.currentTime === motionRef.current.lastVideoTime) {
        paint();
        return;
      }

      const now = performance.now();
      const elapsed = motionRef.current.lastNow ? (now - motionRef.current.lastNow) / 1000 : 1 / 30;
      motionRef.current.lastNow = now;
      motionRef.current.lastVideoTime = video.currentTime;
      let stamp = now;
      if (stamp <= motionRef.current.lastTs) stamp = motionRef.current.lastTs + 1;
      motionRef.current.lastTs = stamp;

      let result;
      try {
        result = landmarker.detectForVideo(video, stamp);
      } catch (error) {
        if (!fallbackTried.current && modelRef.current) {
          fallbackTried.current = true;
          landmarker.close();
          landmarkerRef.current = null;
          const bytes = modelRef.current.slice();
          void createPoseLandmarker(bytes, "CPU")
            .then((next) => {
              landmarkerRef.current = next;
              motionRef.current.lastTs = -1;
              setBoot((current) => ({ ...current, delegate: "CPU" }));
            })
            .catch((fallbackError) => {
              const message = fallbackError instanceof Error ? fallbackError.message : "Inference stopped.";
              setBoot({ status: "error", ratio: 0, label: "", error: message, delegate: null });
            });
        } else if (!fatalRef.current) {
          fatalRef.current = true;
          const message = error instanceof Error ? error.message : "Inference stopped.";
          setBoot({ status: "error", ratio: 0, label: "", error: message, delegate: "CPU" });
        }
        return;
      }

      const image = result.landmarks[0];
      if (!image?.length) {
        motionRef.current.misses += 1;
        lastDraw.current = null;
        ctx.clearRect(0, 0, width, height);
        if (motionRef.current.misses === 12) {
          setReadout((current) => ({
            ...current,
            pose: false,
            elbow: null,
            elbowL: null,
            elbowR: null,
            shoulder: null,
            hip: null,
            knee: null,
            elbowGrade: "dim",
            shoulderGrade: "dim",
            hipGrade: "dim",
            kneeGrade: "dim",
            phase: "searching",
            phaseText: "Finding the pose",
          }));
        } else {
          setReadout((current) => (current.pose ? { ...current, pose: false } : current));
        }
        return;
      }

      motionRef.current.misses = 0;
      const world = result.worldLandmarks[0];
      const measured: Measured = measurePose(image, world, video.videoWidth, video.videoHeight);
      const settings = settingsRef.current;
      const signalElbow = widerElbow(measured.elbowL, measured.elbowR);
      motionRef.current.lastElbow = signalElbow;
      const previousPhase = motionRef.current.reps.phase;
      const stepped = stepRep(motionRef.current.reps, {
        exercise: settings.exercise,
        depth: settings.depth,
        elbow: settings.exercise === "press" ? signalElbow : measured.elbow,
        elbowMin: elbowPair(measured.elbowL, measured.elbowR).min,
        elbowMax: elbowPair(measured.elbowL, measured.elbowR).max,
        knee: measured.knee,
        wristsAbove: measured.wristsAbove,
        dt: Math.min(Math.max(elapsed, 0.001), 2),
        discontinuity: false,
      });
      motionRef.current.reps = stepped.state;

      const yPx = settings.exercise === "squat" ? (measured.hipYPx ?? measured.handYPx) : measured.handYPx;
      const scaled = stepSpeed(motionRef.current.speed, {
        yPx,
        pxPerMeter: pxPerMeter(measured.shoulderPx, measured.torsoPx, settings.heightCm),
        dt: elapsed,
        framePx: video.videoHeight,
        resetPeak: stepped.state.phase === "bottom" && previousPhase !== "bottom",
      });
      motionRef.current.speed = scaled.state;

      if (yPx != null && video.videoHeight > 0) {
        motionRef.current.spark.push(1 - yPx / video.videoHeight);
        if (motionRef.current.spark.length > 96) motionRef.current.spark.shift();
      }

      const grades = gradePose(measured, stepped.state.phase, settings.exercise, settings.depth);
      lastDraw.current = {
        landmarks: image,
        grades,
        exercise: settings.exercise,
        view: measured.view,
        faceSign: measured.faceSign,
        mirror,
      };
      paint();

      const hipNote =
        settings.exercise === "press" && measured.hip != null && measured.hip < 125 ? "Seated, not scored" : null;
      setReadout({
        reps: stepped.state.reps,
        phase: stepped.state.phase,
        phaseText: phaseLabel(stepped.state.phase, settings.exercise),
        elbow: measured.elbow,
        elbowL: measured.elbowL,
        elbowR: measured.elbowR,
        shoulder: measured.shoulder,
        hip: measured.hip,
        knee: measured.knee,
        elbowGrade: worse(grades.elbowL, grades.elbowR),
        shoulderGrade: worse(grades.shoulderL, grades.shoulderR),
        hipGrade: grades.hip,
        kneeGrade: worse(grades.kneeL, grades.kneeR),
        hipNote,
        upMps: scaled.upMps,
        peakMps: scaled.state.peak,
        watts: powerWatts(scaled.upMps, settings.loadKg),
        tempo: stepped.state.lastRepSec,
        pose: true,
        spark: motionRef.current.spark.slice(),
        view: measured.view,
      });
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [boot.status]);

  const openSample = useCallback(() => {
    setCameraError(null);
    setUploadName(null);
    setSource((current) => (current.id === "sample" ? current : { id: "sample" }));
  }, []);

  const openCamera = useCallback(async () => {
    setCameraBusy(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      setUploadName(null);
      setSource({ id: "camera", stream });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Camera permission was blocked.";
      setCameraError(message);
    } finally {
      setCameraBusy(false);
    }
  }, []);

  const openUpload = useCallback((file: File) => {
    setCameraError(null);
    setUploadName(file.name);
    setSource({ id: "upload", url: URL.createObjectURL(file), name: file.name });
  }, []);

  const chooseExercise = useCallback(
    (next: Exercise) => {
      settingsRef.current = { ...settingsRef.current, exercise: next };
      setExerciseState(next);
      resetMotion(true);
    },
    [resetMotion],
  );

  const chooseDepth = useCallback(
    (next: PressDepth) => {
      settingsRef.current = { ...settingsRef.current, depth: next };
      setDepthState(next);
      resetMotion(true);
    },
    [resetMotion],
  );

  const changeHeight = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    settingsRef.current = { ...settingsRef.current, heightCm: value };
    setHeightCm(value);
  }, []);

  const changeLoad = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    settingsRef.current = { ...settingsRef.current, loadKg: value };
    setLoadKg(value);
  }, []);

  const resetReps = useCallback(() => {
    motionRef.current.reps = createRepState();
    motionRef.current.speed = createSpeed();
    motionRef.current.spark = [];
    setReadout((current) => ({
      ...current,
      reps: 0,
      tempo: null,
      upMps: 0,
      peakMps: 0,
      watts: 0,
      spark: [],
      phase: "searching",
      phaseText: "Finding the pose",
    }));
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().then(() => setNeedsGesture(false)).catch(() => setNeedsGesture(true));
    } else {
      video.pause();
    }
  }, []);

  return {
    videoRef,
    canvasRef,
    stageRef,
    boot,
    readout,
    exercise,
    depth,
    heightCm,
    loadKg,
    source,
    paused,
    needsGesture,
    cameraError,
    cameraBusy,
    uploadName,
    changeHeight,
    changeLoad,
    openSample,
    openCamera,
    openUpload,
    chooseExercise,
    chooseDepth,
    resetReps,
    togglePlay,
    retry: () => setBootAttempt((attempt) => attempt + 1),
  };
}

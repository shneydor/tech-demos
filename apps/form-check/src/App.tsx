import { useRef } from "react";
import { gradeLabel, type Grade } from "./lib/quality";
import { useFormCheck, type Readout } from "./useFormCheck";

const BOOKMARK = "https://x.com/bynia_m/status/2128853260698017919";
const MEDIAPIPE = "https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker";
const CLIP = "https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm";
const CLIP_LICENSE = "https://creativecommons.org/licenses/by/3.0/";

function formatDegrees(value: number | null): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${Math.round(value)}°`;
}

function formatSpeed(value: number): string {
  const shown = Math.abs(value) < 0.005 ? 0 : value;
  return `${shown.toFixed(2)} m/s`;
}

function AngleRow({
  label,
  value,
  grade,
  detail,
}: {
  label: string;
  value: number | null;
  grade: Grade;
  detail?: string | null;
}) {
  return (
    <div className="angle">
      <div>
        <span>{label}</span>
        {detail ? <small>{detail}</small> : null}
      </div>
      <strong>{formatDegrees(value)}</strong>
      <em className={grade}>{gradeLabel(grade)}</em>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) {
    return <p className="spark-empty">Hand path appears once the pose is tracking.</p>;
  }
  const width = 320;
  const height = 46;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.02, max - min);
  const d = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - 4 - ((value - min) / span) * (height - 8);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Recent hand height">
      <path d={d} />
    </svg>
  );
}

function elbowDetail(readout: Readout): string | null {
  if (readout.elbowL == null || readout.elbowR == null) return null;
  return `L ${Math.round(readout.elbowL)}° · R ${Math.round(readout.elbowR)}°`;
}

export default function App() {
  const fileRef = useRef<HTMLInputElement>(null);
  const session = useFormCheck();
  const {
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
    retry,
  } = session;

  const mirror = source.id === "camera";

  return (
    <div className="app">
      <header className="top">
        <div>
          <p className="kicker">On device · Pose Landmarker Heavy</p>
          <h1>Form check</h1>
          <p className="lede">
            Overhead press, read from a clip, your camera, or a video you open locally. The skeleton color follows
            illustrative joint ranges.
          </p>
        </div>
        <div className="controls">
          <div className="seg" role="group" aria-label="Exercise">
            <button type="button" aria-pressed={exercise === "press"} onClick={() => chooseExercise("press")}>
              Overhead press
            </button>
            <button type="button" aria-pressed={exercise === "squat"} onClick={() => chooseExercise("squat")}>
              Squat
            </button>
          </div>
          <div className="seg" role="group" aria-label="Video source">
            <button type="button" aria-pressed={source.id === "sample"} onClick={openSample}>
              Sample
            </button>
            <button type="button" aria-pressed={source.id === "camera"} disabled={cameraBusy} onClick={() => void openCamera()}>
              {cameraBusy ? "Opening…" : "Camera"}
            </button>
            <button type="button" aria-pressed={source.id === "upload"} onClick={() => fileRef.current?.click()}>
              Upload
            </button>
          </div>
          <input
            ref={fileRef}
            className="file"
            type="file"
            accept="video/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) openUpload(file);
            }}
          />
        </div>
      </header>

      <p className="banner">
        Colors, angles, reps, speed, and watts use illustrative thresholds for this demo. They are not a medical
        assessment or coaching advice.
      </p>

      <main className="layout">
        <section className="stage" ref={stageRef} aria-label="Video with pose overlay">
          <video
            ref={videoRef}
            className={mirror ? "mirror" : undefined}
            muted
            playsInline
            loop
            preload="auto"
          />
          <canvas ref={canvasRef} />
          <div className="hud">
            <p className="pill">{readout.pose ? readout.phaseText : "No pose in frame"}</p>
            <p className="pill quiet">
              {boot.delegate ? `Heavy · ${boot.delegate}` : "Heavy"}
              {readout.view === "side" ? " · side" : ""}
            </p>
          </div>
          <button type="button" className="pause" onClick={togglePlay}>
            {paused || needsGesture ? "Play" : "Pause"}
          </button>
          {boot.status === "loading" ? (
            <div className="veil">
              <p>{boot.label}</p>
              <div className="bar" aria-hidden="true">
                <span style={{ width: `${Math.round(boot.ratio * 100)}%` }} />
              </div>
            </div>
          ) : null}
          {boot.status === "error" ? (
            <div className="veil">
              <p>{boot.error ?? "The landmarker did not start."}</p>
              <button type="button" onClick={retry}>
                Try again
              </button>
            </div>
          ) : null}
          {needsGesture && boot.status === "ready" ? (
            <button type="button" className="play" onClick={togglePlay}>
              Play clip
            </button>
          ) : null}
        </section>

        <aside className="board">
          <div className="rep-block">
            <p className="eyebrow">Reps</p>
            <p key={readout.reps} className="reps">
              {readout.reps}
            </p>
            <p className="tempo">{readout.tempo == null ? "Waiting for a full rep" : `Last rep ${readout.tempo.toFixed(1)} s`}</p>
          </div>

          <div className="angles">
            <AngleRow label="Elbow" value={readout.elbow} grade={readout.elbowGrade} detail={elbowDetail(readout)} />
            <AngleRow label="Shoulder" value={readout.shoulder} grade={readout.shoulderGrade} />
            <AngleRow
              label="Hip"
              value={readout.hip}
              grade={readout.hipGrade}
              detail={readout.hipNote}
            />
            {exercise === "squat" ? (
              <AngleRow label="Knee" value={readout.knee} grade={readout.kneeGrade} />
            ) : null}
          </div>

          <div className="instruments">
            <div>
              <span>Speed</span>
              <strong>{formatSpeed(readout.upMps)}</strong>
            </div>
            <div>
              <span>Peak</span>
              <strong>{formatSpeed(readout.peakMps)}</strong>
            </div>
            <div>
              <span>Power</span>
              <strong>{Math.round(readout.watts)} W</strong>
            </div>
          </div>
          <Sparkline values={readout.spark} />

          <div className="legend" aria-hidden="true">
            <span><i className="good" /> In range</span>
            <span><i className="fair" /> Close</span>
            <span><i className="off" /> Outside</span>
            <span><i className="ghost" /> Lockout ghost</span>
          </div>

          {exercise === "press" ? (
            <div className="seg depth" role="group" aria-label="Press depth target">
              <button type="button" aria-pressed={depth === "shoulders"} onClick={() => chooseDepth("shoulders")}>
                To the shoulders
              </button>
              <button type="button" aria-pressed={depth === "full"} onClick={() => chooseDepth("full")}>
                Full range
              </button>
            </div>
          ) : (
            <p className="hint">Squat reps count when the knees leave the hole and straighten.</p>
          )}

          <div className="fields">
            <label>
              Height (cm)
              <input
                type="number"
                inputMode="decimal"
                min={120}
                max={220}
                step={1}
                value={heightCm}
                onChange={(event) => changeHeight(Number(event.target.value))}
              />
            </label>
            <label>
              Load (kg)
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={200}
                step={1}
                value={loadKg}
                onChange={(event) => changeLoad(Number(event.target.value))}
              />
            </label>
          </div>
          <p className="hint">
            Speed assumes shoulder width is about 22% of the height you enter, or torso length about 30%, whichever
            the camera sees more clearly. Power is load × 9.81 × upward speed.
          </p>
          <button type="button" className="reset" onClick={resetReps}>
            Reset reps
          </button>
          {cameraError ? <p className="warn">{cameraError}</p> : null}
          {uploadName ? <p className="hint">Opened locally: {uploadName}</p> : null}
        </aside>
      </main>

      <footer className="credits">
        <p>
          Sample clip: standing barbell overhead press by{" "}
          <a href="https://www.youtube.com/watch?v=0I6q9NqK9tM">FitnessScape</a>,{" "}
          <a href={CLIP_LICENSE}>CC BY 3.0</a>, via{" "}
          <a href={CLIP}>Wikimedia Commons</a>. Re-encoded to H.264 for this page. The lifter is not endorsing the demo.
          A dumbbell press uses the same read on Camera or Upload.
        </p>
        <p>
          Pose model: <a href={MEDIAPIPE}>MediaPipe Pose Landmarker</a> Heavy, running in the browser. Inspired by{" "}
          <a href={BOOKMARK}>Marta Byczek’s form check</a>.
        </p>
      </footer>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { useCamera } from "../hooks/useCamera";

export function CameraPreview({ onLesson }: { onLesson: (n: number) => void }) {
  const { stream, error, start, stop } = useCamera();
  const [hidden, setHidden] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream, hidden]);

  return (
    <div className="camera">
      {stream && (
        <div className="camera-frame">
          {hidden ? (
            <p>Self-view hidden. Look at the camera.</p>
          ) : (
            <video ref={video} autoPlay muted playsInline aria-label="Your camera preview" />
          )}
        </div>
      )}
      <div className="camera-controls">
        {stream ? (
          <>
            <button type="button" className="quiet-button" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
              {hidden ? "Show self-view" : "Hide self-view"}
            </button>
            <button type="button" className="quiet-button" onClick={stop}>
              Turn camera off
            </button>
          </>
        ) : (
          <button
            type="button"
            className="quiet-button"
            onClick={() => {
              setHidden(false);
              void start();
            }}
          >
            Turn camera on
          </button>
        )}
      </div>
      {error && <p className="stage-error">{error}</p>}
      {stream && (
        <p className="stage-note">
          Check your frame once, then hide yourself. Nothing is recorded.{" "}
          <button type="button" className="text-link" onClick={() => onLesson(7)}>
            Lesson 7
          </button>
        </p>
      )}
    </div>
  );
}

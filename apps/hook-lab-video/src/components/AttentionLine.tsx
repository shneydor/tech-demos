import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { captionText, type Hook } from "../lib/data";
import { heldFrom } from "../lib/media";
import {
  frameAtTime,
  linePath,
  lineValueAtTime,
  scoreToY,
  timeToX,
  xToTime,
  type Box,
} from "../lib/sparkline";

const HEIGHT = 112;
const PAD = { top: 10, bottom: 10 };
const GRID = [0.3, 0.4, 0.5];

type Props = { hook: Hook; time: number; duration: number; onSeek: (time: number) => void };

export function AttentionLine({ hook, time, duration, onSeek }: Props) {
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);

  useEffect(() => {
    const el = plot.current!;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { global_scores_by_frame: scores, captions_by_frame: captions } = hook.virality_predictor;
  const { peak_second, peak_score } = hook.virality_predictor.scores;
  const box: Box = { width, height: HEIGHT, ...PAD };
  const second = frameAtTime(time, scores.length);
  const caption = captionText(captions[second]);
  const cursor = timeToX(time, duration, width);
  const lastSampleX = timeToX(scores.length - 1, duration, width);
  const held = heldFrom(duration);
  const letter = hook.id.toUpperCase();

  const seekTo = (event: PointerEvent<HTMLDivElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    onSeek(xToTime(event.clientX - left, duration, width));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowRight: Math.min(duration, time + 0.5),
      ArrowUp: Math.min(duration, time + 0.5),
      ArrowLeft: Math.max(0, time - 0.5),
      ArrowDown: Math.max(0, time - 0.5),
      Home: 0,
      End: duration,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    onSeek(targets[event.key]);
  };

  return (
    <section className="attention">
      <div className="panel-head">
        <h4>Predicted attention</h4>
        <span>
          Peak {peak_score.toFixed(3)} at {peak_second} s
        </span>
      </div>

      <div className="chart">
        <div className="y-axis" aria-hidden="true">
          {GRID.map((value) => (
            <span key={value} style={{ top: scoreToY(value, box) }}>
              {value.toFixed(1)}
            </span>
          ))}
        </div>
        <div>
          <div
            ref={plot}
            className="plot"
            role="slider"
            tabIndex={0}
            aria-label={`Position in video ${letter}`}
            aria-valuemin={0}
            aria-valuemax={Number(duration.toFixed(1))}
            aria-valuenow={Number(time.toFixed(1))}
            aria-valuetext={`${time.toFixed(1)} seconds, predicted attention ${scores[second].toFixed(3)}`}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              seekTo(event);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) seekTo(event);
            }}
            onKeyDown={onKeyDown}
          >
            <svg width={width} height={HEIGHT} aria-hidden="true">
              {held !== null && (
                <rect
                  className="held"
                  x={timeToX(held, duration, width)}
                  width={width - timeToX(held, duration, width)}
                  height={HEIGHT}
                />
              )}
              {GRID.map((value) => (
                <line
                  key={value}
                  className="grid"
                  x2={width}
                  y1={scoreToY(value, box)}
                  y2={scoreToY(value, box)}
                />
              ))}
              <path className="line" d={linePath(scores, duration, box)} />
              {scores.map((score, i) => (
                <circle
                  key={i}
                  className={i === second ? "sample current" : "sample"}
                  cx={timeToX(i, duration, width)}
                  cy={scoreToY(score, box)}
                  r={3.5}
                />
              ))}
              <line className="cursor" x1={cursor} x2={cursor} y2={HEIGHT} />
              <circle
                className="cursor-dot"
                cx={Math.min(cursor, lastSampleX)}
                cy={scoreToY(lineValueAtTime(scores, time), box)}
                r={6}
              />
            </svg>
          </div>
          <div className="x-axis" aria-hidden="true">
            {scores.map((_, i) => (
              <span key={i} style={{ left: timeToX(i, duration, width) }}>
                {i}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="readout">
        <b>{scores[second].toFixed(3)}</b>
        <span>
          Second {second}: {caption ? <q>{caption}</q> : "no caption"}
        </span>
      </p>
      <p className="held-note">
        {held !== null
          ? `Shaded from ${held} s: the clip has ended and its last frame is held while the voice finishes.`
          : "The clip runs to the end. No frame is held."}
      </p>
    </section>
  );
}

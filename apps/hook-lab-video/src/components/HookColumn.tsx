import { useCallback, useEffect, useRef, useState } from "react";
import type { Hook } from "../lib/data";
import { posterUrl, VIDEO_SECONDS, videoUrl } from "../lib/media";
import { AttentionLine } from "./AttentionLine";
import { RegionBars, ScoreRows } from "./PredictorBars";
import { PauseIcon, PlayIcon, SoundOffIcon, SoundOnIcon } from "./icons";

type Props = { hook: Hook; othersPlaying: boolean; onPlay: () => void };

export function HookColumn({ hook, othersPlaying, onPlay }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(VIDEO_SECONDS[hook.id]);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const letter = hook.id.toUpperCase();

  useEffect(() => {
    if (othersPlaying) video.current?.pause();
  }, [othersPlaying]);

  // timeupdate only fires about four times a second, which makes the cursor jump.
  useEffect(() => {
    if (!playing) return;
    let handle = 0;
    const tick = () => {
      if (video.current) setTime(video.current.currentTime);
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [playing]);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (!el.paused) return el.pause();
    el.play().catch((error: DOMException) => {
      // Pausing before playback starts rejects with AbortError, which is not a failure.
      if (error.name !== "AbortError") setFailed(true);
    });
  };

  const seek = useCallback((next: number) => {
    if (video.current) video.current.currentTime = next;
    setTime(next);
  }, []);

  const syncTime = () => {
    if (video.current) setTime(video.current.currentTime);
  };

  return (
    <article className="hook" aria-labelledby={`hook-${hook.id}`}>
      <header className="hook-head">
        <span className="letter" aria-hidden="true">
          {letter}
        </span>
        <div>
          <h3 id={`hook-${hook.id}`}>
            <span className="sr-only">Hook {letter}: </span>
            {hook.text}
          </h3>
          <p className="style">
            {hook.style}, template {hook.template_number}
          </p>
        </div>
      </header>

      <div className="phone">
        <video
          ref={video}
          src={videoUrl(hook.id)}
          poster={posterUrl(hook.id)}
          width={1080}
          height={1920}
          preload="metadata"
          playsInline
          muted={muted}
          aria-label={hook.visual}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onPlay={() => {
            setPlaying(true);
            setFailed(false);
            onPlay();
          }}
          onPause={() => {
            setPlaying(false);
            syncTime();
          }}
          onSeeked={syncTime}
          onError={() => setFailed(true)}
        />
        <button
          type="button"
          className="surface"
          onClick={toggle}
          tabIndex={-1}
          aria-hidden="true"
        >
          {!playing && !failed && (
            <span className="big-play">
              <PlayIcon />
            </span>
          )}
        </button>
        {failed && (
          <p className="failed" role="alert">
            This video did not load. Reload the page to try again. The scores below still apply.
          </p>
        )}
      </div>

      <div className="controls">
        <button type="button" onClick={toggle} aria-label={`${playing ? "Pause" : "Play"} hook ${letter}`}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={`${muted ? "Unmute" : "Mute"} hook ${letter}`}
        >
          {muted ? <SoundOffIcon /> : <SoundOnIcon />}
          {muted ? "Unmute" : "Mute"}
        </button>
        <span className="clock">
          {time.toFixed(1)} / {duration.toFixed(1)} s
        </span>
      </div>

      <AttentionLine hook={hook} time={time} duration={duration} onSeek={seek} />
      <ScoreRows hook={hook} />
      <RegionBars hook={hook} />
    </article>
  );
}

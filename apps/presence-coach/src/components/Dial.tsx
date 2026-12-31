import { TARGET_SEC } from "../hooks/useRehearsal";

interface Props {
  seconds: number;
  /** Word arrival times. Null means there is no speech timing, only a length. */
  arrivals: number[] | null;
  running: boolean;
}

const CENTER = 110;

function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function Dial({ seconds, arrivals, running }: Props) {
  const spoken = arrivals && new Set(arrivals.map((t) => Math.floor(t)));
  const over = seconds > TARGET_SEC;

  const tickClass = (i: number) => {
    if (over && i < seconds - TARGET_SEC) return "tick over";
    if (i >= seconds) return "tick";
    return !spoken || spoken.has(i) ? "tick lit" : "tick quiet";
  };

  return (
    <div className="dial" data-running={running || undefined}>
      <svg viewBox="0 0 220 220" aria-hidden="true">
        {Array.from({ length: TARGET_SEC }, (_, i) => (
          <line
            key={i}
            className={tickClass(i)}
            x1={CENTER}
            y1={i % 15 === 0 ? 6 : 11}
            x2={CENTER}
            y2={30}
            transform={`rotate(${i * 6} ${CENTER} ${CENTER})`}
          />
        ))}
      </svg>
      <div className="dial-face">
        <span className="dial-time">{clock(seconds)}</span>
        <span className="dial-note">
          {over ? `${Math.floor(seconds - TARGET_SEC)}s over` : running ? "of 1:00" : "60 seconds"}
        </span>
      </div>
    </div>
  );
}

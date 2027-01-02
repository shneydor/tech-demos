import { useEffect, useState } from "react";
import { formatNumber } from "../lib/i18n";
import type { CompanyLedger, Ground, Locale, StoryCard } from "../lib/types";

type Props = {
  card: StoryCard;
  ledger: CompanyLedger;
  locale: Locale;
  ground: Ground;
  still: boolean;
  onReplay: () => void;
  replayLabel: string;
};

function useCountUp(target: number | undefined, still: boolean, activeKey: string): number {
  const [value, setValue] = useState(still || target === undefined ? (target ?? 0) : 0);

  useEffect(() => {
    if (target === undefined) return;
    if (still) {
      setValue(target);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const duration = 900;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setValue(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, still, activeKey]);

  return value;
}

function Bars({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="bars" aria-hidden="true">
      {values.map((value, index) => (
        <span key={index} style={{ height: `${Math.max(8, (value / max) * 100)}%`, background: color }} />
      ))}
    </div>
  );
}

function Ring({ share, color, track }: { share: number; color: string; track: string }) {
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - Math.min(100, Math.max(0, share)) / 100);
  return (
    <svg className="ring" viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r={radius} fill="none" stroke={track} strokeWidth="14" />
      <circle
        cx="70"
        cy="70"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="14"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
      />
    </svg>
  );
}

function Calendar({ iso, color }: { iso: string; color: string }) {
  const busy = new Date(`${iso}T12:00:00Z`);
  const year = busy.getUTCFullYear();
  const days = Array.from({ length: 12 }, (_, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  return (
    <div className="calendar" aria-hidden="true">
      {days.map((count, month) => (
        <div key={month} className="month">
          {Array.from({ length: count }, (_, day) => {
            const lit = month === busy.getUTCMonth() && day + 1 === busy.getUTCDate();
            return <i key={day} className={lit ? "lit" : undefined} style={lit ? { background: color } : undefined} />;
          })}
        </div>
      ))}
    </div>
  );
}

function Clock({ latest, color }: { latest: string; color: string }) {
  const [hours, minutes] = latest.split(":").map((part) => Number.parseInt(part, 10));
  const hourAngle = (((hours ?? 0) % 12) + (minutes ?? 0) / 60) * 30;
  const minuteAngle = (minutes ?? 0) * 6;
  return (
    <svg className="clock" viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r="62" fill="none" stroke={color} strokeWidth="3" />
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index * 30 * Math.PI) / 180;
        return (
          <circle
            key={index}
            cx={70 + Math.sin(angle) * 48}
            cy={70 - Math.cos(angle) * 48}
            r={index % 3 === 0 ? 3.2 : 2}
            fill={color}
          />
        );
      })}
      <line
        x1="70"
        y1="70"
        x2={70 + Math.sin((hourAngle * Math.PI) / 180) * 28}
        y2={70 - Math.cos((hourAngle * Math.PI) / 180) * 28}
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1="70"
        y1="70"
        x2={70 + Math.sin((minuteAngle * Math.PI) / 180) * 42}
        y2={70 - Math.cos((minuteAngle * Math.PI) / 180) * 42}
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EmojiCloud({
  items,
  locale,
}: {
  items: CompanyLedger["emoji"];
  locale: Locale;
}) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return (
    <div className="emoji-cloud">
      {items.map((item) => {
        const size = 22 + Math.sqrt(item.count / max) * 28;
        return (
          <span key={item.char} style={{ fontSize: size }} title={formatNumber(item.count, locale)}>
            {item.char}
          </span>
        );
      })}
    </div>
  );
}

export function CardView({ card, ledger, locale, ground, still, onReplay, replayLabel }: Props) {
  const counted = useCountUp(card.number, still, card.id);
  const shown =
    card.number === undefined
      ? card.title
      : `${formatNumber(counted, locale)}${card.suffix ?? ""}`;

  return (
    <article className={`card kind-${card.kind}`} style={{ background: ground.background, color: ground.text }}>
      <p className="caps" style={{ color: ground.label }}>
        {card.label}
      </p>
      {card.kind === "opener" ? (
        <h2 className="opener-title">
          <span>{card.title.split(",")[0]},</span>
          <em>Wrapped</em>
        </h2>
      ) : (
        <h2 className={card.number !== undefined ? "hero-number" : "hero-title"}>{shown}</h2>
      )}
      <p className="line">
        {card.kind === "opener" ? <bdi>{card.line}</bdi> : card.line}
      </p>

      {card.kind === "bars" ? <Bars values={ledger.monthlyUpdates} color={ground.label} /> : null}
      {card.kind === "ring" ? <Ring share={ledger.aiShare} color={ground.label} track={ground.secondary} /> : null}
      {card.kind === "calendar" ? <Calendar iso={ledger.busiestDay.iso} color={ground.label} /> : null}
      {card.kind === "clock" ? <Clock latest={ledger.latestTime} color={ground.label} /> : null}
      {card.kind === "chat" ? <EmojiCloud items={ledger.emoji} locale={locale} /> : null}
      {card.kind === "launches" ? (
        <ul className="launches">
          {ledger.launches.map((launch) => (
            <li key={launch.en}>{locale === "he" ? launch.he : launch.en}</li>
          ))}
        </ul>
      ) : null}
      {card.kind === "started" ? (
        <ul className="from-to">
          {ledger.started.map((row) => (
            <li key={row.labelEn}>
              <span>{locale === "he" ? row.labelHe : row.labelEn}</span>
              <strong>
                {locale === "he" ? row.fromHe : row.fromEn} → {locale === "he" ? row.toHe : row.toEn}
              </strong>
            </li>
          ))}
        </ul>
      ) : null}
      {card.kind === "year" ? (
        <ol className="milestones">
          {ledger.milestones.map((milestone) => (
            <li key={milestone.monthEn}>
              <span>{locale === "he" ? milestone.monthHe : milestone.monthEn}</span>
              {locale === "he" ? milestone.textHe : milestone.textEn}
            </li>
          ))}
        </ol>
      ) : null}
      {card.kind === "surprises" ? (
        <ul className="bubbles">
          {ledger.aiModels.map((model) => {
            const max = Math.max(...ledger.aiModels.map((item) => item.commits), 1);
            const size = 48 + Math.sqrt(model.commits / max) * 36;
            return (
              <li key={model.name} style={{ width: size, height: size, borderColor: ground.label }}>
                {model.name}
              </li>
            );
          })}
        </ul>
      ) : null}
      {card.kind === "award" ? <div className="rosette" style={{ borderColor: ground.label }} aria-hidden="true" /> : null}

      {card.snippets.length > 0 && card.kind !== "launches" && card.kind !== "started" && card.kind !== "year" ? (
        <ul className="snippets" style={{ color: ground.secondary }}>
          {card.snippets.map((snippet) => (
            <li key={snippet}>{snippet}</li>
          ))}
        </ul>
      ) : null}

      {card.kind === "wrap" ? (
        <button type="button" className="replay" onClick={onReplay}>
          {replayLabel}
        </button>
      ) : null}
    </article>
  );
}

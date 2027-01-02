import { useEffect, useRef, useState } from "react";
import { CardView } from "./CardView";
import { t } from "../lib/i18n";
import { groundByName } from "../lib/theme";
import type { CompanyLedger, Locale, StoryCard, Theme } from "../lib/types";

type Props = {
  cards: StoryCard[];
  ledger: CompanyLedger;
  locale: Locale;
  theme: Theme;
  index: number;
  still: boolean;
  autoplay: boolean;
  onIndex: (index: number) => void;
};

export function StoryPlayer({ cards, ledger, locale, theme, index, still, autoplay, onIndex }: Props) {
  const copy = t(locale);
  const card = cards[index] ?? cards[0]!;
  const ground = groundByName(theme, card.ground);
  const touchX = useRef<number | null>(null);
  const [paused, setPaused] = useState(false);

  const go = (next: number) => {
    const clamped = Math.min(cards.length - 1, Math.max(0, next));
    onIndex(clamped);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        go(index + 1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        go(index - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        go(0);
      } else if (event.key === "End") {
        event.preventDefault();
        go(cards.length - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, cards.length]);

  useEffect(() => {
    if (!autoplay || still || paused) return;
    const timer = window.setTimeout(() => {
      if (index < cards.length - 1) go(index + 1);
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [autoplay, still, paused, index, cards.length]);

  return (
    <div className="player-wrap">
      <div
        className="phone"
        style={{ fontFamily: theme.textFont }}
        onPointerDown={(event) => {
          touchX.current = event.clientX;
          setPaused(true);
        }}
        onPointerUp={(event) => {
          const start = touchX.current;
          touchX.current = null;
          setPaused(false);
          if (start === null) return;
          if ((event.target as HTMLElement).closest("button")) return;
          const delta = event.clientX - start;
          if (Math.abs(delta) > 40) {
            go(delta < 0 ? index + 1 : index - 1);
            return;
          }
          const bounds = event.currentTarget.getBoundingClientRect();
          const ratio = (event.clientX - bounds.left) / bounds.width;
          go(ratio < 0.35 ? index - 1 : index + 1);
        }}
      >
        <div className="progress" aria-hidden="true" style={{ color: ground.text }}>
          {cards.map((item, itemIndex) => (
            <span key={item.id} className={itemIndex < index ? "done" : itemIndex === index ? "now" : undefined} />
          ))}
        </div>
        <div className="phone-stage" style={{ fontFamily: theme.displayFont }}>
          <CardView
            card={card}
            ledger={ledger}
            locale={locale}
            ground={ground}
            still={still}
            replayLabel={copy.replay}
            onReplay={() => go(0)}
          />
        </div>
        <div className="phone-nav">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              go(index - 1);
            }}
            disabled={index === 0}
          >
            {copy.prev}
          </button>
          <p>
            {copy.cardOf} {index + 1} {copy.of} {cards.length}
          </p>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              go(index + 1);
            }}
            disabled={index === cards.length - 1}
          >
            {copy.next}
          </button>
        </div>
      </div>
      <p className="hint">{copy.keyboardHint}</p>
    </div>
  );
}

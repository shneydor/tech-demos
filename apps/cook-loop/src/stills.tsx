import type { JSX, ReactNode } from "react";

type ShotProps = {
  shot: "reference" | 1 | 2 | 3 | 4;
};

function Frame({ shot, children }: ShotProps & { children: ReactNode }) {
  const shared = shot === 4 ? "still-3" : "";
  return (
    <div className={`still still-${shot} ${shared}`} data-shot={shot} aria-hidden="true">
      {children}
    </div>
  );
}

export function ReferenceStill() {
  return (
    <Frame shot="reference">
      <div className="sky" />
      <svg className="moon" viewBox="0 0 40 40" aria-hidden="true">
        <path
          fill="#f6ead4"
          d="M24 3c1 7-1 14-7 18 7 1 14 6 16 13-9 3-20-2-23-12S12 2 24 3z"
        />
      </svg>
      <i className="star s1" />
      <i className="star s2" />
      <i className="star s3" />
      <i className="star s4" />
      <svg className="headland" viewBox="0 0 180 70" aria-hidden="true">
        <path fill="#152033" d="M0 70 L18 48 L46 40 L78 22 L112 14 L148 26 L180 18 L180 70 Z" />
      </svg>
      <i className="far-window" />
      <div className="water" />
      <i className="horizon-sheen" />
      <i className="ripple r1" />
      <i className="ripple r2" />
      <i className="lantern-reflect" />
      <i className="lantern-reflect-core" />
      <svg className="boat" viewBox="0 0 150 58" aria-hidden="true">
        <path fill="#172226" d="M12 24c3 18 30 28 64 28s60-10 62-28l-16-8H28z" />
        <path fill="#b08968" d="M28 14h96l6 8H22z" />
        <path fill="#24343a" d="M48 22h54v3H48z" />
        <path stroke="#e7d3b4" strokeWidth="2" fill="none" d="M86 16 L128 2" />
        <path fill="#d9c7aa" d="M124 0l12 7-16 5z" />
      </svg>
      <i className="boat-reflect" />
      <div className="quay" />
      <i className="lip" />
      <i className="block a1" />
      <i className="block a2" />
      <i className="block a3" />
      <i className="block a4" />
      <i className="block a5" />
      <i className="block a6" />
      <i className="block b1" />
      <i className="block b2" />
      <i className="block b3" />
      <i className="block b4" />
      <i className="block b5" />
      <i className="block c1" />
      <i className="block c2" />
      <i className="block c3" />
      <i className="block c4" />
      <i className="quay-glow" />
      <div className="post" />
      <i className="band" />
      <i className="bracket" />
      <i className="cap" />
      <i className="glass" />
      <i className="bar bar-l" />
      <i className="bar bar-r" />
      <i className="base" />
      <svg className="rope" viewBox="0 0 90 130" aria-hidden="true">
        <path d="M78 2 C 64 36, 30 78, 8 126" stroke="#c6a36a" strokeWidth="2" fill="none" />
      </svg>
      <i className="cleat" />
      <svg className="coil" viewBox="0 0 52 30" aria-hidden="true">
        <ellipse cx="26" cy="18" rx="22" ry="8" fill="none" stroke="#6a442c" strokeWidth="3.2" />
        <ellipse cx="26" cy="16" rx="14" ry="5.2" fill="none" stroke="#8d5a34" strokeWidth="3" />
        <ellipse cx="26" cy="15" rx="6" ry="2.4" fill="none" stroke="#5a3824" strokeWidth="2.6" />
      </svg>
    </Frame>
  );
}

export function Round2Still() {
  return (
    <Frame shot={2}>
      <div className="sky" />
      <svg className="moon" viewBox="0 0 40 40" aria-hidden="true">
        <path
          fill="#f6ead4"
          d="M24 3c1 7-1 14-7 18 7 1 14 6 16 13-9 3-20-2-23-12S12 2 24 3z"
        />
      </svg>
      <i className="star s1" />
      <i className="star s2" />
      <i className="star s3" />
      <i className="star s4" />
      <svg className="headland" viewBox="0 0 180 70" aria-hidden="true">
        <path fill="#1c2838" d="M0 70 L18 48 L46 40 L78 22 L112 14 L148 26 L180 18 L180 70 Z" />
      </svg>
      <i className="far-window" />
      <div className="water" />
      <svg className="boat" viewBox="0 0 150 58" aria-hidden="true">
        <path fill="#1c2830" d="M12 24c3 18 30 28 64 28s60-10 62-28l-16-8H28z" />
        <path fill="#8d7356" d="M28 14h96l6 8H22z" />
        <path fill="#24343a" d="M48 22h54v3H48z" />
        <path stroke="#d7c4a4" strokeWidth="2" fill="none" d="M86 16 L128 2" />
        <path fill="#d9c7aa" d="M124 0l12 7-16 5z" />
      </svg>
      <div className="quay" />
      <i className="lip" />
      <i className="block a1" />
      <i className="block a2" />
      <i className="block a3" />
      <i className="block a4" />
      <i className="block a5" />
      <i className="block a6" />
      <i className="block b1" />
      <i className="block b2" />
      <i className="block b3" />
      <i className="block b4" />
      <i className="block b5" />
      <i className="block c1" />
      <i className="block c2" />
      <i className="block c3" />
      <i className="block c4" />
      <div className="post" />
      <i className="band" />
      <i className="bracket" />
      <i className="cap" />
      <i className="glass" />
      <i className="bar bar-l" />
      <i className="bar bar-r" />
      <i className="base" />
      <svg className="rope" viewBox="0 0 90 130" aria-hidden="true">
        <path d="M78 2 C 64 36, 30 78, 8 126" stroke="#a08058" strokeWidth="2" fill="none" />
      </svg>
      <i className="cleat" />
      <svg className="coil" viewBox="0 0 52 30" aria-hidden="true">
        <ellipse cx="26" cy="18" rx="22" ry="8" fill="none" stroke="#6a442c" strokeWidth="3.2" />
        <ellipse cx="26" cy="16" rx="14" ry="5.2" fill="none" stroke="#8d5a34" strokeWidth="3" />
        <ellipse cx="26" cy="15" rx="6" ry="2.4" fill="none" stroke="#5a3824" strokeWidth="2.6" />
      </svg>
    </Frame>
  );
}

export function Round3Still() {
  return (
    <Frame shot={3}>
      <div className="sky" />
      <svg className="moon" viewBox="0 0 40 40" aria-hidden="true">
        <path fill="#f6ead4" d="M24 3c1 7-1 14-7 18 7 1 14 6 16 13-9 3-20-2-23-12S12 2 24 3z" />
      </svg>
      <i className="star s1" />
      <i className="star s2" />
      <i className="star s3" />
      <i className="star s4" />
      <svg className="headland" viewBox="0 0 180 70" aria-hidden="true">
        <path fill="#152033" d="M0 70 L18 48 L46 40 L78 22 L112 14 L148 26 L180 18 L180 70 Z" />
      </svg>
      <i className="far-window" />
      <div className="water" />
      <i className="horizon-sheen" />
      <i className="ripple r1" />
      <i className="ripple r2" />
      <i className="lantern-reflect" />
      <i className="lantern-reflect-core" />
      <svg className="boat" viewBox="0 0 150 58" aria-hidden="true">
        <path fill="#172226" d="M12 24c3 18 30 28 64 28s60-10 62-28l-16-8H28z" />
        <path fill="#b08968" d="M28 14h96l6 8H22z" />
        <path fill="#24343a" d="M48 22h54v3H48z" />
        <path stroke="#e7d3b4" strokeWidth="2" fill="none" d="M86 16 L128 2" />
        <path fill="#d9c7aa" d="M124 0l12 7-16 5z" />
      </svg>
      <i className="boat-reflect" />
      <div className="quay" />
      <i className="lip" />
      <i className="block a1" />
      <i className="block a2" />
      <i className="block a3" />
      <i className="block a4" />
      <i className="block a5" />
      <i className="block a6" />
      <i className="block b1" />
      <i className="block b2" />
      <i className="block b3" />
      <i className="block b4" />
      <i className="block b5" />
      <i className="block c1" />
      <i className="block c2" />
      <i className="block c3" />
      <i className="block c4" />
      <i className="quay-glow" />
      <div className="post" />
      <i className="band" />
      <i className="bracket" />
      <i className="cap" />
      <i className="glass" />
      <i className="bar bar-l" />
      <i className="bar bar-r" />
      <i className="base" />
      <svg className="rope" viewBox="0 0 90 130" aria-hidden="true">
        <path d="M78 2 C 64 36, 30 78, 8 126" stroke="#c6a36a" strokeWidth="2" fill="none" />
      </svg>
      <i className="cleat" />
      <svg className="coil" viewBox="0 0 52 30" aria-hidden="true">
        <ellipse cx="26" cy="18" rx="22" ry="8" fill="none" stroke="#6a442c" strokeWidth="3.2" />
        <ellipse cx="26" cy="16" rx="14" ry="5.2" fill="none" stroke="#8d5a34" strokeWidth="3" />
        <ellipse cx="26" cy="15" rx="6" ry="2.4" fill="none" stroke="#5a3824" strokeWidth="2.6" />
      </svg>
    </Frame>
  );
}

export function Round4Still() {
  return (
    <Frame shot={4}>
      <div className="sky" />
      <svg className="moon" viewBox="0 0 40 40" aria-hidden="true">
        <path fill="#f6ead4" d="M24 3c1 7-1 14-7 18 7 1 14 6 16 13-9 3-20-2-23-12S12 2 24 3z" />
      </svg>
      <i className="star s1" />
      <i className="star s2" />
      <i className="star s3" />
      <i className="star s4" />
      <svg className="headland" viewBox="0 0 180 70" aria-hidden="true">
        <path fill="#152033" d="M0 70 L18 48 L46 40 L78 22 L112 14 L148 26 L180 18 L180 70 Z" />
      </svg>
      <i className="far-window" />
      <div className="water" />
      <i className="horizon-sheen" />
      <i className="ripple r1" />
      <i className="ripple r2" />
      <i className="lantern-reflect" />
      <i className="lantern-reflect-core" />
      <svg className="boat" viewBox="0 0 150 58" aria-hidden="true">
        <path fill="#172226" d="M12 24c3 18 30 28 64 28s60-10 62-28l-16-8H28z" />
        <path fill="#b08968" d="M28 14h96l6 8H22z" />
        <path fill="#24343a" d="M48 22h54v3H48z" />
        <path stroke="#e7d3b4" strokeWidth="2" fill="none" d="M86 16 L128 2" />
        <path fill="#d9c7aa" d="M124 0l12 7-16 5z" />
      </svg>
      <i className="boat-reflect" />
      <div className="quay" />
      <i className="lip" />
      <i className="block a1" />
      <i className="block a2" />
      <i className="block a3" />
      <i className="block a4" />
      <i className="block a5" />
      <i className="block a6" />
      <i className="block b1" />
      <i className="block b2" />
      <i className="block b3" />
      <i className="block b4" />
      <i className="block b5" />
      <i className="block c1" />
      <i className="block c2" />
      <i className="block c3" />
      <i className="block c4" />
      <i className="quay-glow" />
      <div className="post" />
      <i className="band" />
      <i className="bracket" />
      <i className="cap" />
      <i className="glass" />
      <i className="bar bar-l" />
      <i className="bar bar-r" />
      <i className="base" />
      <svg className="rope" viewBox="0 0 90 130" aria-hidden="true">
        <path d="M78 2 C 64 36, 30 78, 8 126" stroke="#c6a36a" strokeWidth="2" fill="none" />
      </svg>
      <i className="cleat" />
      <svg className="coil" viewBox="0 0 52 30" aria-hidden="true">
        <ellipse cx="26" cy="18" rx="22" ry="8" fill="none" stroke="#6a442c" strokeWidth="3.2" />
        <ellipse cx="26" cy="16" rx="14" ry="5.2" fill="none" stroke="#8d5a34" strokeWidth="3" />
        <ellipse cx="26" cy="15" rx="6" ry="2.4" fill="none" stroke="#5a3824" strokeWidth="2.6" />
      </svg>
    </Frame>
  );
}

export function Round1Still() {
  return (
    <Frame shot={1}>
      <div className="sky" />
      <i className="moon" />
      <div className="water" />
      <div className="quay" />
      <div className="post" />
      <i className="lantern" />
    </Frame>
  );
}

const STILLS: Record<number | "reference", () => JSX.Element> = {
  reference: ReferenceStill,
  1: Round1Still,
  2: Round2Still,
  3: Round3Still,
  4: Round4Still,
};

export function StillView({ shot }: { shot: number | "reference" }) {
  const View = STILLS[shot];
  return View ? <View /> : null;
}

export function hasStill(shot: number | "reference") {
  return shot in STILLS;
}

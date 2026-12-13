import type { AvatarId, StickerId } from "../content";

export function AvatarBadge({ id }: { id: AvatarId }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="badge-svg">
      <circle cx="32" cy="32" r="30" fill="#fffaf3" stroke="#241c16" strokeWidth="3" />
      {id === "pads" && <Pads x={8} y={16} scale={0.75} />}
      {id === "spray" && <Spray />}
      {id === "walkman" && <Walkman x={16} y={16} scale={0.5} />}
      {id === "shades" && <Shades x={8} y={22} scale={0.75} />}
      {id === "skates" && <Skates x={14} y={12} scale={0.55} />}
      {id === "tape" && <Tape x={12} y={18} scale={0.62} />}
    </svg>
  );
}

export function StickerGraphic({ id }: { id: StickerId }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" className="sticker-svg">
      {id === "tape" && <Tape x={8} y={22} scale={1} />}
      {id === "asimon" && <Asimon />}
      {id === "boombox" && <Boombox />}
      {id === "rubik" && <Rubik />}
      {id === "pads" && <Pads x={6} y={18} scale={1.05} />}
      {id === "skates" && <Skates x={18} y={10} scale={0.7} />}
      {id === "match" && <MatchBurst />}
      {id === "walkman" && <Walkman x={18} y={18} scale={0.7} />}
      {id === "heart" && <Heart />}
      {id === "shades" && <Shades x={6} y={28} scale={1.05} />}
      {id === "candy" && <Candy />}
      {id === "star" && <Star />}
    </svg>
  );
}

function Tape({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect width="64" height="40" rx="6" fill="#1c1c1c" stroke="#241c16" strokeWidth="2" />
      <circle cx="18" cy="20" r="8" fill="none" stroke="#f4efe4" strokeWidth="3" />
      <circle cx="46" cy="20" r="8" fill="none" stroke="#f4efe4" strokeWidth="3" />
      <rect x="26" y="8" width="12" height="24" rx="2" fill="#e4257a" />
      <circle cx="18" cy="20" r="2" fill="#f4efe4" />
      <circle cx="46" cy="20" r="2" fill="#f4efe4" />
    </g>
  );
}

function Asimon() {
  return (
    <g>
      <circle cx="40" cy="40" r="26" fill="#f0b429" stroke="#241c16" strokeWidth="3" />
      <circle cx="40" cy="40" r="16" fill="none" stroke="#241c16" strokeWidth="3" />
      <rect x="28" y="36" width="24" height="8" rx="2" fill="#fffaf3" stroke="#241c16" strokeWidth="2" />
    </g>
  );
}

function Boombox() {
  return (
    <g>
      <rect x="8" y="22" width="64" height="40" rx="6" fill="#2ec4b6" stroke="#241c16" strokeWidth="3" />
      <circle cx="24" cy="42" r="10" fill="#1c1c1c" />
      <circle cx="56" cy="42" r="10" fill="#1c1c1c" />
      <circle cx="24" cy="42" r="4" fill="#f0b429" />
      <circle cx="56" cy="42" r="4" fill="#f0b429" />
      <rect x="34" y="32" width="12" height="16" rx="2" fill="#fffaf3" stroke="#241c16" />
      <line x1="40" y1="22" x2="40" y2="8" stroke="#241c16" strokeWidth="3" />
      <circle cx="40" cy="8" r="3" fill="#e4257a" />
    </g>
  );
}

function Rubik() {
  const colors = ["#e4257a", "#2ec4b6", "#f0b429", "#9b5de5", "#fffaf3", "#f15bb5", "#3d5a80", "#e07a3d", "#7bdff2"];
  return (
    <g>
      {colors.map((color, index) => {
        const col = index % 3;
        const row = Math.floor(index / 3);
        return (
          <rect
            key={color + index}
            x={14 + col * 18}
            y={14 + row * 18}
            width="16"
            height="16"
            fill={color}
            stroke="#241c16"
            strokeWidth="2"
          />
        );
      })}
    </g>
  );
}

function Pads({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M16 28 L32 18 L48 28 L44 48 L20 48 Z" fill="#9b5de5" stroke="#241c16" strokeWidth="2" />
      <path d="M4 26 Q16 4 24 24" fill="#e4257a" stroke="#241c16" strokeWidth="2" />
      <path d="M60 26 Q48 4 40 24" fill="#2ec4b6" stroke="#241c16" strokeWidth="2" />
    </g>
  );
}

function Skates({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M20 8 h24 l8 18 v22 h-40 v-18 z" fill="#f15bb5" stroke="#241c16" strokeWidth="2" />
      <circle cx="18" cy="54" r="6" fill="#1c1c1c" />
      <circle cx="34" cy="54" r="6" fill="#1c1c1c" />
      <circle cx="50" cy="54" r="6" fill="#1c1c1c" />
      <path d="M28 8 v-6 h16" fill="none" stroke="#241c16" strokeWidth="3" />
    </g>
  );
}

function Walkman({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect width="64" height="64" rx="10" fill="#3d5a80" stroke="#241c16" strokeWidth="3" />
      <circle cx="32" cy="30" r="12" fill="#f4efe4" stroke="#241c16" strokeWidth="3" />
      <circle cx="32" cy="30" r="4" fill="#e4257a" />
      <rect x="18" y="48" width="28" height="8" rx="2" fill="#f0b429" />
    </g>
  );
}

function Shades({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="2" y="2" width="26" height="16" rx="6" fill="#1c1c1c" stroke="#e4257a" strokeWidth="3" />
      <rect x="36" y="2" width="26" height="16" rx="6" fill="#1c1c1c" stroke="#e4257a" strokeWidth="3" />
      <path d="M28 10 h8" stroke="#e4257a" strokeWidth="3" />
    </g>
  );
}

function Heart() {
  return (
    <path
      d="M40 68 C12 48 8 28 22 18 C30 12 38 18 40 26 C42 18 50 12 58 18 C72 28 68 48 40 68 Z"
      fill="#e4257a"
      stroke="#241c16"
      strokeWidth="3"
    />
  );
}

function Candy() {
  return (
    <g>
      <path d="M8 40 L24 28 L24 52 Z" fill="#9b5de5" stroke="#241c16" strokeWidth="2" />
      <path d="M72 40 L56 28 L56 52 Z" fill="#9b5de5" stroke="#241c16" strokeWidth="2" />
      <rect x="22" y="26" width="36" height="28" rx="8" fill="#f0b429" stroke="#241c16" strokeWidth="3" />
      <circle cx="34" cy="40" r="3" fill="#e4257a" />
      <circle cx="46" cy="36" r="3" fill="#2ec4b6" />
      <circle cx="44" cy="46" r="3" fill="#9b5de5" />
    </g>
  );
}

function Star() {
  return (
    <polygon
      points="40,6 48,28 72,28 52,42 60,66 40,52 20,66 28,42 8,28 32,28"
      fill="#f0b429"
      stroke="#241c16"
      strokeWidth="3"
    />
  );
}

function Spray() {
  return (
    <g>
      <rect x="24" y="20" width="16" height="32" rx="4" fill="#2ec4b6" stroke="#241c16" strokeWidth="2" />
      <rect x="28" y="10" width="8" height="12" fill="#241c16" />
      <path d="M38 14 h10 M40 18 h12 M38 22 h8" stroke="#e4257a" strokeWidth="2" />
    </g>
  );
}

function MatchBurst() {
  return (
    <g>
      <polygon
        points="40,4 46,24 66,14 52,32 74,40 52,48 66,66 46,56 40,76 34,56 14,66 28,48 6,40 28,32 14,14 34,24"
        fill="#e4257a"
        stroke="#241c16"
        strokeWidth="2"
      />
      <text
        x="40"
        y="46"
        textAnchor="middle"
        fontFamily="Secular One, Heebo, sans-serif"
        fontSize="14"
        fill="#fffaf3"
      >
        מאץ׳
      </text>
    </g>
  );
}

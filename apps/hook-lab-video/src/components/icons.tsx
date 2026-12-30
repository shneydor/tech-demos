const props = { viewBox: "0 0 24 24", width: 20, height: 20, "aria-hidden": true } as const;

export const PlayIcon = () => (
  <svg {...props}>
    <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />
  </svg>
);

export const PauseIcon = () => (
  <svg {...props}>
    <path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" fill="currentColor" />
  </svg>
);

const speaker = <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />;
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" } as const;

export const SoundOnIcon = () => (
  <svg {...props}>
    {speaker}
    <path d="M15 9.5a4 4 0 0 1 0 5M17.5 7a7.5 7.5 0 0 1 0 10" {...stroke} />
  </svg>
);

export const SoundOffIcon = () => (
  <svg {...props}>
    {speaker}
    <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" {...stroke} />
  </svg>
);

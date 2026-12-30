/** The room in one line drawing: a lounge chair, a tablet within reach, a screen across the room. */
export function Drawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 640 240" role="img" aria-label="A lounge chair and footstool, a tablet beside the arm, and a large screen across the room">
      <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 226H620" opacity="0.35" />
        <rect width="38" height="17" rx="8.500" transform="translate(39 62) rotate(-104)" />
        <rect width="92" height="20" rx="10" transform="translate(66 160) rotate(-110)" />
        <rect width="112" height="20" rx="10" transform="translate(74 146) rotate(-7)" />
        <path d="M84 112C104 108 128 108 146 112" />
        <path d="M144 112V138" />
        <path d="M128 162V198M128 198L92 224M128 198L164 224M128 198V224" />
        <rect width="70" height="18" rx="9" transform="translate(222 158) rotate(5)" />
        <path d="M256 180V204M256 204L232 224M256 204L280 224" />
        <rect width="42" height="58" rx="5" transform="translate(178 66) rotate(10)" />
        <path d="M190 128C188 160 190 196 196 224" opacity="0.6" />
        <rect x="452" y="38" width="156" height="92" rx="5" />
        <path d="M530 130V224M500 224H560" />
      </g>
      <circle cx="594" cy="52" r="4.500" fill="var(--signal)" />
    </svg>
  );
}

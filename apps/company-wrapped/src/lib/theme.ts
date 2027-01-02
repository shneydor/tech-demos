import type { Ground, GroundName, Look, Theme } from "./types";

type Palette = Record<GroundName, Omit<Ground, "name">>;

const PALETTES: Record<Look, Palette> = {
  pop: {
    dark: { background: "#141414", text: "#FFF8EC", label: "#FFD84D", secondary: "#B8B1A5" },
    light: { background: "#FFF8EC", text: "#141414", label: "#B3360F", secondary: "#5C5650" },
    signature: { background: "#FFD84D", text: "#141414", label: "#141414", secondary: "#544718" },
    second: { background: "#9CCBFF", text: "#141414", label: "#0B3A75", secondary: "#21405F" },
    soft: { background: "#CFF5E3", text: "#141414", label: "#0E5C40", secondary: "#2E5446" },
    loud: { background: "#FF5A36", text: "#141414", label: "#141414", secondary: "#3D1208" },
  },
  mono: {
    dark: { background: "#0A0A0A", text: "#FFFFFF", label: "#7C9CFF", secondary: "#A3A3A3" },
    light: { background: "#FFFFFF", text: "#0A0A0A", label: "#2F5BEA", secondary: "#555555" },
    signature: { background: "#EDEDED", text: "#0A0A0A", label: "#2F5BEA", secondary: "#4D4D4D" },
    second: { background: "#1F1F1F", text: "#FFFFFF", label: "#7C9CFF", secondary: "#B0B0B0" },
    soft: { background: "#F5F5F5", text: "#0A0A0A", label: "#2F5BEA", secondary: "#525252" },
    loud: { background: "#2F5BEA", text: "#FFFFFF", label: "#FFFFFF", secondary: "#EEF2FF" },
  },
  soft: {
    dark: { background: "#2B2A33", text: "#FFFDF8", label: "#F9C9B6", secondary: "#C9C4D6" },
    light: { background: "#FFFDF8", text: "#2B2A33", label: "#9C3D63", secondary: "#5E5A6B" },
    signature: { background: "#C5D5B0", text: "#1B3A24", label: "#2F5A32", secondary: "#3F5A4C" },
    second: { background: "#F9D7C9", text: "#2B2A33", label: "#8A3A1E", secondary: "#5E4A44" },
    soft: { background: "#EFE9FF", text: "#2B2A33", label: "#5A3FA6", secondary: "#57506E" },
    loud: { background: "#F48FB1", text: "#2B2A33", label: "#2B2A33", secondary: "#3D2A33" },
  },
};

const FONTS: Record<Look, { displayFont: string; textFont: string }> = {
  pop: {
    displayFont: '"Bricolage Grotesque", Heebo, sans-serif',
    textFont: '"DM Sans", Heebo, sans-serif',
  },
  mono: {
    displayFont: '"Space Grotesk", Heebo, sans-serif',
    textFont: '"IBM Plex Sans", Heebo, sans-serif',
  },
  soft: {
    displayFont: "Fraunces, Heebo, serif",
    textFont: '"Nunito Sans", Heebo, sans-serif',
  },
};

const GROUND_ORDER: GroundName[] = ["dark", "light", "signature", "second", "soft", "loud"];

export function parseHex(value: string): [number, number, number] | null {
  const hex = value.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ];
}

export function toHex(rgb: [number, number, number]): string {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb;
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function contrastRatio(a: string, b: string): number {
  const lighter = Math.max(relativeLuminance(a), relativeLuminance(b));
  const darker = Math.min(relativeLuminance(a), relativeLuminance(b));
  return (lighter + 0.05) / (darker + 0.05);
}

function mix(hex: string, toward: string, amount: number): string {
  const from = parseHex(hex);
  const to = parseHex(toward);
  if (!from || !to) return hex;
  return toHex([
    Math.round(from[0] + (to[0] - from[0]) * amount),
    Math.round(from[1] + (to[1] - from[1]) * amount),
    Math.round(from[2] + (to[2] - from[2]) * amount),
  ]);
}

export function readableOn(background: string): { text: string; label: string; secondary: string } {
  const dark = "#141414";
  const light = "#FFFDF8";
  const text = contrastRatio(background, dark) >= contrastRatio(background, light) ? dark : light;
  const label = text;
  const secondary = mix(text, background, 0.28);
  return { text, label, secondary };
}

export function ensureContrast(background: string, foreground: string, minimum: number): string {
  if (contrastRatio(background, foreground) >= minimum) return foreground;
  const toward = relativeLuminance(background) > 0.5 ? "#000000" : "#FFFFFF";
  let next = foreground;
  for (let step = 0; step < 12; step += 1) {
    next = mix(next, toward, 0.18);
    if (contrastRatio(background, next) >= minimum) return next;
  }
  return toward;
}

export function buildTheme(look: Look, brandColor: string): Theme {
  const palette = PALETTES[look];
  const fonts = FONTS[look];
  let contrastNote: string | null = null;
  const brand = parseHex(brandColor) ? brandColor : palette.signature.background;
  if (!parseHex(brandColor)) {
    contrastNote = "invalid";
  }

  const grounds = GROUND_ORDER.map((name) => {
    const base = palette[name];
    if (name !== "signature") {
      return { name, ...base };
    }
    const readable = readableOn(brand);
    const text = ensureContrast(brand, readable.text, 4.5);
    const label = ensureContrast(brand, readable.label, 4.5);
    const secondary = ensureContrast(brand, readable.secondary, 3);
    if (text !== readable.text || label !== readable.label) {
      contrastNote = contrastNote ?? "adjusted";
    }
    return {
      name,
      background: brand,
      text,
      label,
      secondary,
    };
  });

  return { look, ...fonts, grounds, contrastNote };
}

export function groundByName(theme: Theme, name: GroundName): Ground {
  return theme.grounds.find((ground) => ground.name === name) ?? theme.grounds[0]!;
}

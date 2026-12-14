/**
 * Design tokens (design-spec §2.1, §2.4): the one source of colour values. The website and app CSS declare the same
 * custom properties (`cssVariables`); `test/contrast.test.ts` checks every text pair in `textPairs` for WCAG AA.
 */

export type Theme = "light" | "dark";

export interface ColorTokens {
  paper: string;
  raised: string;
  ink: string;
  inkMuted: string;
  line: string;
  /** Brand colour as text (links, keyword highlight text). */
  accent: string;
  /** Brand colour as a fill (primary button, badges). */
  accentFill: string;
  /** Text on `accentFill`. */
  onAccent: string;
  /** Keyword `<mark>` background in the tester / checker (text on it is `ink`). */
  accentSoft: string;
  ok: string;
  okInk: string;
  held: string;
  heldInk: string;
  failInk: string;
  queued: string;
  /** Text on the status fills (`ok`, `held`). */
  onFill: string;
}

export const colors: Readonly<Record<Theme, Readonly<ColorTokens>>> = {
  light: {
    paper: "#FAF7F2",
    raised: "#FFFFFF",
    ink: "#141218",
    inkMuted: "#6B6672",
    line: "#E7E1D8",
    accent: "#A800B7",
    accentFill: "#A800B7",
    onAccent: "#FFFFFF",
    accentSoft: "#F5DDF7",
    ok: "#0F9B5F",
    okInk: "#0B7A4B",
    held: "#E8A317",
    heldInk: "#8A5A00",
    failInk: "#B42318",
    queued: "#D9D3CA",
    onFill: "#141218",
  },
  dark: {
    paper: "#0E0D12",
    raised: "#1A1820",
    ink: "#FAF7F2",
    inkMuted: "#A39FAA",
    line: "#2A2731",
    accent: "#EA7BF4",
    accentFill: "#A800B7",
    onAccent: "#FFFFFF",
    accentSoft: "#4A1D52",
    ok: "#3FD18C",
    okInk: "#3FD18C",
    held: "#F2B544",
    heldInk: "#F2B544",
    failInk: "#FF8A80",
    queued: "#3A3642",
    onFill: "#0E0D12",
  },
};

export type ColorToken = keyof ColorTokens;

/** Every text colour on every background it is used on: [text, background]. */
export const textPairs: readonly (readonly [ColorToken, ColorToken])[] = [
  ["ink", "paper"],
  ["ink", "raised"],
  ["ink", "accentSoft"],
  ["inkMuted", "paper"],
  ["inkMuted", "raised"],
  ["accent", "paper"],
  ["accent", "raised"],
  ["onAccent", "accentFill"],
  ["okInk", "paper"],
  ["okInk", "raised"],
  ["onFill", "ok"],
  ["heldInk", "paper"],
  ["heldInk", "raised"],
  ["onFill", "held"],
  ["failInk", "paper"],
  ["failInk", "raised"],
];

/** `inkMuted` -> `--ink-muted`. */
export const cssName = (token: ColorToken) => `--${token.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`;

/** Custom properties for one theme, e.g. `{ "--paper": "#FAF7F2", ... }`. */
export const cssVariables = (theme: Theme): Record<string, string> =>
  Object.fromEntries(Object.entries(colors[theme]).map(([token, value]) => [cssName(token as ColorToken), value]));

/** Motion tokens (§2.4); reduced motion sets every duration to `0.01ms`. */
export const motion = {
  easeOut: "cubic-bezier(.2,.8,.2,1)",
  easeInOut: "cubic-bezier(.65,0,.35,1)",
  easePop: "cubic-bezier(.3,1.4,.5,1)",
  durationFastMs: 160,
  durationBaseMs: 240,
  durationSlowMs: 480,
  durationTravelMs: 520,
} as const;

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG 2 relative luminance of `#RRGGBB`. */
export const luminance = (hex: string): number => {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`not a #RRGGBB colour: ${hex}`);
  const n = Number.parseInt(match[1] as string, 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};

/** WCAG 2 contrast ratio (1..21). */
export const contrastRatio = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

import { clampChroma, formatHex, oklch, parse, rgb, wcagContrast } from "culori";
import { RAMP_STEPS, type RampStep } from "./config";
import type { ColorValue } from "./types";

/** Target OKLCH lightness per step — perceptually even from near-white to deep. */
const LIGHTNESS: Record<RampStep, number> = {
  50: 0.975,
  100: 0.94,
  200: 0.885,
  300: 0.81,
  400: 0.72,
  500: 0.63,
  600: 0.55,
  700: 0.47,
  800: 0.39,
  900: 0.31,
};

/** Chroma relative to the source colour's chroma: soft at the ends, full in the middle. */
const CHROMA: Record<RampStep, number> = {
  50: 0.12,
  100: 0.25,
  200: 0.45,
  300: 0.68,
  400: 0.88,
  500: 1,
  600: 0.96,
  700: 0.86,
  800: 0.72,
  900: 0.58,
};

export type Ramp = Record<RampStep, string>;

export function isValidColor(input: string): boolean {
  return parse(input) !== undefined;
}

function toOklch(input: string) {
  const c = oklch(parse(input));
  if (!c) throw new Error(`Invalid color: ${input}`);
  return { l: c.l, c: c.c ?? 0, h: c.h ?? 0 };
}

function hexFromOklch(l: number, c: number, h: number): string {
  return formatHex(clampChroma({ mode: "oklch", l, c, h }, "oklch"));
}

/** The ramp step whose target lightness is closest to the colour's own lightness. */
export function anchorStep(input: string): RampStep {
  const { l } = toOklch(input);
  let best: RampStep = 500;
  for (const step of RAMP_STEPS) {
    if (Math.abs(LIGHTNESS[step] - l) < Math.abs(LIGHTNESS[best] - l)) best = step;
  }
  return best;
}

/**
 * Generate a 50–900 ramp from one colour. The input colour itself is placed,
 * unchanged, at the step closest to its lightness, so the user's brand colour
 * always appears exactly in the ramp.
 */
export function generateRamp(input: string): { ramp: Ramp; anchor: RampStep } {
  const src = toOklch(input);
  const anchor = anchorStep(input);
  // Normalise chroma so the anchor step reproduces the source chroma.
  const peak = src.c / CHROMA[anchor];
  const ramp = {} as Ramp;
  for (const step of RAMP_STEPS) {
    ramp[step] =
      step === anchor
        ? formatHex(parse(input))!
        : hexFromOklch(LIGHTNESS[step], peak * CHROMA[step], src.h);
  }
  return { ramp, anchor };
}

/** A neutral ramp carrying a hint of the accent hue (tint 0 = pure grey). */
export function generateNeutralRamp(accent: string, tint: number): Ramp {
  const { h } = toOklch(accent);
  const maxChroma = 0.03 * Math.min(Math.max(tint, 0), 1);
  const ramp = {} as Ramp;
  for (const step of RAMP_STEPS) {
    // Neutrals run a little lighter at the top and darker at the bottom than colour ramps.
    const l = step === 50 ? 0.985 : step === 900 ? 0.21 : LIGHTNESS[step];
    ramp[step] = hexFromOklch(l, maxChroma * (0.4 + 0.6 * CHROMA[step]), h);
  }
  return ramp;
}

export function contrast(a: string, b: string): number {
  return wcagContrast(a, b);
}

/** Pick whichever of the candidates reads best on the background. */
export function bestForeground(background: string, candidates: string[]): string {
  return candidates.reduce((best, c) =>
    contrast(c, background) > contrast(best, background) ? c : best,
  );
}

export type ContrastLevel = "AAA" | "AA" | "AA Large" | "Fail";

export function contrastLevel(ratio: number): ContrastLevel {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

export function toColorValue(input: string): ColorValue {
  const c = rgb(parse(input));
  if (!c) throw new Error(`Invalid color: ${input}`);
  const round = (n: number) => Math.round(n * 10000) / 10000;
  return {
    colorSpace: "srgb",
    components: [round(c.r), round(c.g), round(c.b)],
    hex: formatHex(c),
  };
}

/** Hue bands (OKLCH degrees) → everyday colour names, for labelling scales like "blue-500". */
const FAMILIES: Array<[max: number, name: string]> = [
  [18, "rose"], [42, "red"], [65, "orange"], [85, "amber"], [110, "yellow"], [135, "lime"],
  [155, "green"], [170, "emerald"], [190, "teal"], [220, "cyan"], [245, "sky"], [268, "blue"],
  [283, "indigo"], [298, "violet"], [315, "purple"], [335, "fuchsia"], [355, "pink"], [360, "rose"],
];

/** A friendly family name for a colour: "blue", "red", "grey"… */
export function colorFamilyName(input: string): string {
  const { c, h } = toOklch(input);
  if (c < 0.03) return "grey";
  const hue = ((h % 360) + 360) % 360;
  return FAMILIES.find(([max]) => hue < max)![1];
}

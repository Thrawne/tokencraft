import type { ShadowStyle } from "./config";
import type { ColorValue, ShadowLayer } from "./types";

export const SHADOW_STEPS = ["xs", "sm", "md", "lg", "xl"] as const;
export type ShadowStep = (typeof SHADOW_STEPS)[number];

/**
 * Two layers per step: a tight "contact" shadow and a soft ambient one, which reads more
 * natural than a single blur. [offsetY, blur, spread, alpha] at "soft" strength.
 */
const GEOMETRY: Record<ShadowStep, Array<[number, number, number, number]>> = {
  xs: [[1, 2, 0, 0.06]],
  sm: [[1, 3, 0, 0.08], [1, 2, -1, 0.06]],
  md: [[4, 8, -2, 0.08], [2, 4, -2, 0.05]],
  lg: [[12, 24, -4, 0.1], [4, 8, -2, 0.05]],
  xl: [[24, 48, -12, 0.18], [8, 16, -4, 0.06]],
};

const STRENGTH: Record<ShadowStyle, number> = { flat: 0, subtle: 0.6, soft: 1, bold: 1.7 };

/** The semantic shadow roles and the step each uses. */
export const SHADOW_ROLES: Record<string, ShadowStep> = {
  button: "xs",
  card: "sm",
  dropdown: "md",
  modal: "xl",
};

const px = (value: number) => ({ value, unit: "px" as const });

/** A colour with alpha, as a DTCG colour value (#rrggbbaa). */
export function withAlpha(color: ColorValue, alpha: number): ColorValue {
  const a = Math.max(0, Math.min(1, Math.round(alpha * 1000) / 1000));
  const aa = Math.round(a * 255).toString(16).padStart(2, "0");
  return { colorSpace: "srgb", components: color.components, alpha: a, hex: `${color.hex.slice(0, 7)}${aa}` };
}

/** Shadow layers for a step, tinted with `ink` (the darkest neutral, so it follows the neutral tint). */
export function shadowLayers(step: ShadowStep, style: ShadowStyle, ink: ColorValue): ShadowLayer[] {
  const k = STRENGTH[style];
  return GEOMETRY[step].map(([y, blur, spread, alpha]) => ({
    color: withAlpha(ink, Math.min(1, alpha * k)),
    offsetX: px(0),
    offsetY: px(y),
    blur: px(blur),
    spread: px(spread),
  }));
}

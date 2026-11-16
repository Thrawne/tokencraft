import type { SpacingConfig } from "./config";

/** Multipliers of the base unit used to generate a sequence (1, 2, 3 … then wider jumps). */
const MULTIPLIERS = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48];

/**
 * Generate the spacing scale in px, sorted ascending and de-duplicated.
 * Half-steps only appear for bases of 8 and up (so a 4pt system starts at 4, an 8pt one at 4).
 */
export function generateSpacing(config: SpacingConfig): number[] {
  const generated = MULTIPLIERS.filter((m) => m >= 1 || config.base >= 8)
    .map((m) => round(config.base * m))
    .filter((v) => v > 0 && v <= config.max);
  const removed = new Set(config.remove.map(round));
  const values = new Set<number>(generated.filter((v) => !removed.has(v)));
  for (const v of config.add) if (v > 0) values.add(round(v));
  return [...values].sort((a, b) => a - b);
}

/** Token name for a spacing value: its px value, e.g. 12 → "12", 2.5 → "2_5". */
export function spacingName(px: number): string {
  return String(px).replace(".", "_");
}

/** The step in the scale closest to a target, preferring the smaller on a tie. */
export function nearestStep(scale: number[], target: number): number {
  if (scale.length === 0) throw new Error("Spacing scale is empty");
  return scale.reduce((best, v) => (Math.abs(v - target) < Math.abs(best - target) ? v : best));
}

/** Grid unit that line-heights snap to: the base, or half of it for coarse bases. */
export function baselineGrid(config: SpacingConfig): number {
  return config.base >= 8 ? config.base / 2 : config.base;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

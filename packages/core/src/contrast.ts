import { clampChroma, formatHex, oklch, parse } from "culori";
import { applyMode, buildTokens, type ColorMode } from "./build";
import { contrast, contrastLevel, type ContrastLevel } from "./color";
import { STATE_NAMES, type StateName, type SystemConfig } from "./config";
import { resolveTree, type ResolvedToken } from "./resolve";
import type { ColorValue } from "./types";

export interface ContrastCheck {
  foreground: string;
  background: string;
  ratio: number;
  level: ContrastLevel;
  /** Minimum the pair should meet for its use. */
  required: number;
  passes: boolean;
}

const PAIRS: Array<[fg: string, bg: string, required: number]> = [
  ["foreground", "background", 4.5],
  ["muted-foreground", "background", 4.5],
  ["foreground", "surface", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["accent-text", "background", 4.5],
  ["accent-text", "accent-subtle", 4.5],
  ...STATE_NAMES.flatMap((s): Array<[string, string, number]> => [
    [`${s}-foreground`, s, 4.5],
    [`${s}-text`, `${s}-subtle`, 4.5],
  ]),
];

/** Check the semantic colour pairs the UI actually renders. Powers the live WCAG badges. */
export function contrastReport(resolved: Map<string, ResolvedToken>): ContrastCheck[] {
  const hex = (role: string) =>
    (resolved.get(`semantic.color.${role}`)?.value as ColorValue | undefined)?.hex;
  return PAIRS.flatMap(([fg, bg, required]) => {
    const a = hex(fg);
    const b = hex(bg);
    if (!a || !b) return [];
    const ratio = Math.round(contrast(a, b) * 100) / 100;
    return [{ foreground: fg, background: bg, ratio, level: contrastLevel(ratio), required, passes: ratio >= required }];
  });
}

/** The contrast report for a config in a colour mode (dark uses the generated dark values). */
export function contrastFor(config: SystemConfig, mode: ColorMode = "light"): ContrastCheck[] {
  return contrastReport(resolveTree(applyMode(buildTokens(config), mode)));
}

/**
 * "Fix all": applies the nearest passing colour to every accent/state whose text pair fails.
 * Returns the new config and what changed. Pairs built only from neutrals aren't touched.
 */
export function fixAllContrast(config: SystemConfig): { config: SystemConfig; changes: Array<{ role: "accent" | StateName; from: string; to: string }> } {
  let next = structuredClone(config);
  const changes: Array<{ role: "accent" | StateName; from: string; to: string }> = [];
  for (const role of ["accent", ...STATE_NAMES] as const) {
    const to = nearestPassingColor(next, role);
    if (!to) continue;
    const from = role === "accent" ? next.color.accent : next.color.states[role];
    next = structuredClone(next);
    if (role === "accent") next.color.accent = to;
    else next.color.states[role] = to;
    changes.push({ role, from, to });
  }
  return { config: next, changes };
}

/**
 * "Fix to AA": the colour closest to `role`'s current one whose text pair
 * (`<role>-foreground` on `<role>`) passes. Keeps hue and chroma and moves only
 * lightness, one small OKLCH step at a time, checking the real built system each time,
 * so overrides and the automatic foreground choice are taken into account.
 * Returns null when the pair already passes or no lightness fixes it (e.g. a pinned override).
 */
export function nearestPassingColor(config: SystemConfig, role: "accent" | StateName): string | null {
  const current = role === "accent" ? config.color.accent : config.color.states[role];
  const passes = (hex: string) => {
    const next = structuredClone(config);
    if (role === "accent") next.color.accent = hex;
    else next.color.states[role] = hex;
    const check = contrastReport(resolveTree(buildTokens(next))).find((c) => c.foreground === `${role}-foreground` && c.background === role);
    return check ? check.passes : true;
  };
  if (passes(current)) return null;
  const base = oklch(parse(current)!)!;
  const seen = new Set<string>([current.toLowerCase()]);
  for (let d = 0.005; d <= 0.6; d += 0.005) {
    for (const sign of [-1, 1]) {
      const l = (base.l ?? 0.5) + sign * d;
      if (l <= 0 || l >= 1) continue;
      const hex = formatHex(clampChroma({ mode: "oklch", l, c: base.c ?? 0, h: base.h }, "oklch"));
      if (seen.has(hex)) continue;
      seen.add(hex);
      if (passes(hex)) return hex;
    }
  }
  return null;
}

import { contrast, contrastLevel, type ContrastLevel } from "./color";
import { STATE_NAMES } from "./config";
import type { ResolvedToken } from "./resolve";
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

import type { ResolvedToken } from "./resolve";
import type { ColorValue, DimensionValue } from "./types";

const LAYER_PREFIX = /^(primitive|semantic|component)\./;

/**
 * CSS custom property name for a token path. Layer prefixes are dropped so names
 * read naturally: primitive.color.accent.500 → --color-accent-500,
 * semantic.radius.field → --radius-field, component.button.padding-x → --button-padding-x.
 */
export function cssVarName(path: string): string {
  return `--${path.replace(LAYER_PREFIX, "").replace(/^typography\./, "text.").replace(/\./g, "-")}`;
}

const isDimension = (v: unknown): v is DimensionValue =>
  typeof v === "object" && v !== null && "unit" in v && "value" in v;
const isColor = (v: unknown): v is ColorValue =>
  typeof v === "object" && v !== null && "hex" in v;

function familyCss(v: unknown): string {
  const list = Array.isArray(v) ? v : [v];
  return list
    .map((f) => (/^(serif|sans-serif|monospace|system-ui|cursive)$/.test(String(f)) ? f : `"${f}"`))
    .join(", ");
}

/** "0px 4px 8px -2px #0f172a14, …", or "none" when every layer is fully transparent. */
export function shadowCss(layers: unknown): string {
  const list = (Array.isArray(layers) ? layers : [layers]) as Array<Record<string, unknown>>;
  if (list.every((l) => isColor(l.color) && (l.color.alpha ?? 1) === 0)) return "none";
  const d = (x: unknown) => (isDimension(x) ? `${x.value}${x.unit}` : String(x));
  return list.map((l) => `${d(l.offsetX)} ${d(l.offsetY)} ${d(l.blur)} ${d(l.spread)} ${isColor(l.color) ? l.color.hex : String(l.color)}`).join(", ");
}

const isBezier = (v: unknown): v is number[] => Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === "number");
const bezierCss = (v: unknown) => (isBezier(v) ? `cubic-bezier(${v.join(", ")})` : String(v));
const durationCss = (v: unknown) => (isDimension(v) ? `${v.value}${v.unit}` : String(v));

/** "200ms cubic-bezier(…) 0ms": ready for `transition: opacity var(--transition-enter)`. */
export function transitionCss(v: unknown): string {
  const t = v as { duration?: unknown; timingFunction?: unknown; delay?: unknown };
  return `${durationCss(t.duration)} ${bezierCss(t.timingFunction)} ${durationCss(t.delay)}`;
}

export interface FluidSize {
  min: number;
  minScreen: number;
  maxScreen: number;
}

/** A token's fluid range, if it has one. */
export function fluidOf(token: ResolvedToken | undefined): FluidSize | undefined {
  const ext = token?.extensions?.["app.tokencraft"] as { fluid?: FluidSize } | undefined;
  return ext?.fluid;
}

const round = (n: number, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * clamp() that grows linearly from `min` at `minScreen` to `max` at `maxScreen`. The middle term
 * uses rem plus vw, so text still scales when the reader zooms or sets a larger default size.
 */
export function fluidCss(fluid: FluidSize, max: number, unit = "vw"): string {
  const slope = (max - fluid.min) / (fluid.maxScreen - fluid.minScreen);
  const intercept = fluid.min - slope * fluid.minScreen;
  return `clamp(${fluid.min}px, ${round(intercept / 16)}rem + ${round(slope * 100)}${unit}, ${max}px)`;
}

export function cssValue(token: ResolvedToken): string {
  const v = token.value;
  if (token.type === "shadow") return shadowCss(v);
  if (token.type === "transition") return transitionCss(v);
  if (token.type === "cubicBezier") return bezierCss(v);
  const fluid = fluidOf(token);
  if (fluid && isDimension(v)) return fluidCss(fluid, v.value);
  if (isColor(v)) return v.hex;
  if (isDimension(v)) return `${v.value}${v.unit}`;
  if (token.type === "fontFamily") return familyCss(v);
  return String(v);
}

/** Flatten resolved tokens to CSS custom properties. Typography composites expand to one var per field. */
export function toCssVariables(resolved: Map<string, ResolvedToken>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const token of resolved.values()) {
    const name = cssVarName(token.path);
    if (token.type === "typography") {
      const t = token.value as Record<string, unknown>;
      out[`${name}-font-family`] = familyCss(t.fontFamily);
      // A fluid size token keeps its clamp() inside the text style too.
      const sizeRef = token.references.find((r) => r.includes(".font.size."));
      const fluid = fluidOf(sizeRef ? resolved.get(sizeRef) : undefined);
      out[`${name}-font-size`] = isDimension(t.fontSize)
        ? fluid
          ? fluidCss(fluid, t.fontSize.value)
          : `${t.fontSize.value}${t.fontSize.unit}`
        : String(t.fontSize);
      out[`${name}-font-weight`] = String(t.fontWeight);
      out[`${name}-line-height`] = String(t.lineHeight);
      out[`${name}-letter-spacing`] = isDimension(t.letterSpacing)
        ? `${t.letterSpacing.value}${t.letterSpacing.unit}`
        : String(t.letterSpacing);
      out[`${name}-font-style`] = String(t.fontStyle ?? "normal");
      continue;
    }
    if (name in out) throw new Error(`CSS variable collision: ${name} (${token.path})`);
    out[name] = cssValue(token);
  }
  return out;
}

/** Font families used by a system, for loading web fonts. */
export function usedFontFamilies(resolved: Map<string, ResolvedToken>): string[] {
  const families = new Set<string>();
  for (const t of resolved.values()) {
    if (t.type !== "fontFamily") continue;
    // Every named family in the stack: the font itself and any stand-in after it.
    const list = Array.isArray(t.value) ? t.value : [t.value];
    for (const f of list) if (typeof f === "string" && !/^(serif|sans-serif|monospace|system-ui|cursive)$/.test(f)) families.add(f);
  }
  return [...families];
}

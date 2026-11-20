import { genericFor } from "./standin";
import {
  generateNeutralRamp,
  generateRamp,
  bestForeground,
  toColorValue,
  type Ramp,
} from "./color";
import { BREAKPOINT_NAMES, DEFAULT_BREAKPOINTS, FLUID_MIN_SCREEN, RAMP_STEPS, STATE_NAMES, type RampStep, type StateName, type SystemConfig } from "./config";
import { baselineGrid, generateSpacing, nearestStep, spacingName } from "./spacing";
import { alias, type Token, type TokenGroup, type TypographyValue } from "./types";
import { generateTextStyles } from "./typography";
import { SHADOW_ROLES, SHADOW_STEPS, shadowLayers } from "./shadow";
import { DEFAULT_MOTION, DURATION_STEPS, EASING_NAMES, MOTION_ROLES, durationMs, easingCurve } from "./motion";

const px = (value: number) => ({ value, unit: "px" as const });

/** The "full" step that ends every scale (radius, spacing): 999px. */
export const FULL_STEP = 999;
/** Radius full: large enough to make any element a pill. */
export const RADIUS_FULL = FULL_STEP;
/** Spacing full: for "push to the far edge" gaps and max-size layout values. Never chosen by the nearest-step roles. */
export const SPACING_FULL = FULL_STEP;

/**
 * Concentric radii: outer radius = inner radius + padding.
 * Given a container's radius and its padding, the radius for whatever sits inside its corner.
 */
export function concentricRadius(outer: number, padding: number): number {
  return Math.max(0, Math.round((outer - padding) * 100) / 100);
}

/** Named spacing roles and the px they aim for; each resolves to the nearest step in the user's sequence. */
export const SPACING_ROLES = {
  "2xs": 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
  "4xl": 64,
} as const;
const P = "primitive";
const S = "semantic";

function rampGroup(ramp: Ramp, overrides: Record<string, string>, name: string, keep: (step: RampStep) => boolean): TokenGroup {
  const group: TokenGroup = { $type: "color" };
  for (const step of RAMP_STEPS) {
    if (!keep(step)) continue;
    group[String(step)] = { $value: toColorValue(overrides[`${name}.${step}`] ?? ramp[step]) };
  }
  return group;
}

/**
 * Build the full DTCG token tree from the user's atoms.
 * Layers: primitive (raw scales) → semantic (roles) → component (derived parts).
 * Semantic and component tokens are aliases, so editing an atom flows everywhere.
 */
export function buildTokens(config: SystemConfig): TokenGroup {
  const { color, spacing, radius, typography } = config;

  // ── Primitive: colour ──────────────────────────────────────────────
  const accent = generateRamp(color.accent);
  const neutral = generateNeutralRamp(color.accent, color.neutralTint);
  const states = Object.fromEntries(
    STATE_NAMES.map((s) => [s, generateRamp(color.states[s])]),
  ) as Record<(typeof STATE_NAMES)[number], { ramp: Ramp; anchor: RampStep }>;

  const effective = (name: string, ramp: Ramp, step: RampStep) =>
    color.overrides[`${name}.${step}`] ?? ramp[step];

  // Removed steps (never a scale's anchor — that step IS the user's colour).
  const anchors: Record<string, RampStep | undefined> = { accent: accent.anchor };
  for (const s of STATE_NAMES) anchors[s] = states[s].anchor;
  const removed = new Set((color.removed ?? []).filter((k) => {
    const [name, step] = k.split(".");
    return anchors[name!] !== Number(step);
  }));
  const keep = (name: string) => (step: RampStep) => !removed.has(`${name}.${step}`);
  /**
   * The step to use for a role: the preferred one, or the nearest that wasn't removed.
   * Light roles (< 500) look lighter first so tints stay tints; dark roles look darker
   * first so text keeps its contrast.
   */
  const stepFor = (name: string, preferred: RampStep): RampStep => {
    if (!removed.has(`${name}.${preferred}`)) return preferred;
    const i = RAMP_STEPS.indexOf(preferred);
    for (let d = 1; d < RAMP_STEPS.length; d++) {
      for (const j of preferred < 500 ? [i - d, i + d] : [i + d, i - d]) {
        const step = RAMP_STEPS[j];
        if (step !== undefined && !removed.has(`${name}.${step}`)) return step;
      }
    }
    return preferred;
  };

  const primitiveColor: TokenGroup = {
    $type: "color",
    white: { $value: toColorValue("#ffffff") },
    black: { $value: toColorValue("#000000") },
    accent: rampGroup(accent.ramp, color.overrides, "accent", keep("accent")),
    neutral: rampGroup(neutral, color.overrides, "neutral", keep("neutral")),
  };
  for (const s of STATE_NAMES) primitiveColor[s] = rampGroup(states[s].ramp, color.overrides, s, keep(s));

  // ── Primitive: spacing / radius ────────────────────────────────────
  const scale = generateSpacing(spacing);
  const primitiveSpacing: TokenGroup = { $type: "dimension", "0": { $value: px(0) } };
  for (const v of scale) primitiveSpacing[spacingName(v)] = { $value: px(v) };
  // Fixed last step; kept out of `scale` so roles and component padding never snap to it.
  primitiveSpacing.full = { $value: px(SPACING_FULL), $description: "Full: always the last step." };
  const sp = (target: number) => alias(`${P}.spacing.${spacingName(nearestStep(scale, target))}`);

  const primitiveRadius: TokenGroup = {
    $type: "dimension",
    none: { $value: px(0) },
    sm: { $value: px(radius.sm) },
    md: { $value: px(radius.md) },
    lg: { $value: px(radius.lg) },
    full: { $value: px(RADIUS_FULL), $description: "Pills, badges, avatars." },
  };

  // ── Primitive: font ────────────────────────────────────────────────
  const styles = generateTextStyles(typography, baselineGrid(spacing));
  const weightName = (w: number) =>
    (Object.entries(typography.weights).find(([, v]) => v === w)?.[0] ?? String(w));
  const fontWeights: TokenGroup = { $type: "fontWeight" };
  for (const [name, w] of Object.entries(typography.weights)) fontWeights[name] = { $value: w };
  for (const st of styles) {
    if (!(weightName(st.fontWeight) in fontWeights)) fontWeights[String(st.fontWeight)] = { $value: st.fontWeight };
  }
  // Breakpoints come first: fluid sizes reach their full size at xl.
  const breakpoints = { ...DEFAULT_BREAKPOINTS, ...config.breakpoints };
  const fontSizes: TokenGroup = { $type: "dimension" };
  for (const st of styles) {
    const token: Token = { $value: px(st.fontSize) };
    if (st.minFontSize !== undefined) {
      token.$description = `Fluid: ${st.minFontSize}px at ${FLUID_MIN_SCREEN}px wide, growing to ${st.fontSize}px at ${breakpoints.xl}px.`;
      token.$extensions = { "app.tokencraft": { fluid: { min: st.minFontSize, minScreen: FLUID_MIN_SCREEN, maxScreen: breakpoints.xl } } };
    }
    fontSizes[st.name] = token;
  }

  const primitiveFont: TokenGroup = {
    family: {
      $type: "fontFamily",
      heading: { $value: familyStack(typography, typography.headingFamily) },
      body: { $value: familyStack(typography, typography.bodyFamily) },
    },
    weight: fontWeights,
    size: fontSizes,
  };

  // ── Semantic: colour roles ─────────────────────────────────────────
  const c = (path: string) => {
    const [name, step] = path.split(".");
    return alias(`${P}.color.${step && /^\d+$/.test(step) ? `${name}.${stepFor(name!, Number(step) as RampStep)}` : path}`);
  };
  const accentHex = effective("accent", accent.ramp, accent.anchor);
  const onColor = (bg: string, role: "accent" | StateName) => {
    const pref = config.color.textOn?.[role] ?? "auto";
    if (pref === "white") return c("white");
    if (pref === "dark") return c("neutral.900");
    return bestForeground(bg, ["#ffffff", neutral[900]]) === "#ffffff" ? c("white") : c("neutral.900");
  };

  const semanticColor: TokenGroup = {
    $type: "color",
    background: { $value: c("white") },
    surface: { $value: c("neutral.50") },
    foreground: { $value: c("neutral.900") },
    "muted-foreground": { $value: c("neutral.600") },
    border: { $value: c("neutral.200") },
    input: { $value: c("neutral.300") },
    ring: { $value: c(`accent.${accent.anchor}`) },
    accent: { $value: c(`accent.${accent.anchor}`) },
    "accent-foreground": { $value: onColor(accentHex, "accent") },
    "accent-subtle": { $value: c("accent.100") },
    "accent-text": { $value: c("accent.700") },
  };
  for (const s of STATE_NAMES) {
    const anchor = states[s].anchor;
    semanticColor[s] = { $value: c(`${s}.${anchor}`) };
    semanticColor[`${s}-foreground`] = { $value: onColor(effective(s, states[s].ramp, anchor), s) };
    semanticColor[`${s}-subtle`] = { $value: c(`${s}.100`) };
    semanticColor[`${s}-text`] = { $value: c(`${s}.700`) };
  }

  // ── Dark mode: every semantic colour also gets a dark value, built from the same scales.
  // Roles that sit on the brand colour (accent, its foreground, ring) keep their light value.
  const dark: Record<string, string> = {
    background: "neutral.900",
    surface: "neutral.800",
    foreground: "neutral.50",
    "muted-foreground": "neutral.300",
    border: "neutral.700",
    input: "neutral.600",
    "accent-subtle": "accent.800",
    "accent-text": "accent.300",
  };
  for (const s of STATE_NAMES) {
    dark[`${s}-subtle`] = `${s}.800`;
    dark[`${s}-text`] = `${s}.300`;
  }
  for (const [role, path] of Object.entries(dark)) {
    const token = semanticColor[role] as Token | undefined;
    if (token) token.$extensions = { "app.tokencraft": { modes: { dark: c(path) } } };
  }

  // ── Semantic: spacing roles (always exist, whatever the sequence) ──
  const semanticSpacing: TokenGroup = { $type: "dimension" };
  for (const [name, target] of Object.entries(SPACING_ROLES)) semanticSpacing[name] = { $value: sp(target) };

  // ── Semantic: radius roles ─────────────────────────────────────────
  const r = (name: string) => alias(`${P}.radius.${name}`);
  const semanticRadius: TokenGroup = {
    $type: "dimension",
    field: { $value: r("md") },
    button: { $value: r("md") },
    card: { $value: r("md") },
    badge: { $value: r("full") },
    modal: { $value: r("lg") },
    tooltip: { $value: r("sm") },
  };

  // ── Semantic: typography styles ────────────────────────────────────
  const f = (path: string) => alias(`${P}.font.${path}`);
  const semanticType: TokenGroup = { $type: "typography" };
  for (const st of styles) {
    const value: TypographyValue = {
      fontFamily: f(st.role === "heading" ? "family.heading" : "family.body"),
      fontSize: f(`size.${st.name}`),
      fontWeight: f(`weight.${weightName(st.fontWeight)}`),
      lineHeight: Math.round((st.lineHeight / st.fontSize) * 10000) / 10000,
      letterSpacing: px(st.letterSpacing),
    };
    semanticType[st.name] = {
      $value: value,
      $extensions: { "app.tokencraft": { lineHeightPx: st.lineHeight } },
    } satisfies Token;
  }
  const base = styles.find((s) => s.name === "body-md");
  if (base && typography.emphasis) {
    const baseValue = (semanticType["body-md"] as Token).$value as TypographyValue;
    semanticType["body-md-bold"] = { $value: { ...baseValue, fontWeight: f("weight.bold") } };
    semanticType["body-md-italic"] = { $value: { ...baseValue, fontStyle: "italic" } };
  }

  // Radius for content sitting in a container's corner: container radius − its padding.
  const nested = (outer: number, paddingTarget: number, part: string): Token => ({
    $type: "dimension",
    $value: px(concentricRadius(outer, nearestStep(scale, paddingTarget))),
    $description: `Concentric: ${part} radius − ${part} padding, so nested corners stay parallel.`,
  });

  // ── Shadows: five steps tinted with the darkest neutral, and roles on top ──
  const ink = toColorValue(effective("neutral", neutral, 900));
  const shadowStyle = config.shadow?.style ?? "soft";
  const primitiveShadow: TokenGroup = { $type: "shadow" };
  for (const step of SHADOW_STEPS) primitiveShadow[step] = { $value: shadowLayers(step, shadowStyle, ink) };
  const semanticShadow: TokenGroup = { $type: "shadow" };
  for (const [role, step] of Object.entries(SHADOW_ROLES)) semanticShadow[role] = { $value: alias(`${P}.shadow.${step}`) };

  // ── Motion: duration steps and curves, and transition roles that pair them ──
  const motion = config.motion ?? DEFAULT_MOTION;
  const primitiveDuration: TokenGroup = { $type: "duration" };
  for (const step of DURATION_STEPS) primitiveDuration[step] = { $value: { value: durationMs(step, motion), unit: "ms" } };
  const primitiveEasing: TokenGroup = { $type: "cubicBezier" };
  for (const name of EASING_NAMES) primitiveEasing[name] = { $value: easingCurve(name, motion) };
  const semanticTransition: TokenGroup = { $type: "transition" };
  for (const [role, m] of Object.entries(MOTION_ROLES)) {
    semanticTransition[role] = {
      $value: { duration: alias(`${P}.duration.${m.duration}`), delay: { value: 0, unit: "ms" }, timingFunction: alias(`${P}.easing.${m.easing}`) },
      $description: m.help,
    };
  }

  // ── Breakpoints: the minimum screen width each starts at ──
  const primitiveBreakpoint: TokenGroup = { $type: "dimension" };
  for (const name of BREAKPOINT_NAMES) primitiveBreakpoint[name] = { $value: px(breakpoints[name]) };

  // ── Component: derived parts (the "everything connects" layer) ─────
  const component: TokenGroup = {
    button: {
      "padding-x": { $type: "dimension", $value: sp(16) },
      "padding-y": { $type: "dimension", $value: sp(8) },
      gap: { $type: "dimension", $value: sp(8) },
      radius: { $type: "dimension", $value: alias(`${S}.radius.button`) },
      background: { $type: "color", $value: alias(`${S}.color.accent`) },
      foreground: { $type: "color", $value: alias(`${S}.color.accent-foreground`) },
    },
    input: {
      "padding-x": { $type: "dimension", $value: sp(12) },
      "padding-y": { $type: "dimension", $value: sp(8) },
      radius: { $type: "dimension", $value: alias(`${S}.radius.field`) },
      border: { $type: "color", $value: alias(`${S}.color.input`) },
    },
    card: {
      padding: { $type: "dimension", $value: sp(24) },
      gap: { $type: "dimension", $value: sp(16) },
      radius: { $type: "dimension", $value: alias(`${S}.radius.card`) },
      "inner-radius": nested(radius.md, 24, "card"),
      border: { $type: "color", $value: alias(`${S}.color.border`) },
      shadow: { $type: "shadow", $value: alias(`${S}.shadow.card`) },
    },
    modal: {
      padding: { $type: "dimension", $value: sp(24) },
      radius: { $type: "dimension", $value: alias(`${S}.radius.modal`) },
      "inner-radius": nested(radius.lg, 24, "modal"),
      shadow: { $type: "shadow", $value: alias(`${S}.shadow.modal`) },
    },
  };
  if (typography.link.enabled) {
    component.link = {
      color: { $type: "color", $value: alias(`${S}.color.accent-text`) },
      underline: { $type: "string", $value: typography.link.underline },
    };
  }

  return {
    $description: "Generated by TokenCraft",
    [P]: {
      color: primitiveColor,
      spacing: primitiveSpacing,
      radius: primitiveRadius,
      font: primitiveFont,
      shadow: primitiveShadow,
      duration: primitiveDuration,
      easing: primitiveEasing,
      breakpoint: primitiveBreakpoint,
    },
    [S]: {
      color: semanticColor,
      spacing: semanticSpacing,
      radius: semanticRadius,
      typography: semanticType,
      shadow: semanticShadow,
      transition: semanticTransition,
    },
    component,
  };
}

export type ColorMode = "light" | "dark";

/**
 * The token tree as seen in a colour mode: in "dark", every token that carries a dark value
 * (`$extensions["app.tokencraft"].modes.dark`) takes it. Aliases stay aliases, so the
 * component layer follows automatically.
 */
export function applyMode(tree: TokenGroup, mode: ColorMode): TokenGroup {
  if (mode === "light") return tree;
  const walk = (node: TokenGroup): TokenGroup => {
    const out: TokenGroup = {};
    for (const [k, child] of Object.entries(node)) {
      if (k.startsWith("$") || typeof child !== "object" || child === null) {
        out[k] = child as never;
        continue;
      }
      if ("$value" in child) {
        const ext = (child as Token).$extensions?.["app.tokencraft"] as { modes?: Record<string, unknown> } | undefined;
        const v = ext?.modes?.[mode];
        out[k] = (v === undefined ? child : { ...child, $value: v }) as never;
      } else out[k] = walk(child as TokenGroup) as never;
    }
    return out;
  };
  return walk(tree);
}

/** "Nike Futura ND", "Jost", sans-serif: the brand font, its Google stand-in if it has one, the generic. */
function familyStack(t: SystemConfig["typography"], family: string): string[] {
  const standIn = (t.localFonts ?? []).includes(family) ? t.fontStandIns?.[family] : undefined;
  return standIn ? [family, standIn, genericFor(standIn)] : [family, "sans-serif"];
}

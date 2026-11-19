import {
  BODY_STYLES,
  HEADING_STYLES,
  type TextStyleName,
  type TypographyConfig,
} from "./config";

/** Position of each style on the modular scale (exponent of the ratio). */
const SCALE_STEP: Record<TextStyleName, number> = {
  h1: 5,
  h2: 4,
  h3: 3,
  h4: 2,
  h5: 1,
  h6: 0.5,
  "body-lg": 0.5,
  "body-md": 0,
  "body-sm": -0.5,
  "body-xs": -1,
};

export interface TextStyleMetrics {
  name: TextStyleName;
  role: "heading" | "body";
  fontSize: number;
  fontWeight: number;
  /** In px, snapped to the baseline grid. */
  lineHeight: number;
  /** In px. */
  letterSpacing: number;
  /** Fluid headings only: the size at the smallest screen; `fontSize` is the size from the xl breakpoint up. */
  minFontSize?: number;
}

/** Round to the nearest even px — keeps sizes on a clean grid (12, 14, 16, 18 …). */
function evenPx(n: number): number {
  return Math.max(2, Math.round(n / 2) * 2);
}

/** Comfortable line-height ratio: 1.5 for body, tightening to ~1.15 for display sizes. */
function targetLineRatio(size: number): number {
  return Math.min(1.5, Math.max(1.15, 1.5 - (size - 16) * 0.012));
}

/** Snap line-height up to the baseline grid so text sits on the spacing rhythm. */
export function snapLineHeight(size: number, grid: number): number {
  const snapped = Math.round((size * targetLineRatio(size)) / grid) * grid;
  return Math.max(snapped, Math.ceil(size / grid) * grid);
}

/** Optical tracking: tighter for large text, slightly open for tiny text. */
export function letterSpacingFor(size: number): number {
  let em = 0;
  if (size >= 20) em = -Math.min(0.025, 0.005 + (size - 20) * 0.0007);
  else if (size <= 12) em = 0.01;
  return Math.round(em * size * 100) / 100;
}

export function generateTextStyles(config: TypographyConfig, grid: number): TextStyleMetrics[] {
  const names: TextStyleName[] = [
    ...(config.headings ? HEADING_STYLES : []),
    ...(config.body ? BODY_STYLES.map((s) => `body-${s}` as const) : []),
  ];
  return names.map((name) => {
    const role = name.startsWith("h") ? "heading" : "body";
    const o = config.overrides[name] ?? {};
    const fontSize = o.fontSize ?? evenPx(config.baseSize * config.scaleRatio ** SCALE_STEP[name]);
    // Fluid headings: the same step on the (smaller) mobile scale, so H1 shrinks most and H6 barely.
    const fluid = config.fluid?.enabled && role === "heading" ? config.fluid : undefined;
    const minFontSize = fluid
      ? Math.max(config.baseSize, evenPx(fontSize * (fluid.mobileRatio / config.scaleRatio) ** SCALE_STEP[name]))
      : undefined;
    const defaultWeight =
      role === "body" ? config.weights.regular : name === "h1" || name === "h2" ? config.weights.bold : config.weights.semibold;
    return {
      name,
      role,
      fontSize,
      fontWeight: o.fontWeight ?? defaultWeight,
      lineHeight:
        o.lineHeight === undefined
          ? snapLineHeight(fontSize, grid)
          : o.lineHeightUnit === "%"
            ? Math.round((fontSize * o.lineHeight) / 100 * 100) / 100
            : o.lineHeight,
      letterSpacing:
        o.letterSpacing === undefined
          ? letterSpacingFor(fontSize)
          : o.letterSpacingUnit === "%"
            ? Math.round((fontSize * o.letterSpacing) / 100 * 100) / 100
            : o.letterSpacing,
      ...(minFontSize !== undefined && minFontSize < fontSize ? { minFontSize } : {}),
    };
  });
}

/**
 * Figma text style name for a text style token, grouped so Figma's style picker shows
 * folders: "Heading/H1", "Body/Medium Bold". The TokenCraft Figma plugin uses the same map
 * (apps/figma-plugin/code.js, FIGMA_STYLE_NAMES); a test keeps the two in step.
 */
export const FIGMA_STYLE_NAMES: Record<string, string> = {
  h1: "Heading/H1",
  h2: "Heading/H2",
  h3: "Heading/H3",
  h4: "Heading/H4",
  h5: "Heading/H5",
  h6: "Heading/H6",
  "body-lg": "Body/Large",
  "body-md": "Body/Medium",
  "body-sm": "Body/Small",
  "body-xs": "Body/Extra small",
  "body-md-bold": "Body/Medium Bold",
  "body-md-italic": "Body/Medium Italic",
};

export function figmaStyleName(token: string): string {
  return FIGMA_STYLE_NAMES[token] ?? token;
}

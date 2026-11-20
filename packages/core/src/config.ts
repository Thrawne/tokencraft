/**
 * The user's inputs (atoms). Everything else in a design system is derived from this.
 * Kept small and serialisable: this is what gets saved, diffed and randomized.
 */

export const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
export type RampStep = (typeof RAMP_STEPS)[number];

export const STATE_NAMES = ["destructive", "warning", "info", "success"] as const;
export type StateName = (typeof STATE_NAMES)[number];

export interface SpacingConfig {
  /** Base unit in px: 4 for a 4pt system, 8 for 8pt, 3 for 3pt… */
  base: number;
  /** Largest generated step in px. */
  max: number;
  /** Extra steps the user added, e.g. 6 in a 4pt system. */
  add: number[];
  /** Generated steps the user removed. */
  remove: number[];
}

export interface RadiusConfig {
  sm: number;
  /** Main radius: text fields, cards, buttons. */
  md: number;
  lg: number;
}

export interface ColorConfig {
  accent: string;
  /** 0 = pure grey, 1 = strongly tinted toward the accent hue. */
  neutralTint: number;
  states: Record<StateName, string>;
  /** Per-step manual overrides, keyed like "accent.500" or "warning.100". */
  overrides: Record<string, string>;
  /**
   * Steps removed from a scale, keyed like "accent.900". Removed steps leave the exports;
   * roles that used one fall back to the nearest remaining step. Optional so systems
   * saved before this existed still load.
   */
  removed?: string[];
  /**
   * Text colour on the accent and each state colour. "auto" (the default) picks whichever
   * of white or neutral-900 contrasts more; "white" / "dark" force it, as brands often want.
   */
  textOn?: Partial<Record<"accent" | StateName, TextOnColor>>;
}

export type TextOnColor = "auto" | "white" | "dark";

export const BODY_STYLES = ["lg", "md", "sm", "xs"] as const;
export const HEADING_STYLES = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;
export type BodyStyle = (typeof BODY_STYLES)[number];
export type HeadingStyle = (typeof HEADING_STYLES)[number];
export type TextStyleName = HeadingStyle | `body-${BodyStyle}`;

export type MetricUnit = "px" | "%";

export interface TextStyleOverride {
  fontSize?: number;
  fontWeight?: number;
  /** In `lineHeightUnit` (default px). % is relative to font size, as in Figma. */
  lineHeight?: number;
  lineHeightUnit?: MetricUnit;
  /** In `letterSpacingUnit` (default px). % is relative to font size, as in Figma. */
  letterSpacing?: number;
  letterSpacingUnit?: MetricUnit;
}

export interface TypographyConfig {
  headingFamily: string;
  bodyFamily: string;
  /** Body md size in px. */
  baseSize: number;
  /** Modular scale ratio, e.g. 1.25 (major third). */
  scaleRatio: number;
  weights: { regular: number; medium: number; semibold: number; bold: number };
  headings: boolean;
  body: boolean;
  emphasis: boolean;
  link: { enabled: boolean; underline: "solid" | "dotted" };
  overrides: Partial<Record<TextStyleName, TextStyleOverride>>;
  /**
   * Families that don't come from Google Fonts: uploaded files or fonts installed on the
   * user's computer. They aren't fetched from Google, and the exports say to self-host them.
   */
  localFonts?: string[];
  /**
   * For each local font, the closest Google Font (Nike Futura ND → Jost). It comes second in
   * the font stack: people with the real font installed see it, everyone else sees the
   * stand-in rather than the browser default. Optional, so older systems load.
   */
  fontStandIns?: Record<string, string>;
  /**
   * Fluid headings: sizes shrink smoothly on small screens, from the desktop size down to
   * the size the mobile scale ratio gives at 360px wide. Optional so older systems load (off).
   */
  fluid?: FluidTypeConfig;
}

export interface FluidTypeConfig {
  enabled: boolean;
  /** The modular scale used at 360px wide; smaller than `scaleRatio`, so headings shrink. */
  mobileRatio: number;
}

/** The screen widths fluid sizes run between: the minimum at 360px, the full size from the xl breakpoint. */
export const FLUID_MIN_SCREEN = 360;

/** Free, open-source icon libraries (served by Iconify). `prefix` is the Iconify set id. */
export const ICON_LIBRARIES = [
  { id: "lucide", name: "Lucide", prefix: "lucide", license: "ISC", url: "https://lucide.dev" },
  { id: "phosphor", name: "Phosphor", prefix: "ph", license: "MIT", url: "https://phosphoricons.com" },
  { id: "tabler", name: "Tabler", prefix: "tabler", license: "MIT", url: "https://tabler.io/icons" },
  { id: "heroicons", name: "Heroicons", prefix: "heroicons", license: "MIT", url: "https://heroicons.com" },
  { id: "mingcute", name: "MingCute", prefix: "mingcute", license: "Apache 2.0", url: "https://www.mingcute.com" },
  { id: "material", name: "Material Symbols", prefix: "material-symbols", license: "Apache 2.0", url: "https://fonts.google.com/icons" },
  { id: "solar", name: "Solar", prefix: "solar", license: "CC BY 4.0", url: "https://www.figma.com/community/file/1166831539721848736" },
] as const;
export type IconLibraryId = (typeof ICON_LIBRARIES)[number]["id"];

export interface IconConfig {
  library: IconLibraryId;
}

export function iconLibrary(config: SystemConfig) {
  const id = config.icons?.library ?? "lucide";
  return ICON_LIBRARIES.find((l) => l.id === id) ?? ICON_LIBRARIES[0];
}

/** Shadow strength. "flat" keeps the tokens but makes them invisible ("none" in CSS). */
export type ShadowStyle = "flat" | "subtle" | "soft" | "bold";
export const SHADOW_STYLES: readonly ShadowStyle[] = ["flat", "subtle", "soft", "bold"];

export interface ShadowConfig {
  style: ShadowStyle;
}

/** How quickly things move: scales every duration. */
export type MotionSpeed = "snappy" | "default" | "relaxed";
/** "crisp" = strong custom curves (fast start, long settle); "gentle" = the standard Material-style curves. */
export type MotionEasing = "crisp" | "gentle";

export interface MotionConfig {
  speed: MotionSpeed;
  easing: MotionEasing;
}

export const BREAKPOINT_NAMES = ["sm", "md", "lg", "xl"] as const;
export type BreakpointName = (typeof BREAKPOINT_NAMES)[number];
/** Minimum screen width, in px, where each breakpoint starts. */
export type BreakpointConfig = Record<BreakpointName, number>;
export const DEFAULT_BREAKPOINTS: BreakpointConfig = { sm: 640, md: 768, lg: 1024, xl: 1280 };

/**
 * A brand: a second (third…) look that shares the system's structure. It has its own
 * colours, fonts and corner radius; spacing, the type scale, shadows, motion, breakpoints
 * and icons are shared by every brand.
 */
export interface Brand {
  id: string;
  name: string;
  color: Pick<ColorConfig, "accent" | "neutralTint" | "overrides" | "removed" | "textOn">;
  typography: Pick<TypographyConfig, "headingFamily" | "bodyFamily">;
  radius: RadiusConfig;
}

export interface SystemConfig {
  spacing: SpacingConfig;
  radius: RadiusConfig;
  color: ColorConfig;
  typography: TypographyConfig;
  /** Optional so systems saved before icons existed still load (they get Lucide). */
  icons?: IconConfig;
  /** Optional so older systems load; they get "soft". */
  shadow?: ShadowConfig;
  /** Optional so older systems load; they get the defaults. */
  motion?: MotionConfig;
  breakpoints?: BreakpointConfig;
  /** Extra brands. The system's own values are the main brand. */
  brands?: Brand[];
}

export const SPACING_PRESETS = {
  "3pt": { base: 3, max: 96 },
  "4pt": { base: 4, max: 128 },
  "8pt": { base: 8, max: 128 },
} as const;

export const SCALE_RATIOS = {
  "Minor second": 1.067,
  "Major second": 1.125,
  "Minor third": 1.2,
  "Major third": 1.25,
  "Perfect fourth": 1.333,
  "Augmented fourth": 1.414,
  "Perfect fifth": 1.5,
  "Golden ratio": 1.618,
} as const;

export const RADIUS_PRESETS = {
  sharp: { sm: 2, md: 4, lg: 6 },
  default: { sm: 4, md: 8, lg: 12 },
  round: { sm: 8, md: 12, lg: 20 },
} as const;

export function defaultConfig(): SystemConfig {
  return {
    spacing: { ...SPACING_PRESETS["4pt"], add: [], remove: [] },
    radius: { ...RADIUS_PRESETS.default },
    color: {
      accent: "#4f46e5",
      neutralTint: 0.3,
      states: {
        destructive: "#dc2626",
        warning: "#f59e0b",
        info: "#2563eb",
        success: "#16a34a",
      },
      overrides: {},
      removed: [],
    },
    typography: {
      headingFamily: "Inter",
      bodyFamily: "Inter",
      baseSize: 16,
      scaleRatio: SCALE_RATIOS["Major third"],
      weights: { regular: 400, medium: 500, semibold: 600, bold: 700 },
      headings: true,
      body: true,
      emphasis: true,
      link: { enabled: true, underline: "solid" },
      overrides: {},
      localFonts: [],
      fluid: { enabled: false, mobileRatio: SCALE_RATIOS["Minor third"] },
    },
    icons: { library: "lucide" },
    shadow: { style: "soft" },
    motion: { speed: "default", easing: "crisp" },
    breakpoints: { ...DEFAULT_BREAKPOINTS },
    brands: [],
  };
}

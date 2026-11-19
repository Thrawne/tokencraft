/**
 * W3C Design Tokens (DTCG 2025.10) shapes used by TokenCraft.
 * Keys starting with `$` are metadata; any other key is a child token or group.
 */

export type TokenType =
  | "color"
  | "dimension"
  | "fontFamily"
  | "fontWeight"
  | "number"
  | "typography"
  | "shadow"
  | "duration"
  | "cubicBezier"
  | "transition"
  | "string";

/** An alias reference such as "{primitive.spacing.8}". */
export type Alias = `{${string}}`;

export interface ColorValue {
  colorSpace: "srgb";
  /** r, g, b in 0–1 */
  components: [number, number, number];
  /** 0–1; omitted when opaque. */
  alpha?: number;
  /** #rrggbb, or #rrggbbaa when translucent. */
  hex: string;
}

/** One shadow layer (DTCG shadow). A shadow token's value is a list of layers. */
export interface ShadowLayer {
  color: ColorValue | Alias;
  offsetX: DimensionValue;
  offsetY: DimensionValue;
  blur: DimensionValue;
  spread: DimensionValue;
}

/** DTCG duration, e.g. { value: 200, unit: "ms" }. */
export interface DurationValue {
  value: number;
  unit: "ms" | "s";
}

/** DTCG cubicBezier: [x1, y1, x2, y2]. */
export type CubicBezierValue = [number, number, number, number];

/** DTCG transition composite. */
export interface TransitionValue {
  duration: DurationValue | Alias;
  delay: DurationValue | Alias;
  timingFunction: CubicBezierValue | Alias;
}

export interface DimensionValue {
  value: number;
  unit: "px" | "rem";
}

export interface TypographyValue {
  fontFamily: string | string[] | Alias;
  fontSize: DimensionValue | Alias;
  fontWeight: number | Alias;
  /** Unitless multiplier of fontSize, per the DTCG spec. */
  lineHeight: number | Alias;
  letterSpacing: DimensionValue | Alias;
  /** TokenCraft extension: "normal" | "italic". */
  fontStyle?: "normal" | "italic";
}

export type TokenValue =
  | ColorValue
  | DimensionValue
  | TypographyValue
  | ShadowLayer[]
  | DurationValue
  | CubicBezierValue
  | TransitionValue
  | string
  | string[]
  | number
  | Alias;

export interface Token {
  $type?: TokenType;
  $value: TokenValue;
  $description?: string;
  $extensions?: Record<string, unknown>;
}

export interface TokenGroup {
  $type?: TokenType;
  $description?: string;
  $extensions?: Record<string, unknown>;
  [key: string]: TokenNode | TokenType | string | Record<string, unknown> | undefined;
}

export type TokenNode = Token | TokenGroup;

export function isToken(node: unknown): node is Token {
  return typeof node === "object" && node !== null && "$value" in node;
}

export function isAlias(value: unknown): value is Alias {
  return typeof value === "string" && /^\{[^{}]+\}$/.test(value);
}

export function alias(path: string): Alias {
  return `{${path}}`;
}

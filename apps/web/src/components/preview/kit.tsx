"use client";

/*
 * Template kit. Every value comes from the user's system variables, so the
 * templates repaint the moment a token changes. Nothing here may use chrome tokens.
 *
 * Faux-UI rules (stageshow): real words only where the eye lands; quiet skeleton
 * bars everywhere else. Skeletons are tokens too (neutral fill, full radius, spacing rhythm).
 */

import type { CSSProperties, ReactNode } from "react";

export const v = (name: string) => `var(--${name})`;

type TextName =
  | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  | "body-lg" | "body-md" | "body-sm" | "body-xs"
  | "body-md-bold" | "body-md-italic";

/** Fallback when a style is switched off: headings fall back to body-lg, body to body-md. */
const FALLBACK: Record<string, string> = {
  h1: "body-lg", h2: "body-lg", h3: "body-lg", h4: "body-md", h5: "body-md", h6: "body-md",
  "body-lg": "body-md", "body-sm": "body-md", "body-xs": "body-md",
  "body-md-bold": "body-md", "body-md-italic": "body-md",
};

export function text(name: TextName): CSSProperties {
  const p = `text-${name}`;
  const f = `text-${FALLBACK[name] ?? "body-md"}`;
  const prop = (k: string) => `var(--${p}-${k}, var(--${f}-${k}, inherit))`;
  return {
    fontFamily: prop("font-family"),
    fontSize: prop("font-size"),
    fontWeight: prop("font-weight") as CSSProperties["fontWeight"],
    lineHeight: prop("line-height"),
    letterSpacing: prop("letter-spacing"),
    fontStyle: prop("font-style") as CSSProperties["fontStyle"],
    margin: 0,
  };
}

export const muted: CSSProperties = { color: v("color-muted-foreground") };

/** A skeleton bar: stands in for copy the template doesn't need to spell out. */
export function Skel({
  w,
  h = 8,
  tone = "light",
  style,
}: {
  w: number | string;
  h?: number;
  tone?: "light" | "mid" | "onAccent";
  style?: CSSProperties;
}) {
  const bg =
    tone === "onAccent"
      ? "color-mix(in srgb, var(--color-accent-foreground) 28%, transparent)"
      : tone === "mid"
        ? v("color-neutral-200")
        : v("color-neutral-100");
  return <span aria-hidden style={{ display: "block", width: w, height: h, borderRadius: v("radius-full"), background: bg, flexShrink: 0, ...style }} />;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  style,
  onClick,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  style?: CSSProperties;
  onClick?: () => void;
}) {
  const base: CSSProperties = {
    ...text(size === "sm" ? "body-xs" : "body-sm"),
    fontWeight: v("font-weight-medium") as CSSProperties["fontWeight"],
    display: "inline-flex",
    alignItems: "center",
    gap: v("button-gap"),
    borderRadius: v("button-radius"),
    padding: size === "sm" ? `${v("spacing-xs")} ${v("spacing-md")}` : `${v("button-padding-y")} ${v("button-padding-x")}`,
    border: "1px solid transparent",
    whiteSpace: "nowrap",
    cursor: onClick ? "pointer" : "default",
  };
  const look: CSSProperties =
    variant === "primary"
      ? { background: v("button-background"), color: v("button-foreground") }
      : variant === "secondary"
        ? { background: v("color-background"), color: v("color-foreground"), borderColor: v("color-border") }
        : { background: "transparent", color: v("color-muted-foreground") };
  return (
    <span className="tc-sys-press" role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} style={{ ...base, ...look, ...style }}>
      {children}
    </span>
  );
}

export function Card({ children, style, inset = true }: { children: ReactNode; style?: CSSProperties; inset?: boolean }) {
  return (
    <div
      style={{
        background: v("color-background"),
        border: `1px solid ${v("card-border")}`,
        borderRadius: v("card-radius"),
        boxShadow: v("card-shadow"),
        padding: inset ? v("card-padding") : 0,
        display: "flex",
        flexDirection: "column",
        gap: v("card-gap"),
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export type State = "success" | "warning" | "info" | "destructive";

export function Badge({ state, children }: { state: State | "neutral"; children: ReactNode }) {
  const neutral = state === "neutral";
  return (
    <span
      style={{
        ...text("body-xs"),
        display: "inline-flex",
        alignItems: "center",
        gap: v("spacing-xs"),
        padding: `2px ${v("spacing-sm")}`,
        borderRadius: v("radius-badge"),
        background: neutral ? v("color-neutral-100") : v(`color-${state}-subtle`),
        color: neutral ? v("color-muted-foreground") : v(`color-${state}-text`),
        whiteSpace: "nowrap",
      }}
    >
      <span aria-hidden style={{ width: 6, height: 6, borderRadius: v("radius-full"), background: neutral ? v("color-neutral-400") : v(`color-${state}`) }} />
      {children}
    </span>
  );
}

export function Avatar({ name, size = 24, step = 200 }: { name: string; size?: number; step?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: v("radius-full"),
        background: v(`color-accent-${step}`),
        color: step >= 500 ? v("color-accent-foreground") : v("color-accent-text"),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: v("text-body-xs-font-family"),
        fontSize: size * 0.42,
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {name.slice(0, 1)}
    </span>
  );
}

/** Abstract brand mark built from the accent — not a letter in a square. */
export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ flexShrink: 0 }}>
      <circle cx="10" cy="10" r="9" fill="var(--color-accent)" />
      <circle cx="13.5" cy="10" r="5.5" fill="var(--color-accent-300)" />
      <circle cx="13.5" cy="10" r="2.5" fill="var(--color-background)" />
    </svg>
  );
}

/** Smooth area chart drawn in the accent ramp. */
export function AreaChart({ points, height = 96, id }: { points: number[]; height?: number; id: string }) {
  const w = 300;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, height - 6 - ((p - min) / (max - min || 1)) * (height - 16)] as const);
  const line = xy.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = xy[i - 1]!;
    const cx = (px + x) / 2;
    return `${d} C${cx},${py} ${cx},${y} ${x},${y}`;
  }, "");
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: "100%", height, display: "block" }} aria-hidden>
      <defs>
        <linearGradient id={`g-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#g-${id})`} />
      <path d={line} fill="none" stroke="var(--color-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Fades content into the canvas at its foot instead of cutting it. */
export const fadeFoot = (start = 70): CSSProperties => ({
  WebkitMaskImage: `linear-gradient(to bottom, black ${start}%, transparent)`,
  maskImage: `linear-gradient(to bottom, black ${start}%, transparent)`,
});

"use client";

import {
  RAMP_STEPS,
  STATE_NAMES,
  applyMode,
  buildTokens,
  contrastReport,
  resolveTree,
  toCssVariables,
  usedFontFamilies,
  type ContrastCheck,
  type ResolvedToken,
  type SystemConfig,
} from "@tokencraft/core";
import { useEffect, useMemo, useRef } from "react";
import { useBuilder } from "./store";

export interface SystemView {
  resolved: Map<string, ResolvedToken>;
  vars: Record<string, string>;
  contrast: ContrastCheck[];
  /** The generated dark mode: its CSS variables and contrast checks. */
  darkVars: Record<string, string>;
  darkContrast: ContrastCheck[];
  fonts: string[];
}

/**
 * Preview only: templates also reference raw scale steps (skeleton bars on neutral-100,
 * tints on accent-50…). In dark preview, flip each scale (50↔900, 100↔800…) so those read
 * as dark surfaces too. Exports never do this: scales don't change between modes.
 */
export function flipScalesForDark(vars: Record<string, string>): Record<string, string> {
  const out = { ...vars };
  for (const name of ["accent", "neutral", ...STATE_NAMES]) {
    RAMP_STEPS.forEach((step, i) => {
      const mirror = RAMP_STEPS[RAMP_STEPS.length - 1 - i]!;
      const v = vars[`--color-${name}-${mirror}`];
      if (v) out[`--color-${name}-${step}`] = v;
    });
  }
  return out;
}

/**
 * Preview only: removed scale steps are left out of the tokens, but the canvas templates
 * reference some steps directly, so point each missing step at its nearest remaining one.
 */
function withRemovedStepsFilled(vars: Record<string, string>): Record<string, string> {
  // Fluid sizes follow the canvas width, not the window: vw → cqi (the canvas frame is a size container).
  const out = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, v.startsWith("clamp(") ? v.replace(/vw\b/g, "cqi") : v]));
  for (const name of ["accent", "neutral", ...STATE_NAMES]) {
    const present = RAMP_STEPS.filter((st) => `--color-${name}-${st}` in vars);
    if (present.length === RAMP_STEPS.length || present.length === 0) continue;
    for (const st of RAMP_STEPS) {
      if (present.includes(st)) continue;
      const nearest = present.reduce((a, b) => (Math.abs(b - st) < Math.abs(a - st) ? b : a));
      out[`--color-${name}-${st}`] = vars[`--color-${name}-${nearest}`]!;
    }
  }
  return out;
}

/** CSS variables for any config (used by previews outside the builder, e.g. onboarding). */
export function systemVars(config: SystemConfig): Record<string, string> {
  return withRemovedStepsFilled(toCssVariables(resolveTree(buildTokens(config))));
}

/** Build + resolve the current config. Keeps the last good result if an edit is mid-way invalid. */
export function useSystem(): SystemView {
  const config = useBuilder((s) => s.config);
  const last = useRef<SystemView | null>(null);
  return useMemo(() => {
    try {
      const tree = buildTokens(config);
      const resolved = resolveTree(tree);
      const darkResolved = resolveTree(applyMode(tree, "dark"));
      last.current = {
        resolved,
        vars: withRemovedStepsFilled(toCssVariables(resolved)),
        contrast: contrastReport(resolved),
        darkVars: withRemovedStepsFilled(toCssVariables(darkResolved)),
        darkContrast: contrastReport(darkResolved),
        fonts: usedFontFamilies(resolved),
      };
    } catch (err) {
      if (!last.current) throw err;
    }
    return last.current!;
  }, [config]);
}

/** Inject Google Fonts stylesheets for the families in use (all weights via the wght axis). Local fonts are skipped. */
export function useGoogleFonts(families: string[], local: string[] = []) {
  const key = `${families.join("|")}/${local.join("|")}`;
  useEffect(() => {
    for (const family of families) {
      if (local.includes(family)) continue;
      const id = `gf-${family.replace(/\s+/g, "-")}`;
      if (document.getElementById(id)) continue;
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      const name = encodeURIComponent(family).replace(/%20/g, "+");
      // Try the variable range first; Google falls back to the nearest static weights.
      link.href = `https://fonts.googleapis.com/css2?family=${name}:ital,wght@0,100..900;1,100..900&display=swap`;
      link.onerror = () => {
        link.href = `https://fonts.googleapis.com/css2?family=${name}:wght@400;500;600;700&display=swap`;
      };
      document.head.appendChild(link);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

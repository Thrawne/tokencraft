"use client";

import type { TypographyConfig } from "@tokencraft/core";
import { useEffect, useState } from "react";

const SAMPLE = "mmmmmmmmmmlliWQ@#0123 Aa";
const cache = new Map<string, boolean>();
let ctx: CanvasRenderingContext2D | null = null;

/**
 * Can this browser draw the family? True when it's installed on the computer or uploaded to
 * TokenCraft. Measured, not guessed: text set in the family next to a generic fallback is
 * compared with the fallback alone; any difference means the family is there.
 */
export function fontAvailable(family: string): boolean {
  const hit = cache.get(family);
  if (hit !== undefined) return hit;
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return false;
  const width = (font: string) => {
    ctx!.font = font;
    return ctx!.measureText(SAMPLE).width;
  };
  const found = (["monospace", "serif", "sans-serif"] as const).some((g) => width(`72px "${family}", ${g}`) !== width(`72px ${g}`));
  // Only remember a yes: an uploaded font may still be loading.
  if (found) cache.set(family, true);
  return found;
}

/** The family's state here, rechecked as fonts finish loading. null until measured. */
export function useFontAvailable(family: string): boolean | null {
  const [state, setState] = useState<{ family: string; ok: boolean } | null>(null);
  useEffect(() => {
    let live = true;
    const check = () => live && setState({ family, ok: fontAvailable(family) });
    const t = window.setTimeout(check, 0);
    document.fonts?.addEventListener("loadingdone", check);
    return () => {
      live = false;
      window.clearTimeout(t);
      document.fonts?.removeEventListener("loadingdone", check);
    };
  }, [family]);
  return state?.family === family ? state.ok : null;
}

/** The Google stand-in for a family that isn't on Google Fonts, if it has one. */
export function standInOf(t: Pick<TypographyConfig, "localFonts" | "fontStandIns">, family: string): string | undefined {
  return (t.localFonts ?? []).includes(family) ? t.fontStandIns?.[family] : undefined;
}

/** A CSS font stack for app UI that previews a family: the font, its stand-in, the app's sans. */
export function previewStack(t: Pick<TypographyConfig, "localFonts" | "fontStandIns">, family: string): string {
  const s = standInOf(t, family);
  return `"${family}", ${s ? `"${s}", ` : ""}var(--font-sans)`;
}

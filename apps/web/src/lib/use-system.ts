"use client";

import {
  buildTokens,
  contrastReport,
  resolveTree,
  toCssVariables,
  usedFontFamilies,
  type ContrastCheck,
  type ResolvedToken,
} from "@tokencraft/core";
import { useEffect, useMemo, useRef } from "react";
import { useBuilder } from "./store";

export interface SystemView {
  resolved: Map<string, ResolvedToken>;
  vars: Record<string, string>;
  contrast: ContrastCheck[];
  fonts: string[];
}

/** Build + resolve the current config. Keeps the last good result if an edit is mid-way invalid. */
export function useSystem(): SystemView {
  const config = useBuilder((s) => s.config);
  const last = useRef<SystemView | null>(null);
  return useMemo(() => {
    try {
      const resolved = resolveTree(buildTokens(config));
      last.current = {
        resolved,
        vars: toCssVariables(resolved),
        contrast: contrastReport(resolved),
        fonts: usedFontFamilies(resolved),
      };
    } catch (err) {
      if (!last.current) throw err;
    }
    return last.current!;
  }, [config]);
}

/** Inject Google Fonts stylesheets for the families in use (all weights via the wght axis). */
export function useGoogleFonts(families: string[]) {
  const key = families.join("|");
  useEffect(() => {
    for (const family of families) {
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

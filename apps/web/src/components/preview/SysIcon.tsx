"use client";

/*
 * Icons in the templates follow the system's icon library. Lucide (the default) is bundled;
 * the others come from the Iconify API (only icon names are sent), cached per library.
 * The library "none" draws a skeleton square, used by onboarding before an icon style is picked.
 */

import { ICON_LIBRARIES, ICON_NAMES, ICON_SET_NAMES, type IconLibraryId, type IconName } from "@tokencraft/core";
import {
  ArrowRight, BarChart3, Briefcase, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, CircleSlash,
  CircleUserRound, Copy, Handshake, Layers, MessageSquare, Minus, PanelLeft, Plus, Rocket, ScanSearch, Send, Star, Zap,
  type LucideIcon,
} from "lucide-react";
import { createContext, useContext, useEffect, useState, type CSSProperties } from "react";

export { ICON_NAMES, type IconName };

const LUCIDE: Record<IconName, LucideIcon> = {
  "arrow-right": ArrowRight, chart: BarChart3, check: Check, layers: Layers, zap: Zap, briefcase: Briefcase,
  user: CircleUserRound, message: MessageSquare, sidebar: PanelLeft, plus: Plus, rocket: Rocket, handshake: Handshake,
  scan: ScanSearch, "chevron-down": ChevronDown, "chevron-left": ChevronLeft, "chevron-right": ChevronRight,
  calendar: Calendar, copy: Copy, minus: Minus, send: Send, star: Star, circle: Circle, slash: CircleSlash,
};

type IconLibraryOrNone = IconLibraryId | "none";
interface Glyph { body: string; width: number; height: number }
type Set = Partial<Record<IconName, Glyph>>;

const cache = new Map<string, Promise<Set>>();

interface IconifyJSON {
  icons: Record<string, { body: string; width?: number; height?: number }>;
  aliases?: Record<string, { parent: string; width?: number; height?: number }>;
  width?: number;
  height?: number;
}

/** Fetch every template icon for a library in one request. */
export function loadIconSet(library: Exclude<IconLibraryId, "lucide">): Promise<Set> {
  const hit = cache.get(library);
  if (hit) return hit;
  const prefix = ICON_LIBRARIES.find((l) => l.id === library)!.prefix;
  const names = ICON_SET_NAMES[library];
  const p = fetch(`https://api.iconify.design/${prefix}.json?icons=${names.join(",")}`)
    .then((r) => (r.ok ? (r.json() as Promise<IconifyJSON>) : Promise.reject(new Error(String(r.status)))))
    .then((data) => {
      const out: Set = {};
      names.forEach((n, i) => {
        const alias = data.aliases?.[n];
        const icon = data.icons[n] ?? (alias ? data.icons[alias.parent] : undefined);
        if (!icon) return;
        out[ICON_NAMES[i]!] = {
          body: icon.body,
          width: alias?.width ?? icon.width ?? data.width ?? 16,
          height: alias?.height ?? icon.height ?? data.height ?? 16,
        };
      });
      return out;
    })
    .catch((err) => {
      cache.delete(library); // let a later render retry
      throw err;
    });
  cache.set(library, p);
  return p;
}

const IconLibraryContext = createContext<IconLibraryOrNone>("lucide");
export const IconLibraryProvider = IconLibraryContext.Provider;

function useIconSet(library: IconLibraryOrNone): Set | null {
  const [set, setSet] = useState<{ library: string; icons: Set } | null>(null);
  useEffect(() => {
    if (library === "lucide" || library === "none") return;
    let live = true;
    loadIconSet(library).then(
      (icons) => live && setSet({ library, icons }),
      () => live && setSet({ library, icons: {} }),
    );
    return () => {
      live = false;
    };
  }, [library]);
  return set?.library === library ? set.icons : null;
}

/** A template icon in the system's icon library. Sized and coloured like a Lucide icon. */
export function SysIcon({ name, size = 16, strokeWidth, style }: { name: IconName; size?: number; strokeWidth?: number; style?: CSSProperties }) {
  const library = useContext(IconLibraryContext);
  const set = useIconSet(library);
  const box: CSSProperties = { width: size, height: size, flexShrink: 0, display: "inline-block", ...style };

  if (library === "lucide") {
    const L = LUCIDE[name];
    return <L size={size} strokeWidth={strokeWidth} style={style} aria-hidden />;
  }
  const glyph = set?.[name];
  if (library === "none" || !glyph) {
    // Skeleton (onboarding) or still loading: hold the space with a quiet rounded square.
    return (
      <span
        aria-hidden
        style={{ ...box, borderRadius: Math.round(size / 4), background: library === "none" ? "color-mix(in srgb, currentColor 22%, transparent)" : "transparent" }}
      />
    );
  }
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${glyph.width} ${glyph.height}`}
      width={size}
      height={size}
      style={box}
      dangerouslySetInnerHTML={{ __html: glyph.body }}
    />
  );
}

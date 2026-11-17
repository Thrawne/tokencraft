"use client";

/*
 * Icons in the templates follow the system's icon library. Lucide (the default) is bundled;
 * the others come from the Iconify API (only icon names are sent), cached per library.
 * The library "none" draws a skeleton square, used by onboarding before an icon style is picked.
 */

import { ICON_LIBRARIES, type IconLibraryId } from "@tokencraft/core";
import {
  ArrowRight, BarChart3, Briefcase, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, CircleSlash,
  CircleUserRound, Copy, Handshake, Layers, MessageSquare, Minus, PanelLeft, Plus, Rocket, ScanSearch, Send, Star, Zap,
  type LucideIcon,
} from "lucide-react";
import { createContext, useContext, useEffect, useState, type CSSProperties } from "react";

export const ICON_NAMES = [
  "arrow-right", "chart", "check", "layers", "zap", "briefcase", "user", "message", "sidebar", "plus", "rocket",
  "handshake", "scan", "chevron-down", "chevron-left", "chevron-right", "calendar", "copy", "minus", "send", "star",
  "circle", "slash",
] as const;
export type IconName = (typeof ICON_NAMES)[number];

const LUCIDE: Record<IconName, LucideIcon> = {
  "arrow-right": ArrowRight, chart: BarChart3, check: Check, layers: Layers, zap: Zap, briefcase: Briefcase,
  user: CircleUserRound, message: MessageSquare, sidebar: PanelLeft, plus: Plus, rocket: Rocket, handshake: Handshake,
  scan: ScanSearch, "chevron-down": ChevronDown, "chevron-left": ChevronLeft, "chevron-right": ChevronRight,
  calendar: Calendar, copy: Copy, minus: Minus, send: Send, star: Star, circle: Circle, slash: CircleSlash,
};

/** Iconify names per library, in ICON_NAMES order. Each was checked against the Iconify API. */
const NAMES: Record<Exclude<IconLibraryId, "lucide">, string[]> = {
  phosphor: ["arrow-right", "chart-bar", "check", "stack", "lightning", "briefcase", "user-circle", "chat-circle", "sidebar-simple", "plus", "rocket", "handshake", "scan", "caret-down", "caret-left", "caret-right", "calendar-blank", "copy", "minus", "paper-plane-tilt", "star", "circle", "prohibit"],
  tabler: ["arrow-right", "chart-bar", "check", "stack-2", "bolt", "briefcase", "user-circle", "message", "layout-sidebar", "plus", "rocket", "heart-handshake", "scan", "chevron-down", "chevron-left", "chevron-right", "calendar", "copy", "minus", "send", "star", "circle", "ban"],
  heroicons: ["arrow-right", "chart-bar", "check", "square-3-stack-3d", "bolt", "briefcase", "user-circle", "chat-bubble-left", "view-columns", "plus", "rocket-launch", "hand-raised", "viewfinder-circle", "chevron-down", "chevron-left", "chevron-right", "calendar", "document-duplicate", "minus", "paper-airplane", "star", "stop-circle", "no-symbol"],
  mingcute: ["arrow-right-line", "chart-bar-line", "check-line", "layers-line", "flash-line", "briefcase-line", "user-3-line", "message-1-line", "layout-left-line", "add-line", "rocket-line", "hand-heart-line", "scan-line", "down-line", "left-line", "right-line", "calendar-line", "copy-2-line", "minimize-line", "send-plane-line", "star-line", "round-line", "forbid-circle-line"],
  material: ["arrow-forward-rounded", "bar-chart-rounded", "check-rounded", "layers-outline-rounded", "bolt-outline-rounded", "work-outline-rounded", "account-circle-outline", "chat-bubble-outline-rounded", "side-navigation-rounded", "add-rounded", "rocket-launch-outline-rounded", "handshake-outline-rounded", "document-scanner-outline-rounded", "keyboard-arrow-down-rounded", "chevron-left-rounded", "chevron-right-rounded", "calendar-today-outline-rounded", "content-copy-outline-rounded", "remove-rounded", "send-outline-rounded", "star-outline-rounded", "circle-outline", "block-rounded"],
  solar: ["arrow-right-linear", "chart-square-linear", "check-read-linear", "layers-linear", "bolt-linear", "case-linear", "user-circle-linear", "chat-round-linear", "sidebar-minimalistic-linear", "add-circle-linear", "rocket-linear", "hand-shake-linear", "scanner-linear", "alt-arrow-down-linear", "alt-arrow-left-linear", "alt-arrow-right-linear", "calendar-linear", "copy-linear", "minus-circle-linear", "plain-linear", "star-linear", "record-linear", "forbidden-circle-linear"],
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
  const names = NAMES[library];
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

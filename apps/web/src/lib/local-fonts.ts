"use client";

/*
 * Local fonts: files the user uploads (kept in IndexedDB and registered with FontFace on
 * every load) and fonts already installed on their computer (used by name; the browser
 * renders them directly). Neither is ever fetched from Google Fonts.
 */

import { useSyncExternalStore } from "react";
import { deleteFont, getFont, listFonts, putFont, type LocalFont, type LocalFontFile } from "./db";

export const FONT_FILE_TYPES = ".woff2,.woff,.ttf,.otf";

const WEIGHTS: Array<[RegExp, number]> = [
  [/(extra|ultra)light/, 200],
  [/thin|hairline/, 100],
  [/(semi|demi)bold/, 600],
  [/(extra|ultra)bold/, 800],
  [/light/, 300],
  [/medium/, 500],
  [/bold/, 700],
  [/black|heavy/, 900],
];

/** "Satoshi-BoldItalic.woff2" → { family: "Satoshi", weight: "700", style: "italic" }. */
export function parseFontFileName(fileName: string): { family: string; weight: string; style: "normal" | "italic" } {
  const base = fileName.replace(/\.(woff2?|ttf|otf)$/i, "");
  const cut = Math.max(base.lastIndexOf("-"), base.lastIndexOf("_"));
  const familyPart = cut > 0 ? base.slice(0, cut) : base;
  const stylePart = (cut > 0 ? base.slice(cut + 1) : "").toLowerCase();
  const italic = /italic|oblique/.test(stylePart);
  let weight = "400";
  if (/variable|^vf$|wght/.test(stylePart) || /\[wght/.test(base)) weight = "100 900";
  else for (const [re, w] of WEIGHTS) if (re.test(stylePart)) { weight = String(w); break; }
  const known = italic || weight !== "400" || /regular|normal|book|roman|^$/.test(stylePart);
  const family = (known ? familyPart : base).replace(/\[.*\]/, "").replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return { family, weight, style: italic ? "italic" : "normal" };
}

/* ── A tiny store so every picker sees uploads at once ───────────── */

let fonts: LocalFont[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const registered = new Set<string>();

async function register(font: LocalFont) {
  for (const f of font.files) {
    const key = `${font.family}|${f.weight}|${f.style}`;
    if (registered.has(key)) continue;
    try {
      const face = new FontFace(font.family, await f.data.arrayBuffer(), { weight: f.weight, style: f.style });
      await face.load();
      document.fonts.add(face);
      registered.add(key);
    } catch {
      /* unreadable file: skip it, the family still lists the others */
    }
  }
}

let started: Promise<void> | null = null;
/** Load and register every uploaded font. Safe to call more than once. */
export function restoreLocalFonts(): Promise<void> {
  started ??= listFonts()
    .then(async (all) => {
      fonts = all;
      emit();
      await Promise.all(all.map(register));
    })
    .catch(() => undefined);
  return started;
}

/** Store and register uploaded files. Returns the families they belong to. */
export async function addFontFiles(files: Iterable<File>): Promise<string[]> {
  const byFamily = new Map<string, LocalFontFile[]>();
  for (const file of files) {
    if (!/\.(woff2?|ttf|otf)$/i.test(file.name)) continue;
    const { family, weight, style } = parseFontFileName(file.name);
    const list = byFamily.get(family) ?? [];
    list.push({ file: file.name, weight, style, data: file });
    byFamily.set(family, list);
  }
  for (const [family, added] of byFamily) {
    const existing = await getFont(family);
    const keep = (existing?.files ?? []).filter((f) => !added.some((a) => a.weight === f.weight && a.style === f.style));
    const font: LocalFont = { family, files: [...keep, ...added], addedAt: existing?.addedAt ?? new Date().toISOString() };
    await putFont(font);
    await register(font);
  }
  fonts = await listFonts();
  emit();
  return [...byFamily.keys()];
}

export async function removeLocalFont(family: string): Promise<void> {
  await deleteFont(family);
  fonts = fonts.filter((f) => f.family !== family);
  emit();
}

export function useLocalFonts(): LocalFont[] {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => fonts,
    () => fonts,
  );
}

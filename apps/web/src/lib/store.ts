"use client";

import {
  addBrand,
  brandConfig,
  defaultConfig,
  removeBrand,
  renameBrand,
  writeBrand,
  randomizeConfig,
  slugify,
  type DesignSystem,
  type LockKey,
  type SystemConfig,
} from "@tokencraft/core";
import { create } from "zustand";

const HISTORY_LIMIT = 100;
/** Edits closer together than this (a slider drag, typing a value) become one undo step. */
const MERGE_MS = 500;
let lastEditAt = 0;

/** Push the saved config onto the undo stack (merging rapid edits) and clear redo. */
function record(s: { doc: SystemConfig; past: SystemConfig[] }, merge: boolean) {
  const now = Date.now();
  const merged = merge && now - lastEditAt < MERGE_MS && s.past.length > 0;
  lastEditAt = merge ? now : 0;
  return { past: merged ? s.past : [...s.past, s.doc].slice(-HISTORY_LIMIT), future: [] as SystemConfig[] };
}

/** A new saved config, and the brand view of it. Falls back to the main brand if the brand is gone. */
function show(doc: SystemConfig, brand: string | null) {
  const b = brand && doc.brands?.some((x) => x.id === brand) ? brand : null;
  return { doc, brand: b, config: brandConfig(doc, b) };
}

export type Section = "color" | "spacing" | "radius" | "shadows" | "motion" | "type" | "icons";
export type CanvasView = "marketing" | "dashboard" | "components" | "blog";
export type SaveState = "saved" | "saving" | "error";

interface BuilderState {
  /** The open system; null while on the library page. */
  system: DesignSystem | null;
  /** A shared snapshot opened from a link: viewable, never saved. */
  readOnly: boolean;
  /** The saved config: the main brand's values, shared values and every other brand. */
  doc: SystemConfig;
  /** The brand being viewed and edited; null = the main brand. */
  brand: string | null;
  /** What the panels and canvas show: `doc` as the current brand sees it. Edit it with `update`. */
  config: SystemConfig;
  saveState: SaveState;
  section: Section;
  panelOpen: boolean;
  view: CanvasView;
  locks: LockKey[];
  /** Undo/redo history of configs for the open system (in memory; reset when a system opens). */
  past: SystemConfig[];
  future: SystemConfig[];
  /** Inspect mode: hovering the canvas shows each element's tokens. */
  inspect: boolean;
  /** Canvas preview in the generated dark mode. */
  dark: boolean;
  /** A text style the Type panel should open and scroll to (set by the inspector). */
  focusStyle: string | null;

  open: (system: DesignSystem, opts?: { readOnly?: boolean }) => void;
  close: () => void;
  rename: (name: string) => void;
  setSaveState: (s: SaveState) => void;
  setView: (v: CanvasView) => void;
  setSection: (s: Section) => void;
  togglePanel: () => void;
  toggleLock: (key: LockKey) => void;
  randomize: () => void;
  setBrand: (id: string | null) => void;
  /** Adds a brand that starts as a copy of the one in view, and switches to it. */
  newBrand: (name: string) => void;
  renameBrand: (id: string, name: string) => void;
  deleteBrand: (id: string) => void;
  toggleInspect: () => void;
  toggleDark: () => void;
  focusTextStyle: (name: string | null) => void;
  undo: () => void;
  redo: () => void;
  /** Immutable update: the recipe receives a draft copy to mutate. */
  update: (recipe: (draft: SystemConfig) => void) => void;
}

export const useBuilder = create<BuilderState>((set) => ({
  system: null,
  readOnly: false,
  doc: defaultConfig(),
  brand: null,
  config: defaultConfig(),
  saveState: "saved",
  section: "color",
  panelOpen: true,
  view: "marketing",
  locks: [],
  past: [],
  future: [],
  inspect: false,
  dark: false,
  focusStyle: null,

  open: (system, opts) => {
    lastEditAt = 0;
    set({ system, readOnly: !!opts?.readOnly, ...show(structuredClone(system.config), null), saveState: "saved", past: [], future: [] });
  },
  close: () => set({ system: null, readOnly: false, past: [], future: [] }),
  rename: (name) =>
    set((s) =>
      s.system && name.trim() && name !== s.system.name
        ? { system: { ...s.system, name: name.trim(), slug: slugify(name) } }
        : {},
    ),
  setSaveState: (saveState) => set({ saveState }),
  setView: (view) => set({ view }),
  setSection: (section) => set({ section }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  toggleLock: (key) =>
    set((s) => ({ locks: s.locks.includes(key) ? s.locks.filter((k) => k !== key) : [...s.locks, key] })),
  randomize: () => set((s) => ({ ...record(s, false), ...show(writeBrand(s.doc, s.brand, randomizeConfig(s.config, s.locks, Math.random)), s.brand) })),
  setBrand: (id) => set((s) => show(s.doc, id)),
  newBrand: (name) =>
    set((s) => {
      const { config, id } = addBrand(s.doc, name, s.brand);
      return { ...record(s, false), ...show(config, id) };
    }),
  renameBrand: (id, name) => set((s) => ({ ...record(s, false), ...show(renameBrand(s.doc, id, name), s.brand) })),
  deleteBrand: (id) => set((s) => ({ ...record(s, false), ...show(removeBrand(s.doc, id), s.brand === id ? null : s.brand) })),
  toggleInspect: () => set((s) => ({ inspect: !s.inspect })),
  toggleDark: () => set((s) => ({ dark: !s.dark })),
  focusTextStyle: (name) => set(name ? { focusStyle: name, section: "type", panelOpen: true } : { focusStyle: null }),
  undo: () =>
    set((s) => {
      if (!s.past.length) return {};
      lastEditAt = 0;
      return { ...show(s.past[s.past.length - 1]!, s.brand), past: s.past.slice(0, -1), future: [s.doc, ...s.future] };
    }),
  redo: () =>
    set((s) => {
      if (!s.future.length) return {};
      lastEditAt = 0;
      return { ...show(s.future[0]!, s.brand), past: [...s.past, s.doc], future: s.future.slice(1) };
    }),
  update: (recipe) =>
    set((s) => {
      const draft = structuredClone(s.config);
      recipe(draft);
      if (JSON.stringify(draft) === JSON.stringify(s.config)) return {};
      return { ...record(s, true), ...show(writeBrand(s.doc, s.brand, draft), s.brand) };
    }),
}));

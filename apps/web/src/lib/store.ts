"use client";

import {
  defaultConfig,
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

/** Push the current config onto the undo stack (merging rapid edits) and clear redo. */
function record(s: { config: SystemConfig; past: SystemConfig[] }, merge: boolean) {
  const now = Date.now();
  const merged = merge && now - lastEditAt < MERGE_MS && s.past.length > 0;
  lastEditAt = merge ? now : 0;
  return { past: merged ? s.past : [...s.past, s.config].slice(-HISTORY_LIMIT), future: [] as SystemConfig[] };
}

export type Section = "color" | "spacing" | "radius" | "shadows" | "type" | "icons";
export type CanvasView = "marketing" | "dashboard" | "components" | "blog";
export type SaveState = "saved" | "saving" | "error";

interface BuilderState {
  /** The open system; null while on the library page. */
  system: DesignSystem | null;
  /** A shared snapshot opened from a link: viewable, never saved. */
  readOnly: boolean;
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
    set({ system, readOnly: !!opts?.readOnly, config: structuredClone(system.config), saveState: "saved", past: [], future: [] });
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
  randomize: () => set((s) => ({ ...record(s, false), config: randomizeConfig(s.config, s.locks, Math.random) })),
  toggleInspect: () => set((s) => ({ inspect: !s.inspect })),
  toggleDark: () => set((s) => ({ dark: !s.dark })),
  focusTextStyle: (name) => set(name ? { focusStyle: name, section: "type", panelOpen: true } : { focusStyle: null }),
  undo: () =>
    set((s) => {
      if (!s.past.length) return {};
      lastEditAt = 0;
      return { config: s.past[s.past.length - 1]!, past: s.past.slice(0, -1), future: [s.config, ...s.future] };
    }),
  redo: () =>
    set((s) => {
      if (!s.future.length) return {};
      lastEditAt = 0;
      return { config: s.future[0]!, past: [...s.past, s.config], future: s.future.slice(1) };
    }),
  update: (recipe) =>
    set((s) => {
      const draft = structuredClone(s.config);
      recipe(draft);
      if (JSON.stringify(draft) === JSON.stringify(s.config)) return {};
      return { ...record(s, true), config: draft };
    }),
}));

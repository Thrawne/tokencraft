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

export type Section = "color" | "spacing" | "radius" | "type";
export type CanvasView = "marketing" | "dashboard" | "components" | "details";
export type SaveState = "saved" | "saving" | "error";

interface BuilderState {
  /** The open system; null while on the library page. */
  system: DesignSystem | null;
  config: SystemConfig;
  saveState: SaveState;
  section: Section;
  panelOpen: boolean;
  view: CanvasView;
  locks: LockKey[];
  /** Config before the last randomize, so it can be undone. Cleared by any other edit. */
  beforeRandomize: SystemConfig | null;

  open: (system: DesignSystem) => void;
  close: () => void;
  rename: (name: string) => void;
  setSaveState: (s: SaveState) => void;
  setView: (v: CanvasView) => void;
  setSection: (s: Section) => void;
  togglePanel: () => void;
  toggleLock: (key: LockKey) => void;
  randomize: () => void;
  undoRandomize: () => void;
  /** Immutable update: the recipe receives a draft copy to mutate. */
  update: (recipe: (draft: SystemConfig) => void) => void;
}

export const useBuilder = create<BuilderState>((set) => ({
  system: null,
  config: defaultConfig(),
  saveState: "saved",
  section: "color",
  panelOpen: true,
  view: "marketing",
  locks: [],
  beforeRandomize: null,

  open: (system) => set({ system, config: structuredClone(system.config), saveState: "saved", beforeRandomize: null }),
  close: () => set({ system: null, beforeRandomize: null }),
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
  randomize: () =>
    set((s) => ({
      beforeRandomize: s.beforeRandomize ?? s.config,
      config: randomizeConfig(s.config, s.locks, Math.random),
    })),
  undoRandomize: () => set((s) => (s.beforeRandomize ? { config: s.beforeRandomize, beforeRandomize: null } : {})),
  update: (recipe) =>
    set((s) => {
      const draft = structuredClone(s.config);
      recipe(draft);
      return { config: draft, beforeRandomize: null };
    }),
}));

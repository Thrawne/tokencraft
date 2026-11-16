"use client";

import { defaultConfig, type SystemConfig } from "@tokencraft/core";
import { create } from "zustand";

export type Section = "color" | "spacing" | "radius" | "type";
export type CanvasView = "marketing" | "dashboard" | "details";

interface BuilderState {
  config: SystemConfig;
  section: Section;
  panelOpen: boolean;
  view: CanvasView;
  setView: (v: CanvasView) => void;
  setSection: (s: Section) => void;
  togglePanel: () => void;
  /** Immutable update: the recipe receives a draft copy to mutate. */
  update: (recipe: (draft: SystemConfig) => void) => void;
}

export const useBuilder = create<BuilderState>((set) => ({
  config: defaultConfig(),
  section: "color",
  panelOpen: true,
  view: "marketing",
  setView: (view) => set({ view }),
  setSection: (section) => set({ section }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  update: (recipe) =>
    set((s) => {
      const draft = structuredClone(s.config);
      recipe(draft);
      return { config: draft };
    }),
}));

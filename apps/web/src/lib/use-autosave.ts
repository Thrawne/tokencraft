"use client";

import { updateSystem, type DesignSystem } from "@tokencraft/core";
import { useEffect } from "react";
import { mirrorSystem } from "./claude-folder";
import { putSystem } from "./db";
import { useBuilder } from "./store";

const DEBOUNCE_MS = 400;

/**
 * Saves the open system shortly after every change, and immediately when the tab is
 * hidden, closed, or the builder is left. Each change snapshots the system, so a save
 * still lands after the builder has closed it.
 */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pending: DesignSystem | null = null;

    const flush = async () => {
      timer = null;
      const sys = pending;
      pending = null;
      if (!sys) return;
      try {
        await putSystem(sys);
        void mirrorSystem(sys); // keep the Claude folder in step (no-op if not connected)
        if (!pending && useBuilder.getState().system?.id === sys.id) useBuilder.getState().setSaveState("saved");
      } catch {
        useBuilder.getState().setSaveState("error");
      }
    };

    const unsubscribe = useBuilder.subscribe((s, prev) => {
      if (!s.system || !prev.system || s.system.id !== prev.system.id) return; // opened or closed: nothing to save
      if (s.readOnly) return; // shared snapshots are never saved
      if (s.system.updatedAt !== prev.system.updatedAt) return; // replaced by a newer copy from sync: already saved
      if (s.doc === prev.doc && s.system.name === prev.system.name) return;
      pending = updateSystem(s.system, s.doc);
      if (s.saveState !== "saving") s.setSaveState("saving");
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, DEBOUNCE_MS);
    });

    const flushNow = () => {
      if (timer) clearTimeout(timer);
      void flush();
    };
    const onVisibility = () => document.visibilityState === "hidden" && flushNow();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flushNow);

    return () => {
      unsubscribe();
      flushNow();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flushNow);
    };
  }, []);
}

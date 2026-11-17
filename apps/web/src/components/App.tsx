"use client";

import { useCallback, useEffect, useState } from "react";
import { restoreFolder } from "@/lib/claude-folder";
import { restoreLocalFonts } from "@/lib/local-fonts";
import { getSystem } from "@/lib/db";
import { useBuilder } from "@/lib/store";
import { Builder } from "./Builder";
import { Library } from "./Library";
import { Onboarding } from "./Onboarding";
import { startSystem } from "@/lib/new-system";
import { SharedView } from "./SharedView";
import { SmallScreenNotice } from "./SmallScreenNotice";

/**
 * Routes by hash: "" → library, "#/new" → guided setup, "#/s/<id>" → that system in the
 * builder, "#/view/<code>" → a shared snapshot, read-only.
 */
const NEW = "new";
const VIEW = "view:";
function idFromHash(): string | null {
  if (window.location.hash === "#/new") return NEW;
  const shared = /^#\/view\/([\w-]+)$/.exec(window.location.hash);
  if (shared) return VIEW + shared[1];
  const m = /^#\/s\/([\w-]+)$/.exec(window.location.hash);
  return m ? m[1]! : null;
}

/** Shared links stay open on phones (clients read them anywhere); everything else nudges to a computer. */
export function App() {
  useAppTheme();
  useFocusModality();
  const screen = <Screen />;
  return (
    <>
      {screen}
      <SmallScreenGate />
    </>
  );
}

const DARK_KEY = "tc-dark";

/** Dark Mode themes the whole app, not just the canvas, and is remembered on this browser. */
function useAppTheme() {
  const dark = useBuilder((s) => s.dark);
  useEffect(() => {
    try {
      if (localStorage.getItem(DARK_KEY) === "1" && !useBuilder.getState().dark) useBuilder.getState().toggleDark();
    } catch {
      /* storage blocked: start light */
    }
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("tc-dark", dark);
    try {
      localStorage.setItem(DARK_KEY, dark ? "1" : "0");
    } catch {
      /* fine */
    }
  }, [dark]);
}

/** Tab → keyboard travel (focus rings show); any click or tap → pointer (rings hide). See globals.css. */
function useFocusModality() {
  useEffect(() => {
    const root = document.documentElement;
    const onKey = (e: KeyboardEvent) => e.key === "Tab" && (root.dataset.focus = "keyboard");
    const onPointer = () => (root.dataset.focus = "pointer");
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
}

function SmallScreenGate() {
  const [shared, setShared] = useState(true);
  useEffect(() => {
    const sync = () => setShared(window.location.hash.startsWith("#/view/"));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return shared ? null : <SmallScreenNotice />;
}

function Screen() {
  const system = useBuilder((s) => s.system);
  const [route, setRoute] = useState<string | null | undefined>(undefined);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    void restoreFolder();
    void restoreLocalFonts();
  }, []);

  useEffect(() => {
    const sync = () => setRoute(idFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (route === undefined) return;
    if (route?.startsWith(VIEW)) return; // SharedView opens it
    if (route === null || route === NEW) {
      useBuilder.getState().close();
      return;
    }
    if (useBuilder.getState().system?.id === route) return;
    let live = true;
    getSystem(route).then((s) => {
      if (!live) return;
      if (s) {
        setMissing(false);
        useBuilder.getState().open(s);
      } else {
        setMissing(true);
      }
    });
    return () => {
      live = false;
    };
  }, [route]);

  const openId = useCallback((id: string) => {
    window.location.hash = `#/s/${id}`;
  }, []);

  if (route === undefined) return null;
  if (route?.startsWith(VIEW)) return <SharedView key={route} code={route.slice(VIEW.length)} />;
  if (route === NEW) return <Onboarding onSkip={() => void startSystem("My first system")} />;
  if (route && missing) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <p className="text-ui">This system isn’t saved in this browser.</p>
        <button onClick={() => (window.location.hash = "")} className="tc-press h-9 rounded-control px-3 text-ui shadow-ring">
          Back to your systems
        </button>
      </div>
    );
  }
  if (route && system?.id === route) return <Builder />;
  if (route) return null; // loading the system
  return <Library onOpen={openId} onGuided={() => (window.location.hash = "#/new")} />;
}

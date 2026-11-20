"use client";

import { useCallback, useEffect, useState } from "react";
import { decodeShare } from "@tokencraft/core";
import { restoreFolder } from "@/lib/claude-folder";
import { restoreLocalFonts } from "@/lib/local-fonts";
import { startAccount, useAccount } from "@/lib/account";
import { startAnalytics } from "@/lib/analytics";
import { accountsEnabled } from "@/lib/supabase";
import { getSystem, onLocalChange } from "@/lib/db";
import { useBuilder } from "@/lib/store";
import { Builder } from "./Builder";
import { Library } from "./Library";
import { Onboarding } from "./Onboarding";
import { startSystem } from "@/lib/new-system";
import { SharedView } from "./SharedView";
import { SmallScreenNotice } from "./SmallScreenNotice";
import { SignInDialog } from "./Account";
import { primaryBtn, secondaryBtn, StatusPage } from "./StatusPage";
import { Toaster } from "./Toaster";

/**
 * Routes by hash: "" → library, "#/new" → guided setup, "#/s/<id>" → that system in the
 * builder, "#/view/<code>" → a shared snapshot, "#/share/<id>" → a live link; both read-only.
 * "#/start/<code>" starts a new system from a snapshot code (the landing page's playground).
 */
const NEW = "new";
const VIEW = "view:";
const LIVE = "live:";
const START = "start:";
/** Codes already turned into a system (effects can run twice in development). */
const started = new Set<string>();
function idFromHash(): string | null {
  if (window.location.hash === "#/new") return NEW;
  const start = /^#\/start\/([\w-]+)$/.exec(window.location.hash);
  if (start) return START + start[1];
  const live = /^#\/share\/([A-Za-z0-9]+)$/.exec(window.location.hash);
  if (live) return LIVE + live[1];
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
      <Toaster />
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
    const sync = () => setShared(/^#\/(view|share)\//.test(window.location.hash));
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
  const [pulled, setPulled] = useState(0);
  const [startFailed, setStartFailed] = useState(false);

  useEffect(() => {
    startAccount();
    startAnalytics();
    // A system missing here may arrive with the next sync.
    return onLocalChange((c) => c.type === "pulled" && setPulled((n) => n + 1));
  }, []);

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
    if (route?.startsWith(VIEW) || route?.startsWith(LIVE)) return; // SharedView opens it
    if (route?.startsWith(START)) {
      const code = route.slice(START.length);
      if (started.has(code)) return;
      started.add(code);
      // Leave no #/start entry behind, so Back doesn't make a second copy.
      window.history.replaceState(null, "", window.location.pathname);
      decodeShare(code)
        .then((s) => startSystem(s.name, s.config))
        .catch(() => setStartFailed(true));
      return;
    }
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
  }, [route, pulled]);

  const openId = useCallback((id: string) => {
    window.location.hash = `#/s/${id}`;
  }, []);

  if (route === undefined) return null;
  if (route?.startsWith(VIEW)) return <SharedView key={route} code={route.slice(VIEW.length)} />;
  if (route?.startsWith(LIVE)) return <SharedView key={route} liveId={route.slice(LIVE.length)} />;
  if (route?.startsWith(START)) {
    if (!startFailed) return null; // creating it
    const go = (hash: string) => {
      setStartFailed(false);
      window.location.hash = hash;
      setRoute(idFromHash());
    };
    return (
      <StatusPage
        title="That link didn’t open"
        actions={
          <>
            <button onClick={() => go("#/new")} className={primaryBtn}>
              Start a new system
            </button>
            <button onClick={() => go("")} className={secondaryBtn}>
              Back to your systems
            </button>
          </>
        }
      >
        It may have been cut short when it was copied. Ask for it again, or start a new system from scratch.
      </StatusPage>
    );
  }
  if (route === NEW) return <Onboarding onSkip={() => void startSystem("My first system")} />;
  if (route && missing) return <MissingSystem />;
  if (route && system?.id === route) return <Builder />;
  if (route) return null; // loading the system
  return <Library onOpen={openId} onGuided={() => (window.location.hash = "#/new")} />;
}

/** A system id that isn't in this browser. Signed out, the likely fix is signing in. */
function MissingSystem() {
  const user = useAccount((s) => s.user);
  const [signingIn, setSigningIn] = useState(false);
  const canSignIn = accountsEnabled && !user;
  return (
    <StatusPage
      title="This system isn’t in this browser"
      actions={
        <>
          {canSignIn && (
            <button onClick={() => setSigningIn(true)} className={primaryBtn}>
              Sign in to sync it
            </button>
          )}
          <a href="#" className={canSignIn ? secondaryBtn : primaryBtn}>
            Back to your systems
          </a>
        </>
      }
    >
      {canSignIn
        ? "If you made it on another computer, sign in and it will sync here."
        : user
          ? "It may have been deleted, or it hasn’t synced to this computer yet."
          : "It may have been deleted, or made in another browser."}
      {signingIn && <SignInDialog onClose={() => setSigningIn(false)} />}
    </StatusPage>
  );
}

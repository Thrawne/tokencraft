"use client";

import { STARTER_PRESETS, applyMode, buildTokens, encodeShare, iconLibrary, resolveTree, toCssVariables, type SystemConfig } from "@tokencraft/core";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { flipScalesForDark, systemVars } from "@/lib/use-system";
import { Dices } from "../icons";
import { Dashboard } from "../preview/Dashboard";
import { Marketing } from "../preview/Marketing";
import { ScaledFrame } from "../preview/ScaledFrame";
import { IconLibraryProvider } from "../preview/SysIcon";

interface Style {
  name: string;
  config: SystemConfig;
  dark: boolean;
}

/** The eight starter moods, plus two of them in dark mode for variety. */
const STYLES: Style[] = [
  ...STARTER_PRESETS.map((p) => ({ name: p.name, config: p.config, dark: false })),
  ...(["developer", "luxe"] as const).map((id) => {
    const p = STARTER_PRESETS.find((s) => s.id === id)!;
    return { name: `${p.name}, dark`, config: p.config, dark: true };
  }),
];
const BEAT_MS = 3600;
const noop = () => () => {};

/** A different style from the current one, at random. */
function another(current: number): number {
  const n = Math.floor(Math.random() * (STYLES.length - 1));
  return n >= current ? n + 1 : n;
}

/**
 * The hero preview: TokenCraft's real dashboard template, themed by one style at a time.
 * Steps through the styles by itself until someone presses Randomize (never under reduced
 * motion); "Start with this" opens the builder with the style on screen as a new system.
 */
export function Playground() {
  const [index, setIndex] = useState(0);
  const [demo, setDemo] = useState(true);
  const [phone, setPhone] = useState(false);
  const [starting, setStarting] = useState(false);
  const [spins, setSpins] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const [inHero, setInHero] = useState(false);
  // True only in the browser, so the portal never renders on the server.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const router = useRouter();
  const style = STYLES[index]!;

  const vars = useMemo(
    () => (style.dark ? flipScalesForDark(toCssVariables(resolveTree(applyMode(buildTokens(style.config), "dark")))) : systemVars(style.config)),
    [style],
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!demo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = Boolean(e?.isIntersecting)), { threshold: 0.3 });
    if (box.current) io.observe(box.current);
    const t = setInterval(() => {
      if (visible && document.visibilityState === "visible") setIndex((i) => (i + 1) % STYLES.length);
    }, BEAT_MS);
    return () => {
      clearInterval(t);
      io.disconnect();
    };
  }, [demo]);

  // The pill floats over the viewport only while the hero preview is on screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // Measured on scroll and resize (one read per frame): never misses a jump, unlike an observer can.
    let frame = 0;
    const check = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      setInHero(r.top < window.innerHeight - 120 && r.bottom > 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const randomize = () => {
    setDemo(false);
    setSpins((s) => s + 1);
    setIndex((i) => another(i));
  };

  const start = async () => {
    setStarting(true);
    try {
      const code = await encodeShare({ name: "My first system", config: style.config });
      router.push(`/app#/start/${code}`);
    } catch {
      router.push("/app#/new");
    }
  };

  return (
    <div ref={box} className="mx-auto mt-12 w-full max-w-[1360px] px-4 sm:mt-14 sm:px-6 lg:px-10">
      {/* Concentric: outer 20 = inner 12 + 8 padding. */}
      <div className="rounded-dialog bg-g-50 p-2 shadow-dialog">
        <p className="sr-only" aria-live="polite">
          A live preview of TokenCraft’s {phone ? "website" : "dashboard"} template, styled as {style.name}.
        </p>
        <div
          aria-hidden
          className="tc-alive relative overflow-hidden rounded-[12px]"
          style={{ ...(vars as CSSProperties), background: "var(--color-background)", height: phone ? 540 : 620 }}
        >
          <IconLibraryProvider value={iconLibrary(style.config).id}>
            {phone ? (
              <ScaledFrame>
                <Marketing />
              </ScaledFrame>
            ) : (
              <ScaledFrame fill>
                <Dashboard />
              </ScaledFrame>
            )}
          </IconLibraryProvider>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-36" style={{ background: "linear-gradient(to bottom, transparent, var(--color-background))" }} />

        </div>
      </div>

      {/* Portalled to <body>: the hero's entrance animation transforms this wrapper, which would trap a fixed element. */}
      {mounted &&
        createPortal(
          <div
            data-shown={inHero}
            inert={!inHero}
            className="lp-root lp-float pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
            style={{ bottom: "calc(16px + env(safe-area-inset-bottom))", background: "transparent" }}
          >
            <div className="pointer-events-auto max-w-full">
            {/* Concentric: outer 16 = inner 10 + 6 padding. */}
            <div className="flex max-w-full items-center gap-1 rounded-[16px] bg-raised/90 p-1.5 shadow-dialog backdrop-blur-xl">
              <button onClick={randomize} className="tc-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium text-ink hover:bg-g-50">
                <span className="lp-dice inline-flex" style={{ transform: `rotate(${spins * 180}deg)` }}>
                  <Dices size={16} />
                </span>
                Randomize
              </button>
              <button
                onClick={start}
                disabled={starting}
                className="tc-press group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-ink px-3 text-[13px] font-medium text-paper shadow-primary disabled:opacity-70"
              >
                Start<span className="hidden sm:inline"> with this</span>
                {starting ? (
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className="lp-spin">
                    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                    <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className="lp-arrow">
                    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

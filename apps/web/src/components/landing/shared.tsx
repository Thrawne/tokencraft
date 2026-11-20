"use client";

import { applyMode, buildTokens, findPreset, resolveTree, toCssVariables, type SystemConfig } from "@tokencraft/core";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { flipScalesForDark, systemVars } from "@/lib/use-system";

/* ---------- Loop engine ---------- */

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Steps through `durations` (ms per step) while `ref` is on screen and the tab is visible.
 * Under reduced motion it stays on `rest`, the step that shows the result.
 */
export function useLoop(ref: RefObject<HTMLElement | null>, durations: number[], rest: number): number {
  const [step, setStep] = useState(0);
  const [live, setLive] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (reducedMotion()) {
      // Deferred so the effect doesn't set state synchronously.
      const t = setTimeout(() => setStill(true), 0);
      return () => clearTimeout(t);
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLive(Boolean(e?.isIntersecting) && document.visibilityState === "visible"), { threshold: 0.35 });
    io.observe(el);
    const onVis = () => document.visibilityState !== "visible" && setLive(false);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref]);

  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % durations.length), durations[step]);
    return () => clearTimeout(t);
  }, [live, step, durations]);

  return still ? rest : step;
}

export const IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)"; // things moving across the screen
export const OUT = "var(--ease-out)"; // things arriving or responding

/* ---------- Mood scopes ---------- */

export function cfg(id: string): SystemConfig {
  return findPreset(id)!.config;
}

export function Scope({ config, dark = false, children, style, className }: { config: SystemConfig; dark?: boolean; children: ReactNode; style?: CSSProperties; className?: string }) {
  const vars = useMemo(() => {
    if (!dark) return systemVars(config);
    return flipScalesForDark(toCssVariables(resolveTree(applyMode(buildTokens(config), "dark"))));
  }, [config, dark]);
  return (
    <div className={className} style={{ ...(vars as CSSProperties), ...style }}>
      {children}
    </div>
  );
}

export function Tick({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Spinner({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="lp-spin">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** A plain arrow cursor: black with a white keyline, so it reads on any ground. */
export function Cursor({ pressed }: { pressed: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden
      style={{ transform: pressed ? "scale(0.86)" : "scale(1)", transformOrigin: "3px 2px", transition: `transform 140ms ${OUT}`, filter: "drop-shadow(0 2px 3px rgb(0 0 0 / 0.18))" }}
    >
      <path d="M3 2l12.5 7.2-5.6 1.3-2.6 5.3L3 2z" fill="#171717" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}


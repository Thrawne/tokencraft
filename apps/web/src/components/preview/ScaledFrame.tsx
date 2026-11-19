"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Size bands the templates respond to, like breakpoints but for the canvas width
 * (not the window): sm < 720, md < 1100, lg from 1100.
 */
export type Band = "sm" | "md" | "lg";
export const bandFor = (width: number): Band => (width < 720 ? "sm" : width < 1100 ? "md" : "lg");

interface Frame {
  width: number;
  band: Band;
}
const FrameContext = createContext<Frame>({ width: 1200, band: "lg" });

/** The template's live width and band. Templates branch their layout on it. */
export function useFrame(): Frame {
  return useContext(FrameContext);
}

/**
 * Renders a template at the canvas's real width, so it reflows like a real page as the
 * panel opens or the window resizes: users see their system respond, not shrink.
 * `fill` stretches the template to the canvas height (app screens like the dashboard).
 */
export function ScaledFrame({
  children,
  fill = false,
  onMeasure,
}: {
  children: ReactNode;
  fill?: boolean;
  onMeasure?: (m: { width: number; scale: number }) => void;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);

  useLayoutEffect(() => {
    const o = outer.current;
    if (!o) return;
    const measure = () => {
      const width = Math.round(o.clientWidth);
      setFrame((prev) => (prev?.width === width ? prev : { width, band: bandFor(width) }));
      onMeasure?.({ width, scale: 1 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    return () => ro.disconnect();
  }, [onMeasure]);

  return (
    <div ref={outer} style={{ width: "100%", height: fill ? "100%" : undefined, overflow: fill ? "hidden" : undefined, containerType: "inline-size" }}>
      {frame && <FrameContext.Provider value={frame}>{children}</FrameContext.Provider>}
    </div>
  );
}

"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Design widths by screen band (screen width → template width). */
export function designWidthFor(screen: number): number {
  if (screen >= 1580) return 1511;
  if (screen >= 1400) return 1200;
  return 1136;
}

/**
 * Lays a template out at its real design width, then scales it to fit the canvas,
 * so the layout never reflows as the sidebar opens or the window resizes.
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
  const inner = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ width: 1200, scale: 1, height: 0, minHeight: 0, left: 0 });

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const width = designWidthFor(window.innerWidth);
      const scale = Math.min(1, o.clientWidth / width);
      const minHeight = fill ? o.clientHeight / scale : 0;
      const height = Math.max(i.scrollHeight, minHeight) * scale;
      const left = Math.max(0, (o.clientWidth - width * scale) / 2);
      setM((prev) =>
        prev.width === width && prev.scale === scale && prev.height === height && prev.minHeight === minHeight && prev.left === left
          ? prev
          : { width, scale, height, minHeight, left },
      );
      onMeasure?.({ width, scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [fill, onMeasure]);

  return (
    <div ref={outer} style={{ width: "100%", height: fill ? "100%" : undefined, overflow: fill ? "hidden" : undefined }}>
      <div style={{ position: "relative", height: m.height, overflow: "hidden" }}>
        <div
          ref={inner}
          style={{
            position: "absolute",
            top: 0,
            left: m.left,
            width: m.width,
            minHeight: m.minHeight || undefined,
            height: fill ? m.minHeight : undefined,
            transform: `scale(${m.scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

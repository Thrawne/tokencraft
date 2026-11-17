"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";

/** The width the page is laid out at; narrower boxes show it scaled down, like a thumbnail. */
const DESIGN_WIDTH = 1120;

export interface HtmlPreviewHandle {
  /** Opens the browser's print dialog for the page (Save as PDF lives there). */
  print: () => void;
}

/**
 * A standalone HTML page shown in a sandboxed frame. Laid out at a desktop width and
 * scaled to fit, so a narrow panel shows the real page rather than its phone layout.
 */
export const HtmlPreview = forwardRef<HtmlPreviewHandle, { html: string; title: string; fit?: boolean }>(function HtmlPreview({ html, title, fit = true }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize((p) => (p?.w === el.clientWidth && p.h === el.clientHeight ? p : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useImperativeHandle(ref, () => ({ print: () => frame.current?.contentWindow?.print() }), []);

  const scale = fit && size ? Math.min(1, size.w / DESIGN_WIDTH) : 1;
  const width = fit && size ? Math.max(size.w, DESIGN_WIDTH) : size?.w;
  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
      {size && (
        <iframe
          ref={frame}
          title={title}
          srcDoc={html}
          // No scripts; same-origin + modals only so the page can be printed from here.
          sandbox="allow-same-origin allow-modals allow-popups"
          className="absolute left-0 top-0 origin-top-left border-0 bg-white"
          style={{ width, height: size.h / scale, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
});

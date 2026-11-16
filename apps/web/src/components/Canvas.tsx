"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useBuilder, type CanvasView } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Dashboard } from "./preview/Dashboard";
import { DesignDetails } from "./preview/DesignDetails";
import { Marketing } from "./preview/Marketing";
import { ScaledFrame } from "./preview/ScaledFrame";

const TABS: Array<{ id: CanvasView; label: string }> = [
  { id: "marketing", label: "Marketing Web" },
  { id: "dashboard", label: "Dashboard" },
  { id: "details", label: "Design Details" },
];

/** Segmented tabs with one indicator that glides between them (transform only). */
function CanvasTabs({ value, onChange }: { value: CanvasView; onChange: (v: CanvasView) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [value]);

  return (
    <div
      ref={list}
      role="tablist"
      aria-label="Canvas view"
      className="relative flex rounded-[10px] bg-ink/[0.04] p-0.5"
    >
      {pill && (
        <span
          aria-hidden
          className="tc-tab-pill absolute left-0 top-0.5 h-8 rounded-[8px] bg-paper shadow-ring"
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
        />
      )}
      {TABS.map((t) => (
        <button
          key={t.id}
          role="tab"
          data-tab={t.id}
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`tc-press relative h-8 rounded-[8px] px-3 text-ui transition-colors duration-150 ${
            value === t.id ? "text-ink" : "text-ink/50 hover:text-ink"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Canvas() {
  const view = useBuilder((s) => s.view);
  const setView = useBuilder((s) => s.setView);
  const { vars } = useSystem();
  const [scale, setScale] = useState<{ width: number; scale: number } | null>(null);
  const onMeasure = useCallback((m: { width: number; scale: number }) => {
    setScale((prev) => (prev && prev.width === m.width && prev.scale === m.scale ? prev : m));
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[var(--canvas-radius)] bg-paper shadow-dialog">
      {/* Chrome bar: 8px from the frame edge, so tabs use radius 16 − 8 = 8 (concentric). */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-ink/5 px-2">
        <CanvasTabs value={view} onChange={setView} />
        {view !== "details" && scale && (
          <span className="pr-2 text-help tabular-nums text-ink/50">
            {scale.width}px · {Math.round(scale.scale * 100)}%
          </span>
        )}
      </div>

      <div
        key={view}
        className="tc-view-in min-h-0 flex-1"
        style={{ ...(vars as CSSProperties), background: "var(--color-background)", overflow: view === "dashboard" ? "hidden" : "auto" }}
      >
        {view === "marketing" && (
          <ScaledFrame onMeasure={onMeasure}>
            <Marketing />
          </ScaledFrame>
        )}
        {view === "dashboard" && (
          <ScaledFrame fill onMeasure={onMeasure}>
            <Dashboard />
          </ScaledFrame>
        )}
        {view === "details" && <DesignDetails />}
      </div>
    </div>
  );
}

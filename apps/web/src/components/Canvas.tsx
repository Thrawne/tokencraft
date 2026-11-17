"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useBuilder, type CanvasView } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Dashboard } from "./preview/Dashboard";
import { DesignDetails } from "./preview/DesignDetails";
import { Marketing } from "./preview/Marketing";
import { ScaledFrame } from "./preview/ScaledFrame";
import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { Components as ComponentsIcon, Cursor3, Layout2, News, Web } from "./icons";
import { BlogPost } from "./preview/BlogPost";
import { Inspector } from "./preview/Inspector";
import { Components } from "./preview/Components";
import { IconLibraryProvider } from "./preview/SysIcon";
import { iconLibrary } from "@tokencraft/core";

/* Tabs from the design (Figma 1020:22480). Dark Mode arrives with the Token depth batch. */
const TABS: Array<{ id: CanvasView; label: string; icon: ReactNode }> = [
  { id: "marketing", label: "Website", icon: <Web size={16} /> },
  { id: "dashboard", label: "Dashboard", icon: <Layout2 size={16} /> },
  { id: "components", label: "Components", icon: <ComponentsIcon size={16} /> },
  { id: "blog", label: "Blog Post", icon: <News size={16} /> },
  { id: "details", label: "Design Details", icon: <BookOpen size={16} strokeWidth={1.6} /> },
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
    <div ref={list} role="tablist" aria-label="Canvas view" className="relative flex">
      {pill && (
        <span
          aria-hidden
          className="tc-tab-pill absolute left-0 top-0 h-8 rounded-[10px] bg-g-50"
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
          className="tc-press relative flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-[#171717]"
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** "Inspector Off / On" toggle from the design. I toggles it from anywhere outside a field. */
function InspectorToggle() {
  const on = useBuilder((s) => s.inspect);
  const toggle = useBuilder((s) => s.toggleInspect);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key.toLowerCase() !== "i" || e.metaKey || e.ctrlKey || e.altKey || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      title="Hover the canvas to see each element's tokens (I)"
      className={`tc-press flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-[#171717] ${on ? "bg-g-50" : "hover:bg-g-25"}`}
    >
      <Cursor3 size={16} />
      Inspector
      <span className={`ml-1 tabular-nums ${on ? "text-[#008bfe]" : "text-g-400"}`}>{on ? "On" : "Off"}</span>
    </button>
  );
}

export function Canvas() {
  const view = useBuilder((s) => s.view);
  const setView = useBuilder((s) => s.setView);
  const { vars } = useSystem();
  const scroller = useRef<HTMLDivElement>(null);
  const inspecting = useBuilder((s) => s.inspect);
  const library = useBuilder((s) => iconLibrary(s.config).id);
  const [scale, setScale] = useState<{ width: number; scale: number } | null>(null);
  const onMeasure = useCallback((m: { width: number; scale: number }) => {
    setScale((prev) => (prev && prev.width === m.width && prev.scale === m.scale ? prev : m));
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Tab bar sits above the canvas, as in the design. */}
      <div className="flex h-16 shrink-0 items-center justify-between pr-1">
        <CanvasTabs value={view} onChange={setView} />
        <span className="flex shrink-0 items-center gap-3">
          {view !== "details" && scale && (
            <span className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-g-400" title="Design width and zoom">
              {scale.width}px · {Math.round(scale.scale * 100)}%
            </span>
          )}
          <InspectorToggle />
        </span>
      </div>

      <div
        key={view}
        ref={scroller}
        className={`tc-view-in relative min-h-0 flex-1 rounded-[12px] border border-g-100 ${inspecting ? "cursor-crosshair" : ""}`}
        style={{ ...(vars as CSSProperties), background: "var(--color-background)", overflow: view === "dashboard" ? "hidden" : "auto" }}
      >
        <IconLibraryProvider value={library}>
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
        {view === "components" && (
          <ScaledFrame onMeasure={onMeasure}>
            <Components />
          </ScaledFrame>
        )}
        {view === "blog" && (
          <ScaledFrame onMeasure={onMeasure}>
            <BlogPost />
          </ScaledFrame>
        )}
        {view === "details" && <DesignDetails />}
        <Inspector root={scroller} />
        </IconLibraryProvider>
      </div>
    </div>
  );
}

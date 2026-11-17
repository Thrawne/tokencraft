"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useBuilder, type CanvasView } from "@/lib/store";
import { flipScalesForDark, useSystem } from "@/lib/use-system";
import { Dashboard } from "./preview/Dashboard";
import { Marketing } from "./preview/Marketing";
import { ScaledFrame } from "./preview/ScaledFrame";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Components as ComponentsIcon, Cursor3, Eclipse, Layout2, News, Web } from "./icons";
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
];

const MAX_VISIBLE = 3;
const MIN_VISIBLE = 2;

/**
 * Segmented tabs with one indicator that glides between them (transform only).
 * Two or three stay in view, depending on the room; the rest sit in a "More" menu.
 * Picking an overflow tab swaps it into the last visible slot, so the active tab is always shown.
 */
function CanvasTabs({ value, onChange }: { value: CanvasView; onChange: (v: CanvasView) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const measureRow = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(MAX_VISIBLE);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [menu, setMenu] = useState(false);

  // How many tabs fit beside the More button.
  useLayoutEffect(() => {
    const w = wrap.current;
    const m = measureRow.current;
    if (!w || !m) return;
    const fit = () => {
      const widths = [...m.children].map((c) => (c as HTMLElement).offsetWidth);
      const more = 92;
      let n = MIN_VISIBLE;
      for (let k = MAX_VISIBLE; k >= MIN_VISIBLE; k--) {
        if (widths.slice(0, k).reduce((a, b) => a + b, 0) + more <= w.clientWidth) {
          n = k;
          break;
        }
      }
      setVisibleCount(n);
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(w);
    return () => ro.disconnect();
  }, []);

  const activeIndex = TABS.findIndex((t) => t.id === value);
  const visible = TABS.slice(0, visibleCount);
  if (activeIndex >= visibleCount) visible[visibleCount - 1] = TABS[activeIndex]!;
  const overflow = TABS.filter((t) => !visible.includes(t));

  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [value, visibleCount]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const tabClass = "tc-press relative flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-[#171717]";
  return (
    <div ref={wrap} className="relative flex min-w-0 flex-1 items-center">
      {/* Off-screen copy of every tab, only for measuring widths. */}
      <div ref={measureRow} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 flex">
        {TABS.map((t) => (
          <span key={t.id} className={tabClass}>
            {t.icon}
            {t.label}
          </span>
        ))}
      </div>

      <div ref={list} role="tablist" aria-label="Canvas view" className="relative flex">
        {pill && (
          <span
            aria-hidden
            className="tc-tab-pill absolute left-0 top-0 h-8 rounded-[10px] bg-g-50"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          />
        )}
        {visible.map((t) => (
          <button key={t.id} role="tab" data-tab={t.id} aria-selected={value === t.id} onClick={() => onChange(t.id)} className={tabClass}>
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {overflow.length > 0 && (
        <div className="relative">
          <button
            onClick={() => setMenu((m) => !m)}
            aria-haspopup="menu"
            aria-expanded={menu}
            className="tc-press flex h-8 items-center gap-1 whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-g-600 hover:bg-g-25 hover:text-[#171717]"
          >
            More
            <ChevronDown size={14} className={`transition-transform duration-200 ${menu ? "rotate-180" : ""}`} />
          </button>
          {menu && (
            <>
              <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setMenu(false)} />
              <div role="menu" className="tc-menu absolute left-0 top-9 z-30 flex w-48 flex-col rounded-[12px] bg-white p-1 shadow-dialog">
                {overflow.map((t) => (
                  <button
                    key={t.id}
                    role="menuitem"
                    data-tab-menu={t.id}
                    onClick={() => (onChange(t.id), setMenu(false))}
                    className="tc-press flex h-8 items-center gap-[7px] rounded-[8px] px-2 text-left text-[14px] tracking-[-0.01em] text-[#171717] hover:bg-g-50"
                  >
                    {t.icon}
                    {t.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** "Dark Mode" toggle from the design: previews the generated dark mode. D toggles it. */
function DarkModeToggle() {
  const on = useBuilder((s) => s.dark);
  const toggle = useBuilder((s) => s.toggleDark);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key.toLowerCase() !== "d" || e.metaKey || e.ctrlKey || e.altKey || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      title="Preview the generated dark mode (D)"
      className={`tc-press flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-[#171717] ${on ? "bg-g-50" : "hover:bg-g-25"}`}
    >
      <Eclipse size={16} />
      Dark Mode
    </button>
  );
}

/** "Inspector Off / On" toggle from the design. I toggles it from anywhere outside a field. */
function InspectorToggle() {
  const on = useBuilder((s) => s.inspect);
  const toggle = useBuilder((s) => s.toggleInspect);
  const accent600 = useSystem().vars["--color-accent-600"];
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
      <span className={`ml-1 tabular-nums ${on ? "" : "text-g-400"}`} style={on ? { color: accent600 } : undefined}>
        {on ? "On" : "Off"}
      </span>
    </button>
  );
}

export function Canvas() {
  const view = useBuilder((s) => s.view);
  const setView = useBuilder((s) => s.setView);
  const system = useSystem();
  const dark = useBuilder((s) => s.dark);
  // Templates get flipped scales in dark preview.
  // Design Details (preview/DesignDetails.tsx) is tabled: Brand guidelines covers it.
  const vars = dark ? flipScalesForDark(system.darkVars) : system.vars;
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
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 pr-1">
        <CanvasTabs value={view} onChange={setView} />
        <span className="flex shrink-0 items-center gap-3">
          {scale && (
            <span className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-g-400" title="Canvas width: templates reflow to it">
              {scale.width}px
            </span>
          )}
          <DarkModeToggle />
          <InspectorToggle />
        </span>
      </div>

      <div
        key={view}
        ref={scroller}
        className={`tc-view-in relative min-h-0 flex-1 rounded-[12px] border border-g-100 ${inspecting ? "cursor-crosshair" : ""}`}
        style={{
          ...(vars as CSSProperties),
          background: "var(--color-background)",
          borderColor: inspecting ? "var(--color-accent-100)" : undefined,
          transition: "border-color 150ms ease", overflow: view === "dashboard" ? "hidden" : "auto" }}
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
        <Inspector root={scroller} />
        </IconLibraryProvider>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useBuilder, type CanvasView } from "@/lib/store";
import { flipScalesForDark, useSystem } from "@/lib/use-system";
import { Dashboard } from "./preview/Dashboard";
import { Marketing } from "./preview/Marketing";
import { ScaledFrame } from "./preview/ScaledFrame";
import { Check, ChevronDown } from "lucide-react";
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

/** Room kept for the "More" button when some tabs are folded into it. */
const MORE_W = 92;

/**
 * Segmented tabs with one indicator that glides between them (transform only).
 * Every tab shows when there's room. When there isn't, tabs fold into a "More" menu one at
 * a time from the end; picking a folded tab swaps it into the last visible slot, so the
 * active tab is always shown. When not even one tab fits beside "More", the bar becomes a
 * single picker naming the current preview.
 */
function CanvasTabs({ value, onChange }: { value: CanvasView; onChange: (v: CanvasView) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const measureRow = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(TABS.length);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [menu, setMenu] = useState(false);

  // How many tabs fit: all of them, some beside "More", or none (the picker).
  useLayoutEffect(() => {
    const w = wrap.current;
    const m = measureRow.current;
    if (!w || !m) return;
    const fit = () => {
      const widths = [...m.children].map((c) => (c as HTMLElement).offsetWidth);
      const room = w.clientWidth;
      const sum = (k: number) => widths.slice(0, k).reduce((a, b) => a + b, 0);
      let n = 0;
      if (sum(TABS.length) <= room) n = TABS.length;
      else for (let k = TABS.length - 1; k >= 1; k--) if (sum(k) + MORE_W <= room) { n = k; break; }
      setVisibleCount(n);
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(w);
    return () => ro.disconnect();
  }, []);

  const activeIndex = TABS.findIndex((t) => t.id === value);
  const active = TABS[activeIndex] ?? TABS[0]!;
  const picker = visibleCount === 0;
  const visible = TABS.slice(0, visibleCount);
  if (!picker && activeIndex >= visibleCount) visible[visibleCount - 1] = TABS[activeIndex]!;
  const overflow = picker ? TABS : TABS.filter((t) => !visible.includes(t));

  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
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
  // Nothing left to fold (the bar grew): a menu left open simply isn't drawn.
  const menuOpen = menu && overflow.length > 0;

  const tabClass = "tc-press relative flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-ink";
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

      {!picker && (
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
      )}

      {overflow.length > 0 && (
        <div className="relative min-w-0">
          <button
            onClick={() => setMenu((m) => !m)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={picker ? `Preview: ${active.label}. Choose another preview` : undefined}
            className={
              picker
                ? "tc-press flex h-8 min-w-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] bg-g-50 pl-3 pr-2 text-[14px] tracking-[-0.01em] text-ink hover:bg-g-100"
                : "tc-press flex h-8 items-center gap-1 whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-g-600 hover:bg-g-25 hover:text-ink"
            }
          >
            {picker && (
              <>
                <span className="shrink-0">{active.icon}</span>
                <span className="truncate">{active.label}</span>
              </>
            )}
            {!picker && "More"}
            <ChevronDown size={14} className={`shrink-0 transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`} />
          </button>
          {menuOpen && (
            <>
              <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setMenu(false)} />
              <div role="menu" aria-label="Preview" className="tc-menu absolute left-0 top-9 z-30 flex w-48 flex-col rounded-[12px] bg-raised p-1 shadow-dialog" style={{ transformOrigin: "top left" }}>
                {overflow.map((t) => (
                  <button
                    key={t.id}
                    role={picker ? "menuitemradio" : "menuitem"}
                    aria-checked={picker ? t.id === value : undefined}
                    data-tab-menu={t.id}
                    onClick={() => (onChange(t.id), setMenu(false))}
                    className="tc-press flex h-8 items-center gap-[7px] rounded-[8px] px-2 text-left text-[14px] tracking-[-0.01em] text-ink hover:bg-g-50"
                  >
                    {t.icon}
                    <span className="flex-1">{t.label}</span>
                    {picker && t.id === value && <Check size={14} className="text-g-500" />}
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
      title="Dark mode for the app and the preview (D)"
      className={`tc-press flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-ink ${on ? "bg-g-50" : "hover:bg-g-25"}`}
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
      className={`tc-press flex h-8 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-[10px] px-3 text-[14px] tracking-[-0.01em] text-ink ${on ? "bg-g-50" : "hover:bg-g-25"}`}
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

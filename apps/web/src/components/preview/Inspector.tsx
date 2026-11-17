"use client";

/*
 * Inspect mode. Every template element is styled with the system's CSS variables inline,
 * so the tokens an element uses can be read straight from its style: no per-element tags.
 * Hover outlines the element and labels its tokens; clicking text opens its style row.
 */

import { useEffect, useRef, useState, type RefObject } from "react";
import { useBuilder } from "@/lib/store";

interface Chip {
  role: string;
  token: string;
  value?: string;
  swatch?: string;
}
interface Hit {
  box: { x: number; y: number; w: number; h: number };
  title: string;
  chips: Chip[];
  textStyle?: string;
}

const firstVar = (v: string) => /var\(--([\w-]+)/.exec(v)?.[1];
/** Every top-level token in a shorthand like "var(--a) var(--b)", fallbacks ignored. */
const allVars = (v: string) => [...new Set([...v.matchAll(/(?:^|\s)var\(--([\w-]+)/g)].map((m) => m[1]!))].join(" / ") || undefined;
const px = (v: string) => `${Math.round(parseFloat(v) * 10) / 10}`;

/** Nearest element (self or ancestor, inside root) whose inline font-size uses a text style token. */
function textStyleOf(el: HTMLElement, root: HTMLElement): { el: HTMLElement; name: string } | null {
  for (let n: HTMLElement | null = el; n && n !== root; n = n.parentElement) {
    const m = /--text-([\w-]+?)-font-size/.exec(n.style.fontSize);
    if (m) return { el: n, name: m[1]! };
  }
  return null;
}

/** Nearest element (self or ancestor) that sets any token inline. */
function tokenElement(el: HTMLElement, root: HTMLElement): HTMLElement | null {
  for (let n: HTMLElement | null = el; n && n !== root; n = n.parentElement) {
    if (n.getAttribute("style")?.includes("var(--")) return n;
  }
  return null;
}

function describe(target: HTMLElement, root: HTMLElement): Hit | null {
  const el = tokenElement(target, root);
  if (!el) return null;
  const cs = getComputedStyle(el);
  const s = el.style;
  const chips: Chip[] = [];
  const add = (role: string, raw: string, value?: string, swatch?: string) => {
    const token = role === "padding" ? allVars(raw) : firstVar(raw);
    if (token && !chips.some((c) => c.token === token && c.role === role)) chips.push({ role, token, value, swatch });
  };

  // Type: always first when the element (or its text ancestor) uses a text style.
  const ts = textStyleOf(target, root);
  let title = el.tagName.toLowerCase();
  let textStyle: string | undefined;
  if (ts) {
    const t = getComputedStyle(ts.el);
    const family = t.fontFamily.split(",")[0]!.replace(/["']/g, "").trim();
    title = `${ts.name} · ${family} ${px(t.fontSize)}/${t.lineHeight === "normal" ? "auto" : px(t.lineHeight)} · ${t.fontWeight}`;
    textStyle = ts.name.replace(/-(bold|italic)$/, "");
  }

  add("fill", s.background || s.backgroundColor, undefined, cs.backgroundColor);
  add("text", s.color, undefined, cs.color);
  add("border", s.border || s.borderColor || s.borderBottom || s.borderRight, undefined, cs.borderTopColor);
  add("padding", s.padding || s.paddingInline || s.paddingBlock || s.paddingTop || s.paddingLeft, px(cs.paddingTop) === px(cs.paddingLeft) ? px(cs.paddingTop) : `${px(cs.paddingTop)}×${px(cs.paddingLeft)}`);
  add("gap", s.gap || s.rowGap || s.columnGap, px(cs.rowGap === "normal" ? cs.columnGap : cs.rowGap));
  add("radius", s.borderRadius, px(cs.borderTopLeftRadius));
  if (!ts) {
    add("size", s.fontSize, px(cs.fontSize));
  }
  if (!ts && !chips.length) return null;

  const r = el.getBoundingClientRect();
  const o = root.getBoundingClientRect();
  return {
    box: { x: r.left - o.left + root.scrollLeft, y: r.top - o.top + root.scrollTop, w: r.width, h: r.height },
    title: ts ? title : chips.length ? "element" : title,
    chips,
    textStyle,
  };
}

/** Overlay for the canvas scroller. `root` is the element whose content is inspected. */
export function Inspector({ root }: { root: RefObject<HTMLDivElement | null> }) {
  const on = useBuilder((s) => s.inspect);
  const [hit, setHit] = useState<Hit | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    const r = root.current;
    if (!on || !r) return;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setHit(describe(e.target as HTMLElement, r)));
    };
    const leave = () => setHit(null);
    // Capture so template controls (checkboxes, tabs) don't react while inspecting.
    const click = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const h = describe(e.target as HTMLElement, r);
      if (h?.textStyle) useBuilder.getState().focusTextStyle(h.textStyle);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && useBuilder.getState().toggleInspect();
    r.addEventListener("pointermove", onMove);
    r.addEventListener("pointerleave", leave);
    r.addEventListener("click", click, true);
    window.addEventListener("keydown", esc);
    return () => {
      r.removeEventListener("pointermove", onMove);
      r.removeEventListener("pointerleave", leave);
      r.removeEventListener("click", click, true);
      window.removeEventListener("keydown", esc);
      cancelAnimationFrame(frame.current);
      setHit(null);
    };
  }, [on, root]);

  if (!on || !hit) return null;
  const { box } = hit;
  const below = box.y < 64; // no room above: put the label under the element
  return (
    <div aria-hidden className="pointer-events-none absolute left-0 top-0 z-10" style={{ width: 0, height: 0 }}>
      <div
        className="absolute rounded-[2px]"
        style={{
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          // The system's own accent, so the inspector reads as part of the canvas.
          outline: "1.5px solid var(--color-accent-600)",
          background: "color-mix(in srgb, var(--color-accent-600) 8%, transparent)",
        }}
      />
      <div
        className="absolute flex max-w-[360px] flex-col gap-1 rounded-[8px] bg-[#171717] px-2 py-1.5 font-mono text-[11px] leading-4 text-white shadow-dialog"
        style={{ left: Math.max(4, Math.min(box.x, (root.current?.clientWidth ?? 9999) + (root.current?.scrollLeft ?? 0) - 364)), top: below ? box.y + box.h + 6 : box.y - 6, transform: below ? undefined : "translateY(-100%)" }}
      >
        {hit.textStyle && <span className="whitespace-nowrap">{hit.title}</span>}
        {hit.chips.length > 0 && (
          <span className="flex flex-wrap gap-x-2 gap-y-0.5 text-white/70">
            {hit.chips.map((c) => (
              <span key={c.role + c.token} className="inline-flex items-center gap-1 whitespace-nowrap">
                {c.swatch && <span className="size-2 rounded-full ring-1 ring-white/30" style={{ background: c.swatch }} />}
                <span className="text-white">{c.token}</span>
                {c.value && <span>{c.value}</span>}
              </span>
            ))}
          </span>
        )}
        {hit.textStyle && <span className="text-[10px] text-white/50">Click to edit {hit.textStyle}</span>}
      </div>
    </div>
  );
}

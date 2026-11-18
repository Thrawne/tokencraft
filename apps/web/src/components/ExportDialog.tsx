"use client";

import { exportSystem, updateSystem, type DTCGValueFormat, type ExportFormat } from "@tokencraft/core";
import { Braces, Check, Copy, Hash } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { download } from "@/lib/download";
import { useBuilder } from "@/lib/store";
import { ClaudePanel } from "./ClaudePanel";
import { primaryButton, secondaryButton, useCopy } from "./export-ui";
import { FigmaPanel } from "./FigmaPanel";
import { BrandClaude, BrandFigma, BrandShadcn, BrandTailwind, Close, CodeLine, Download2 } from "./icons";
import { ShadcnPanel } from "./ShadcnPanel";

type Tab = "claude" | "figma" | "code" | "shadcn";

const TABS: Array<{ id: Tab; label: string; Icon: ComponentType<{ size?: number; className?: string }> }> = [
  { id: "claude", label: "Claude", Icon: BrandClaude },
  { id: "figma", label: "Figma", Icon: BrandFigma },
  { id: "code", label: "Code", Icon: CodeLine },
  { id: "shadcn", label: "shadcn/ui", Icon: BrandShadcn },
];

const CODE: Array<{ id: ExportFormat; label: string; body: string; Icon: ComponentType<{ size?: number; className?: string }> }> = [
  { id: "dtcg", label: "Design tokens (JSON)", body: "W3C DTCG format with aliases. For Style Dictionary, Tokens Studio and other tools.", Icon: Braces },
  { id: "css", label: "CSS variables", body: "Every token as a custom property, plus a class for each text style.", Icon: Hash },
  { id: "tailwind", label: "Tailwind", body: "A Tailwind v4 @theme file: bg-accent, p-4 on your base unit, rounded-md, text-h1…", Icon: BrandTailwind },
];

/**
 * Export, as a full sheet (Figma 1048:33963): Close at top left, one 720px column with the
 * title, a tab per destination and that destination's steps. Code gets a footer for Copy
 * and Download. Brand guidelines live in Share.
 */
export function ExportDialog({ onClose }: { onClose: () => void }) {
  const system = useBuilder((s) => s.system);
  const config = useBuilder((s) => s.config);
  const [tab, setTab] = useState<Tab>("claude");
  const [format, setFormat] = useState<ExportFormat>("dtcg");
  const [values, setValues] = useState<DTCGValueFormat>("strings");
  const { copied, copy } = useCopy();
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ claude: null, figma: null, code: null, shadcn: null });

  const current = useMemo(() => (system ? updateSystem(system, config) : null), [system, config]);
  const file = useMemo(() => (current && tab === "code" ? exportSystem(current, format, values) : null), [current, tab, format, values]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!system || !current) return null;

  // Each tab opens at its top, not wherever the last one was scrolled to.
  const open = (id: Tab) => {
    setTab(id);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  // Arrow keys move between tabs, as in any tab list.
  const onTabKey = (e: ReactKeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const id = TABS[(next + TABS.length) % TABS.length]!.id;
    open(id);
    tabRefs.current[id]?.focus();
  };

  const lines = file ? file.content.split("\n").length : 0;
  const kb = file ? (new Blob([file.content]).size / 1024).toFixed(1) : "0";
  const chosen = CODE.find((c) => c.id === format)!;

  return (
    <div className="fixed inset-0 z-40 bg-scrim p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog relative flex size-full flex-col overflow-hidden rounded-dialog bg-raised shadow-dialog"
      >
        <button ref={closeRef} onClick={onClose} className={`${secondaryButton} absolute left-4 top-4 z-10 !gap-[5px] !px-2`}>
          <Close size={16} /> Close
        </button>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4">
          <div className="mx-auto flex w-full max-w-[720px] flex-col">
            <header className="flex flex-col gap-1 px-3 pb-6 pt-[60px]">
              <h2 id="export-title" className="text-[24px] leading-8 tracking-[-0.02em] text-g-900">
                Export “{system.name}”
              </h2>
              <p className="text-[16px] leading-6 tracking-[-0.03em] text-g-500">File names stay the same each time, so a new export replaces the old one.</p>
            </header>

            <div role="tablist" aria-label="Export to" onKeyDown={onTabKey} className="flex border-b border-g-100">
              {TABS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  ref={(el) => {
                    tabRefs.current[id] = el;
                  }}
                  role="tab"
                  id={`export-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls="export-panel"
                  tabIndex={tab === id ? 0 : -1}
                  onClick={() => open(id)}
                  className={`-mb-px flex items-center gap-2 border-b p-3 text-[14px] leading-5 tracking-[-0.01em] ${
                    tab === id ? "border-ink text-ink" : "border-transparent text-ink hover:border-g-300"
                  }`}
                >
                  <Icon size={16} className="shrink-0 text-g-400" />
                  {label}
                </button>
              ))}
            </div>

            <div role="tabpanel" id="export-panel" aria-labelledby={`export-tab-${tab}`} className="flex flex-col px-3 pb-10">
              {tab === "claude" && <ClaudePanel system={current} />}
              {tab === "figma" && <FigmaPanel system={current} />}
              {tab === "shadcn" && <ShadcnPanel system={current} />}
              {tab === "code" && file && (
                <div className="flex flex-col gap-1 pt-4">
                  <div role="radiogroup" aria-label="Format" className="flex gap-2 pb-3">
                    {CODE.map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        role="radio"
                        aria-checked={format === id}
                        onClick={() => setFormat(id)}
                        className={`tc-press flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border p-3 text-left text-[14px] leading-5 tracking-[-0.01em] text-ink ${
                          format === id ? "border-g-300 bg-raised shadow-btn" : "border-g-100 bg-paper hover:border-g-300"
                        }`}
                      >
                        <Icon size={16} className="shrink-0 text-g-400" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-[14px] leading-5 tracking-[-0.01em] text-g-500">{chosen.body}</p>

                  {format === "dtcg" && (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-[12px] bg-g-25 py-1.5 pl-3 pr-1.5">
                      <span className="text-help text-g-500">
                        {values === "strings"
                          ? "Plain values like \"#ffffff\" and \"16px\": what Figma plugins (Design Tokens Manager, Tokens Studio) read."
                          : "W3C 2025.10 objects, for tools that support the newest spec, e.g. Style Dictionary 5."}
                      </span>
                      {/* Concentric: bar 12 − 6 padding = switch 6; switch 6 − 2 = buttons 4. */}
                      <div role="radiogroup" aria-label="Value format" className="flex shrink-0 rounded-[6px] bg-ink/[0.04] p-0.5">
                        {(
                          [
                            ["strings", "Figma plugins"],
                            ["objects", "W3C 2025.10"],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            role="radio"
                            aria-checked={values === id}
                            onClick={() => setValues(id)}
                            className={`tc-press h-7 rounded-[4px] px-2 text-help ${values === id ? "bg-raised text-ink shadow-ring" : "text-g-500 hover:text-ink"}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <pre
                    aria-label={`${file.filename} preview`}
                    className="mt-3 h-[min(400px,max(240px,calc(100vh-520px)))] overflow-auto rounded-[12px] bg-g-50 p-4 font-mono text-[12px] leading-[18px] text-g-800"
                  >
                    {file.content}
                  </pre>

                  <div className="mt-3 flex items-start justify-between gap-4 text-[14px] leading-5 tracking-[-0.01em] text-g-500">
                    <span className="truncate">{file.filename}</span>
                    <span className="shrink-0 tabular-nums">
                      {lines} lines · {kb} KB
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {tab === "code" && file && (
          <footer className="flex justify-center border-t border-g-50 p-4">
            <div className="flex w-full max-w-[720px] justify-end gap-2 px-3">
              <button onClick={() => void copy(file.content)} className={secondaryButton}>
                {copied ? <Check size={16} className="text-pass" /> : <Copy size={16} />}
                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
              </button>
              <button onClick={() => download(file.filename, file.mime, file.content)} className={primaryButton}>
                <Download2 size={16} /> Download
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}

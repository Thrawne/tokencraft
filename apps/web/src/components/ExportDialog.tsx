"use client";

import { exportSystem, updateSystem, type DTCGValueFormat, type ExportFormat } from "@tokencraft/core";
import { Check, Copy, Download, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBuilder } from "@/lib/store";
import { ClaudePanel } from "./ClaudePanel";
import { FigmaPanel } from "./FigmaPanel";
import { GuidelinesPanel } from "./GuidelinesPanel";
import { ShadcnPanel } from "./ShadcnPanel";

type Choice = ExportFormat | "claude" | "figma" | "guidelines" | "shadcn";

const FORMATS: Array<{ id: Choice; title: string; body: string }> = [
  { id: "claude", title: "Claude", body: "Connect once; Claude can load every system you make, always the latest. Or download a Skill." },
  { id: "figma", title: "Figma", body: "Variables plus text styles you can apply straight away, through the TokenCraft plugin." },
  { id: "guidelines", title: "Brand guidelines", body: "A client-ready page of the whole system. Save it as a PDF or an HTML file." },
  { id: "dtcg", title: "Design tokens (JSON)", body: "W3C DTCG format with aliases. For Style Dictionary, Tokens Studio and other tools." },
  { id: "css", title: "CSS variables", body: "Every token as a custom property, plus a class for each text style." },
  { id: "tailwind", title: "Tailwind v4", body: "An @theme file: bg-accent, p-4 on your base unit, rounded-md, text-h1…" },
  { id: "shadcn", title: "shadcn/ui", body: "One command themes every shadcn component, in light and dark." },
];

function download(filename: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const system = useBuilder((s) => s.system);
  const config = useBuilder((s) => s.config);
  const [format, setFormat] = useState<Choice>("claude");
  const [values, setValues] = useState<DTCGValueFormat>("strings");
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const current = useMemo(() => (system ? updateSystem(system, config) : null), [system, config]);
  const file = useMemo(() => (current && format !== "claude" && format !== "figma" && format !== "guidelines" && format !== "shadcn" ? exportSystem(current, format, values) : null), [current, format, values]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => setCopied(false), [format]);

  if (!system || !current) return null;

  const copy = async () => {
    try {
      if (!file) return;
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const lines = file ? file.content.split("\n").length : 0;
  const kb = file ? (new Blob([file.content]).size / 1024).toFixed(1) : "0";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex h-[min(640px,calc(100vh-48px))] w-[min(960px,100%)] flex-col overflow-hidden rounded-dialog bg-paper shadow-dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink/5 px-6 py-5">
          <div className="flex flex-col gap-1">
            <h2 id="export-title" className="text-label">
              Export “{system.name}”
            </h2>
            <p className="text-help text-ink/50">File names stay the same each time, so a new export replaces the old one.</p>
          </div>
          <button ref={closeRef} onClick={onClose} aria-label="Close" className="tc-press flex size-8 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink">
            <X size={16} />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[280px_minmax(0,1fr)]">
          {/* Formats */}
          <div role="radiogroup" aria-label="Format" className="flex min-h-0 flex-col gap-1 overflow-y-auto border-r border-ink/5 p-3">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                role="radio"
                aria-checked={format === f.id}
                onClick={() => setFormat(f.id)}
                className={`tc-press flex flex-col gap-1 rounded-control px-3 py-2.5 text-left ${format === f.id ? "bg-ink/[0.05]" : "hover:bg-ink/[0.03]"}`}
              >
                <span className="text-ui text-ink">{f.title}</span>
                <span className="text-help text-ink/50">{f.body}</span>
              </button>
            ))}
          </div>

          {format === "claude" && <ClaudePanel system={current} />}
          {format === "figma" && <FigmaPanel system={current} />}
          {format === "guidelines" && <GuidelinesPanel system={current} />}
          {format === "shadcn" && <ShadcnPanel system={current} />}
          {/* Preview */}
          {file && (
          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="truncate font-mono text-help text-ink/64">
                {file.filename} <span className="text-ink/40">· {lines} lines · {kb} KB</span>
              </span>
              <span className="flex shrink-0 gap-2">
                <button onClick={copy} className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui shadow-ring hover:bg-ink/[0.03]">
                  {copied ? <Check size={14} className="text-pass" /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  onClick={() => download(file.filename, file.mime, file.content)}
                  className="tc-press flex h-8 items-center gap-1.5 rounded-control bg-ink px-2.5 text-ui text-paper shadow-primary"
                >
                  <Download size={14} /> Download
                </button>
              </span>
            </div>
            {format === "dtcg" && (
              <div className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-control bg-ink/[0.03] py-1.5 pl-3 pr-1.5">
                <span className="text-help text-ink/64">
                  {values === "strings"
                    ? "Plain values like \"#ffffff\" and \"16px\" — what Figma plugins (Design Tokens Manager, Tokens Studio) read."
                    : "W3C 2025.10 objects — for tools that support the newest spec, e.g. Style Dictionary 5."}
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
                      className={`tc-press h-7 rounded-[4px] px-2 text-help ${values === id ? "bg-paper text-ink shadow-ring" : "text-ink/50 hover:text-ink"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <pre
              aria-label={`${file.filename} preview`}
              className="mx-4 mb-4 min-h-0 flex-1 overflow-auto rounded-control bg-ink/[0.03] p-4 font-mono text-[12px] leading-[18px] text-ink/80"
            >
              {file.content}
            </pre>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}

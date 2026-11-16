"use client";

import { LOCK_KEYS } from "@tokencraft/core";
import { Dices, Download, Lock, Undo2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useBuilder, type Section } from "@/lib/store";
import { useAutosave } from "@/lib/use-autosave";
import { useGoogleFonts, useSystem } from "@/lib/use-system";
import { ColorPanel } from "./panels/ColorPanel";
import { RadiusPanel } from "./panels/RadiusPanel";
import { SpacingPanel } from "./panels/SpacingPanel";
import { TypePanel } from "./panels/TypePanel";
import { Canvas } from "./Canvas";
import { ExportDialog } from "./ExportDialog";
import { Logo } from "./Logo";

const SECTIONS: Array<{ id: Section; label: string }> = [
  { id: "color", label: "Colour" },
  { id: "spacing", label: "Spacing" },
  { id: "radius", label: "Radius" },
  { id: "type", label: "Type" },
];

function PanelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="2.5" width="12" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function SystemName() {
  const name = useBuilder((s) => s.system?.name ?? "");
  const rename = useBuilder((s) => s.rename);
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  return (
    <input
      aria-label="System name"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => (draft.trim() ? rename(draft) : setDraft(name))}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") (setDraft(name), (e.target as HTMLInputElement).blur());
      }}
      size={Math.max(8, draft.length)}
      className="h-8 rounded-chip bg-transparent px-1.5 text-ui text-ink outline-none hover:bg-ink/[0.04] focus:bg-ink/[0.04]"
    />
  );
}

function SaveStatus() {
  const state = useBuilder((s) => s.saveState);
  const label = state === "saving" ? "Saving…" : state === "error" ? "Couldn’t save in this browser" : "Saved";
  return <span className={`text-help ${state === "error" ? "text-fail" : "text-ink/50"}`}>{label}</span>;
}

/** Randomize: reshuffles everything not locked. Locks live beside each section title. */
function Randomize() {
  const { locks, randomize, beforeRandomize, undoRandomize } = useBuilder();
  const allLocked = locks.length === LOCK_KEYS.length;
  return (
    <div className="flex items-center gap-2">
      {beforeRandomize && (
        <button onClick={undoRandomize} className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui text-ink/64 hover:bg-ink/[0.05] hover:text-ink">
          <Undo2 size={14} /> Undo
        </button>
      )}
      {locks.length > 0 && (
        <span className="flex items-center gap-1 text-help text-ink/50" title="Locked parts stay when you randomize">
          <Lock size={12} /> {locks.length} locked
        </span>
      )}
      <button
        onClick={randomize}
        disabled={allLocked}
        title={allLocked ? "Everything is locked" : "Shuffle everything that isn’t locked"}
        className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui shadow-ring hover:bg-ink/[0.04] disabled:text-ink/30"
      >
        <Dices size={15} /> Randomize
      </button>
    </div>
  );
}

export function Builder() {
  const { section, setSection, panelOpen, togglePanel } = useBuilder();
  const { fonts } = useSystem();
  useGoogleFonts(fonts);
  useAutosave();
  const [exporting, setExporting] = useState(false);
  // Stable, so the dialog doesn't refocus its close button on every re-render.
  const closeExport = useCallback(() => setExporting(false), []);

  return (
    <div className="flex h-full flex-col">
      {/* Full-screen chrome: header and sidebar sit flat on the paper; only the canvas is framed. */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={togglePanel}
            aria-label={panelOpen ? "Hide controls" : "Show controls"}
            aria-pressed={panelOpen}
            className="flex size-8 items-center justify-center rounded-chip text-ink/64 hover:bg-ink/[0.05] hover:text-ink"
          >
            <PanelIcon />
          </button>
          <a href="#" aria-label="All design systems" className="tc-press flex items-center gap-3 rounded-chip px-1 py-1 hover:bg-ink/[0.04]">
            <Logo />
            <span className="text-ui">TokenCraft</span>
          </a>
          <span className="text-ui text-ink/30">/</span>
          <SystemName />
          <SaveStatus />
        </div>
        <span className="flex items-center gap-2">
          <Randomize />
          <button
            onClick={() => setExporting(true)}
            className="tc-press flex h-8 items-center gap-1.5 rounded-control bg-ink px-2.5 text-ui text-paper shadow-primary"
          >
            <Download size={14} /> Export
          </button>
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        {panelOpen && (
          <aside aria-label="Design system controls" className="flex w-[372px] shrink-0 flex-col">
            <nav className="flex shrink-0 items-center gap-1 px-6 pb-2">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSection(s.id)}
                  aria-current={section === s.id ? "page" : undefined}
                  className={`h-8 rounded-chip px-2.5 text-ui ${section === s.id ? "bg-ink/[0.05] text-ink" : "text-ink/50 hover:text-ink"}`}
                >
                  {s.label}
                </button>
              ))}
            </nav>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
              {section === "color" && <ColorPanel />}
              {section === "spacing" && <SpacingPanel />}
              {section === "radius" && <RadiusPanel />}
              {section === "type" && <TypePanel />}
            </div>
          </aside>
        )}

        <main className={`min-w-0 flex-1 pb-[var(--canvas-gutter)] pr-[var(--canvas-gutter)] ${panelOpen ? "" : "pl-[var(--canvas-gutter)]"}`}>
          <Canvas />
        </main>
      </div>
      {exporting && <ExportDialog onClose={closeExport} />}
    </div>
  );
}

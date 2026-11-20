"use client";

import { exportSystem, LOCK_KEYS, updateSystem } from "@tokencraft/core";
import { Check, Link2, MessageSquare, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useBuilder, type Section } from "@/lib/store";
import { retrySave, useAutosave } from "@/lib/use-autosave";
import { download } from "@/lib/download";
import { useGoogleFonts, useSystem } from "@/lib/use-system";
import { BrandMenu, BrandNote } from "./BrandMenu";
import { Canvas } from "./Canvas";
import { ExportDialog } from "./ExportDialog";
import { ShareDialog } from "./ShareDialog";
import { AccountButton, savedLabel } from "./Account";
import { FeedbackDialog } from "./Feedback";
import { useAccount } from "@/lib/account";
import { ChevronsUpDown, CloudCheck, Dices, Download2, Lock2, LogoMark, SidebarLeft } from "./icons";
import { ColorPanel } from "./panels/ColorPanel";
import { RadiusPanel } from "./panels/RadiusPanel";
import { ShadowsPanel } from "./panels/ShadowsPanel";
import { SpacingPanel } from "./panels/SpacingPanel";
import { IconsPanel } from "./panels/IconsPanel";
import { MotionPanel } from "./panels/MotionPanel";
import { TypePanel } from "./panels/TypePanel";

/* Layout and chrome follow the TokenCraft Figma design (file 92PtXj…, node 1027:26645). */

const SECTIONS: Array<{ id: Section; label: string }> = [
  { id: "color", label: "Colour" },
  { id: "spacing", label: "Spacing" },
  { id: "radius", label: "Radius" },
  { id: "shadows", label: "Shadows" },
  { id: "motion", label: "Motion" },
  { id: "type", label: "Type" },
  { id: "icons", label: "Icons" },
];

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
      size={Math.max(6, draft.length)}
      className="-mx-1.5 h-7 rounded-[6px] bg-transparent px-1.5 text-[14px] font-semibold tracking-[-0.03em] text-ink outline-none hover:bg-g-50 focus:bg-g-50"
    />
  );
}

/** Cloud icon: saved, saving (pulsing) or failed. Failure also gets the banner below. */
function SaveStatus() {
  const state = useBuilder((s) => s.saveState);
  const user = useAccount((s) => s.user);
  const sync = useAccount((s) => s.sync);
  const label = state === "saving" ? "Saving…" : state === "error" ? "Couldn’t save your last changes" : savedLabel(!!user, sync);
  return (
    <span title={label} aria-label={label} className={`flex ${state === "error" ? "text-fail" : state === "saving" ? "animate-pulse text-g-400" : "text-g-400"}`}>
      <CloudCheck size={16} />
    </span>
  );
}

/** The one moment work can be lost: say so plainly, and give two ways out. */
function SaveFailed() {
  const state = useBuilder((s) => s.saveState);
  if (state !== "error") return null;
  const downloadCopy = () => {
    const s = useBuilder.getState();
    if (!s.system) return;
    const file = exportSystem(updateSystem(s.system, s.doc), "dtcg");
    download(`${s.system.slug || "design-system"}.tokens.json`, file.mime, file.content);
  };
  return (
    <div role="alert" className="flex shrink-0 items-center gap-3 border-b border-fail/20 bg-fail/[0.06] px-8 py-2.5 text-help">
      <CloudCheck size={16} className="shrink-0 text-fail" />
      <p className="min-w-0 flex-1 text-ink">
        <span className="font-medium">Couldn’t save your last changes in this browser.</span>{" "}
        <span className="text-ink/64">Your work is still on screen. Try again, or download a copy you can import later.</span>
      </p>
      <button onClick={() => void retrySave()} className="tc-press h-8 shrink-0 rounded-[10px] bg-ink px-3 text-ui text-paper">
        Try again
      </button>
      <button onClick={downloadCopy} className="tc-press h-8 shrink-0 rounded-[10px] px-3 text-ui text-ink shadow-ring hover:bg-ink/[0.03]">
        Download a copy
      </button>
    </div>
  );
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = IS_MAC ? "⌘" : "Ctrl+";

/** Undo / redo every config change (edits, randomize). ⌘Z, ⇧⌘Z / Ctrl+Z, Ctrl+Y. */
function History() {
  const canUndo = useBuilder((s) => s.past.length > 0);
  const canRedo = useBuilder((s) => s.future.length > 0);
  const undo = useBuilder((s) => s.undo);
  const redo = useBuilder((s) => s.redo);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      const isRedo = (key === "z" && e.shiftKey) || (key === "y" && !IS_MAC);
      if (key !== "z" && !isRedo) return;
      // Leave text fields their own undo while typing.
      const t = e.target as HTMLElement;
      if (t.isContentEditable || t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && !["range", "color", "checkbox", "radio", "button"].includes((t as HTMLInputElement).type))) return;
      e.preventDefault();
      if (isRedo) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const btn = "tc-press flex size-8 items-center justify-center rounded-[10px] text-g-600 hover:bg-g-50 hover:text-g-900 disabled:pointer-events-none disabled:opacity-35";
  return (
    <div className="flex items-center">
      <button onClick={undo} disabled={!canUndo} aria-label="Undo" title={`Undo (${MOD}Z)`} className={btn}>
        <Undo2 size={16} />
      </button>
      <button onClick={redo} disabled={!canRedo} aria-label="Redo" title={IS_MAC ? "Redo (⇧⌘Z)" : "Redo (Ctrl+Y)"} className={btn}>
        <Redo2 size={16} />
      </button>
    </div>
  );
}

/** Randomize: reshuffles everything not locked. Locks live beside each section title. */
function Randomize() {
  const { locks, randomize } = useBuilder();
  const allLocked = locks.length === LOCK_KEYS.length;
  return (
    <div className="flex items-center gap-2">
      {locks.length > 0 && (
        <span className="flex items-center gap-1 text-[12px] text-g-400" title="Locked parts stay when you randomize">
          <Lock2 size={14} /> {locks.length} locked
        </span>
      )}
      <button
        onClick={randomize}
        disabled={allLocked}
        title={allLocked ? "Everything is locked" : "Shuffle everything that isn’t locked"}
        className="tc-press flex h-8 items-center gap-[5px] whitespace-nowrap rounded-[10px] border border-g-150 bg-field px-2 text-[14px] tracking-[-0.01em] text-ink hover:bg-g-25 disabled:text-g-400"
      >
        <Dices size={16} /> Randomize
      </button>
    </div>
  );
}

/**
 * Section switcher from the design: collapsed, it shows the current section with
 * up/down chevrons; open, it expands into a segmented row of every section.
 */
function SectionSwitcher() {
  const { section, setSection } = useBuilder();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  // After a pick, stay shut until the pointer leaves and comes back.
  const settled = useRef(false);
  const current = SECTIONS.find((s) => s.id === section)!;

  // Hover only where hover is real (mouse/trackpad); touch and keyboard still open it on click.
  const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clearTimers = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => clearTimers, []);

  const pick = (id: Section) => {
    setSection(id);
    clearTimers();
    settled.current = true;
    setOpen(false);
  };

  // Track 12 → 2px → items 10 (concentric).
  return (
    <div
      ref={root}
      className="relative inline-flex self-start rounded-[12px] bg-g-50 p-0.5"
      onPointerEnter={() => {
        if (!canHover() || settled.current) return;
        clearTimers();
        // A short intent delay so passing over it on the way elsewhere doesn't open it.
        openTimer.current = window.setTimeout(() => setOpen(true), 60);
      }}
      onPointerLeave={() => {
        settled.current = false;
        clearTimers();
        // Grace period: a small slip outside doesn't collapse it.
        closeTimer.current = window.setTimeout(() => setOpen(false), 150);
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Section: ${current.label}. Change section`}
        className="tc-press flex items-center"
      >
        <span className="whitespace-nowrap rounded-[10px] bg-raised px-3 py-1.5 text-[14px] leading-5 tracking-[-0.01em] text-ink shadow-btn">{current.label}</span>
        <span className="flex p-1.5 text-g-500">
          <ChevronsUpDown size={20} />
        </span>
      </button>
      {/* A dropdown list under the switcher: room for every section, however many there are.
          pt-1 bridges the gap so the pointer can travel from the trigger without closing it. */}
      {open && (
        <div className="absolute left-0 top-full z-30 pt-1">
          <div role="menu" aria-label="Section" className="tc-menu flex w-48 flex-col rounded-[12px] bg-raised p-1 shadow-dialog">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                role="menuitemradio"
                aria-checked={s.id === section}
                onClick={() => pick(s.id)}
                className={`tc-press flex h-8 items-center justify-between rounded-[8px] px-2 text-left text-[14px] tracking-[-0.01em] hover:bg-g-50 ${
                  s.id === section ? "text-ink" : "text-g-600 hover:text-ink"
                }`}
              >
                {s.label}
                {s.id === section && <Check size={14} className="text-g-500" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Builder() {
  const { section, panelOpen, togglePanel } = useBuilder();
  const { fonts } = useSystem();
  const localFonts = useBuilder((s) => s.config.typography.localFonts);
  useGoogleFonts(fonts, localFonts);
  useAutosave();
  const [exporting, setExporting] = useState(false);
  // Stable, so the dialog doesn't refocus its close button on every re-render.
  const closeExport = useCallback(() => setExporting(false), []);
  const [sharing, setSharing] = useState(false);
  const closeShare = useCallback(() => setSharing(false), []);
  const [feedback, setFeedback] = useState(false);
  const closeFeedback = useCallback(() => setFeedback(false), []);

  return (
    <div className="flex h-full flex-col bg-raised">
      <header className="flex h-[67px] shrink-0 items-center justify-between border-b border-g-50 px-8">
        <div className="flex items-center gap-6">
          <button
            onClick={togglePanel}
            aria-label={panelOpen ? "Hide controls" : "Show controls"}
            aria-pressed={panelOpen}
            className="tc-press -m-1.5 flex size-7 items-center justify-center rounded-[6px] text-ink hover:bg-g-50"
          >
            <SidebarLeft size={16} />
          </button>
          <div className="flex items-center gap-3">
            <a href="#" aria-label="All design systems" title="All design systems" className="tc-press flex rounded-[6px]">
              <LogoMark size={22} />
            </a>
            <SystemName />
            <BrandMenu />
            <SaveStatus />
          </div>
        </div>
        <span className="flex items-center gap-2">
          <History />
          <Randomize />
          <button
            onClick={() => setSharing(true)}
            className="tc-press flex h-8 items-center gap-[5px] whitespace-nowrap rounded-[10px] border border-g-150 bg-field px-2.5 text-[14px] tracking-[-0.01em] text-ink hover:bg-g-25"
          >
            <Link2 size={16} /> Share
          </button>
          <button onClick={() => setExporting(true)} className="tc-press flex h-8 items-center gap-2 whitespace-nowrap rounded-[12px] bg-ink px-3 text-[14px] tracking-[-0.008em] text-paper">
            <Download2 size={16} /> Export
          </button>
          <button
            onClick={() => setFeedback(true)}
            aria-label="Send feedback"
            title="Send feedback"
            className="tc-press flex size-8 items-center justify-center rounded-[10px] text-g-500 hover:bg-g-50 hover:text-ink"
          >
            <MessageSquare size={16} />
          </button>
          <AccountButton />
        </span>
      </header>

      <SaveFailed />
      <div className="flex min-h-0 flex-1">
        {panelOpen && (
          <aside aria-label="Design system controls" className="flex w-[440px] shrink-0 flex-col min-[1700px]:w-[508px]">
            <div className="shrink-0 px-8 pb-6 pt-4">
              <SectionSwitcher />
            </div>
            <div key={section} className="tc-view-in min-h-0 flex-1 overflow-y-auto px-8 pb-8">
              <BrandNote />
              {section === "color" && <ColorPanel />}
              {section === "spacing" && <SpacingPanel />}
              {section === "radius" && <RadiusPanel />}
              {section === "shadows" && <ShadowsPanel />}
              {section === "motion" && <MotionPanel />}
              {section === "type" && <TypePanel />}
              {section === "icons" && <IconsPanel />}
            </div>
          </aside>
        )}

        <main className={`flex min-w-0 flex-1 flex-col pb-2.5 pr-3 ${panelOpen ? "" : "pl-3"}`}>
          <Canvas />
        </main>
      </div>
      {exporting && <ExportDialog onClose={closeExport} />}
      {sharing && <ShareDialog onClose={closeShare} />}
      {feedback && <FeedbackDialog onClose={closeFeedback} />}
    </div>
  );
}

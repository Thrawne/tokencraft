"use client";

import { duplicateSystem, slugify, generateNeutralRamp, generateRamp, STARTER_PRESETS, type DesignSystem, type SystemConfig } from "@tokencraft/core";
import { Copy, FilePlus2, ListChecks, MessageSquare, ScanSearch, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { mirrorSystem, unmirrorSystem } from "@/lib/claude-folder";
import { useAccount } from "@/lib/account";
import { deleteSystem, listSystems, onLocalChange, putSystem } from "@/lib/db";
import { AccountButton } from "./Account";
import { startSystem } from "@/lib/new-system";
import { useGoogleFonts } from "@/lib/use-system";
import { ExtractDialog } from "./ExtractDialog";
import { FeedbackDialog } from "./Feedback";
import { Logo } from "./Logo";

function sessionStorageGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function sessionStorageSet(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* private mode: the redirect may repeat, which is harmless */
  }
}

function ago(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "Edited just now";
  if (s < 3600) return `Edited ${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `Edited ${Math.floor(s / 3600)} h ago`;
  return `Edited ${new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
}

/** Thumbnail drawn from the system itself: its accent, neutrals and heading font. */
function Thumb({ config, compact = false }: { config: SystemConfig; compact?: boolean }) {
  const { color, typography, radius } = config;
  const accent = generateRamp(color.accent).ramp;
  const neutral = generateNeutralRamp(color.accent, color.neutralTint);
  return (
    <div className={`relative grid grid-cols-[1fr_auto] gap-3 overflow-hidden rounded-[8px] ${compact ? "h-24 p-3" : "h-36 p-4"}`} style={{ background: neutral[50] }}>
      <div className="flex flex-col justify-between">
        <span style={{ fontFamily: `"${typography.headingFamily}", var(--font-sans)`, color: neutral[900], fontSize: compact ? 30 : 40, lineHeight: 1, letterSpacing: "-0.02em", fontWeight: 600 }}>Aa</span>
        <span className="flex gap-1.5">
          <span className={compact ? "h-5 w-10" : "h-6 w-14"} style={{ background: color.accent, borderRadius: radius.md }} />
          <span className={compact ? "h-5 w-7" : "h-6 w-10"} style={{ background: "#fff", border: `1px solid ${neutral[200]}`, borderRadius: radius.md }} />
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1 self-start">
        {[200, 400, 600, 800].map((s) => (
          <span key={s} className={`${compact ? "size-4" : "size-6"} rounded-[4px]`} style={{ background: accent[s as 200] }} />
        ))}
        {!compact &&
          (["destructive", "warning", "info", "success"] as const).map((s) => (
            <span key={s} className="size-6 rounded-[4px]" style={{ background: color.states[s] }} />
          ))}
      </div>
    </div>
  );
}

function CardMenu({ onRename, onDuplicate, onDelete }: { onRename: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const item = "tc-press flex w-full items-center gap-2 rounded-chip px-2 py-1.5 text-left text-ui hover:bg-ink/[0.05]";
  return (
    <div className="relative">
      <button
        aria-label="System options"
        aria-expanded={open}
        onClick={(e) => (e.stopPropagation(), setOpen((o) => !o))}
        className="tc-press flex size-7 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink"
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <>
          <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={(e) => (e.stopPropagation(), setOpen(false))} />
          <div role="menu" onClick={(e) => e.stopPropagation()} className="tc-menu absolute right-0 top-8 z-30 w-40 rounded-control bg-paper p-1 shadow-dialog">
            <button role="menuitem" className={item} onClick={() => (setOpen(false), onRename())}>
              <Pencil size={14} className="text-ink/50" /> Rename
            </button>
            <button role="menuitem" className={item} onClick={() => (setOpen(false), onDuplicate())}>
              <Copy size={14} className="text-ink/50" /> Duplicate
            </button>
            <button role="menuitem" className={`${item} text-fail`} onClick={() => (setOpen(false), onDelete())}>
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ConfirmDelete({ system, onCancel, onConfirm }: { system: DesignSystem; onCancel: () => void; onConfirm: () => void }) {
  const synced = !!useAccount((s) => s.user);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-labelledby="del-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex w-[400px] flex-col gap-2 rounded-dialog bg-paper p-6 shadow-dialog"
      >
        <h2 id="del-title" className="text-label">
          Delete “{system.name}”?
        </h2>
        <p className="text-help text-ink/64">
          {synced ? "It’s removed from your account and every computer you’re signed in on, and can’t be recovered." : "It’s removed from this browser and can’t be recovered."}
        </p>
        <div className="mt-4 flex justify-between gap-2">
          <button ref={cancel} onClick={onCancel} className="tc-press h-9 rounded-control px-3 text-ui shadow-ring hover:bg-ink/[0.03]">
            Cancel
          </button>
          <button onClick={onConfirm} className="tc-press h-9 rounded-control bg-fail px-3 text-ui text-paper">
            Delete system
          </button>
        </div>
      </div>
    </div>
  );
}

/** "New system": guided setup, a blank system, or a starter preset. */
function NewSystemDialog({ count, onGuided, onClose }: { count: number; onGuided: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [extracting, setExtracting] = useState(false);
  useGoogleFonts(STARTER_PRESETS.map((p) => p.config.typography.headingFamily));
  useEffect(() => {
    if (extracting) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, extracting]);
  const start = (name: string, config?: SystemConfig) => {
    if (busy) return;
    setBusy(true);
    void startSystem(name, config);
  };
  const untitled = count === 0 ? "My first system" : `Untitled system ${count + 1}`;
  const big = "tc-press flex items-center gap-3 rounded-control bg-paper p-3 text-left shadow-ring hover:bg-ink/[0.02]";
  if (extracting) return <ExtractDialog onBack={() => setExtracting(false)} onClose={onClose} />;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex max-h-full w-[760px] flex-col gap-5 overflow-y-auto rounded-dialog bg-paper p-6 shadow-dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="new-title" className="text-label">Start a new system</h2>
            <p className="text-help text-ink/64">Answer a few questions, start blank, bring in an existing brand, or begin from a mood.</p>
          </div>
          <button aria-label="Close" onClick={onClose} className="tc-press -mr-1 -mt-1 flex size-8 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink">
            <X size={16} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <button className={big} onClick={onGuided}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-ink text-paper"><ListChecks size={18} /></span>
            <span className="flex min-w-0 flex-col">
              <span className="text-ui">Guided setup</span>
              <span className="truncate text-help text-ink/50">Six quick questions</span>
            </span>
          </button>
          <button className={big} onClick={() => start(untitled)}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-ink/[0.05]"><FilePlus2 size={18} /></span>
            <span className="flex min-w-0 flex-col">
              <span className="text-ui">Blank system</span>
              <span className="truncate text-help text-ink/50">Sensible defaults</span>
            </span>
          </button>
          <button className={big} onClick={() => setExtracting(true)}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-ink/[0.05]"><ScanSearch size={18} /></span>
            <span className="flex min-w-0 flex-col">
              <span className="text-ui">Import a brand</span>
              <span className="truncate text-help text-ink/50">Website, image or tokens</span>
            </span>
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="text-help text-ink/50">Start from a mood</h3>
          <ul className="grid grid-cols-4 gap-3">
            {STARTER_PRESETS.map((p) => (
              <li key={p.id}>
                {/* Card 12 radius, 4 padding → thumbnail 8 (concentric). */}
                <button onClick={() => start(p.name, p.config)} className="tc-press flex w-full flex-col gap-1 rounded-control bg-paper p-1 text-left shadow-ring transition-shadow hover:shadow-dialog">
                  <Thumb config={p.config} compact />
                  <span className="flex min-w-0 flex-col px-2 pb-1.5 pt-1">
                    <span className="truncate text-ui">{p.name}</span>
                    <span className="truncate text-help text-ink/50">{p.blurb}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function WhereSaved() {
  const user = useAccount((s) => s.user);
  const ready = useAccount((s) => s.ready);
  if (!ready) return null;
  return <span className="text-help text-ink/50">{user ? "Synced to your account" : "Saved in this browser"}</span>;
}

export function Library({ onOpen, onGuided }: { onOpen: (id: string) => void; onGuided: () => void }) {
  const [systems, setSystems] = useState<DesignSystem[] | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<DesignSystem | null>(null);
  const [error, setError] = useState(false);
  const [creating, setCreating] = useState(false);
  useGoogleFonts([...new Set((systems ?? []).map((s) => s.config.typography.headingFamily))], [
    ...new Set((systems ?? []).flatMap((s) => s.config.typography.localFonts ?? [])),
  ]);

  const refresh = () =>
    listSystems()
      .then(setSystems)
      .catch(() => (setError(true), setSystems([])));
  useEffect(() => {
    void refresh();
    // Systems that arrive from (or are deleted on) another computer.
    const off = onLocalChange((c) => c.type === "pulled" && void refresh());
    return () => void off();
  }, []);

  // First visit: nothing saved yet, so go straight to the guided setup.
  // Not while signed in: an empty list there just means the first sync hasn't landed yet.
  const accountReady = useAccount((s) => s.ready);
  const signedIn = useAccount((s) => !!s.user);
  const firstRun = systems !== null && systems.length === 0 && !error && accountReady && !signedIn;
  useEffect(() => {
    if (firstRun && !sessionStorageGet("tc-onboarded")) {
      sessionStorageSet("tc-onboarded", "1");
      onGuided();
    }
  }, [firstRun, onGuided]);

  const create = () => setCreating(true);
  const [feedback, setFeedback] = useState(false);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between px-6">
        <span className="flex items-center gap-3">
          <Logo />
          <span className="text-ui">TokenCraft</span>
        </span>
        <span className="flex items-center gap-3">
          <WhereSaved />
          <button onClick={() => setFeedback(true)} className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui text-ink/64 hover:bg-ink/[0.04] hover:text-ink">
            <MessageSquare size={15} /> Feedback
          </button>
          <AccountButton />
        </span>
        {feedback && <FeedbackDialog onClose={() => setFeedback(false)} />}
      </header>

      <main className="min-h-0 flex-1 overflow-auto px-6 pb-12">
        <div className="mx-auto flex max-w-[1136px] flex-col gap-8 pt-10">
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-title">Design systems</h1>
              <p className="text-lead font-normal text-ink/64">One per project. Open one to keep building, or start fresh.</p>
            </div>
            <button onClick={create} className="tc-press flex h-9 items-center gap-1.5 rounded-control bg-ink px-3 text-ui text-paper shadow-primary">
              <Plus size={16} /> New system
            </button>
          </div>

          {error && <p className="text-help text-fail">This browser blocked local storage, so systems can’t be saved here.</p>}

          {systems && systems.length === 0 && !error && (
            <div className="flex flex-col items-center gap-3 rounded-dialog bg-ink/[0.03] px-6 py-20 text-center">
              <h2 className="text-label">No design systems yet</h2>
              <p className="max-w-sm text-help text-ink/64">Pick an accent, a font and a spacing sequence. Everything else is built from them as you go.</p>
              <button onClick={onGuided} className="tc-press mt-2 flex h-9 items-center gap-1.5 rounded-control bg-ink px-3 text-ui text-paper shadow-primary">
                <Plus size={16} /> Create your first system
              </button>
            </div>
          )}

          {systems && systems.length > 0 && (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(256px,1fr))] gap-4">
              {systems.map((s) => (
                <li key={s.id}>
                  {/* Card 12 radius, 4 padding → thumbnail 8 (concentric). */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => renaming !== s.id && onOpen(s.id)}
                    onKeyDown={(e) => e.key === "Enter" && renaming !== s.id && onOpen(s.id)}
                    className="tc-press flex cursor-pointer flex-col gap-1 rounded-control bg-paper p-1 shadow-ring transition-shadow hover:shadow-dialog"
                  >
                    <Thumb config={s.config} />
                    <div className="flex items-center justify-between gap-2 px-2 pb-1.5 pt-1">
                      <div className="flex min-w-0 flex-col">
                        {renaming === s.id ? (
                          <input
                            autoFocus
                            aria-label="System name"
                            defaultValue={s.name}
                            onClick={(e) => e.stopPropagation()}
                            onBlur={async (e) => {
                              const name = e.target.value.trim();
                              setRenaming(null);
                              if (name && name !== s.name) {
                                const renamed = { ...s, name, slug: slugify(name), updatedAt: new Date().toISOString() };
                                await putSystem(renamed);
                                void mirrorSystem(renamed);
                                void refresh();
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                              if (e.key === "Escape") setRenaming(null);
                            }}
                            className="h-6 rounded-[6px] border border-ink/20 px-1 text-ui outline-none"
                          />
                        ) : (
                          <span className="truncate text-ui">{s.name}</span>
                        )}
                        <span className="text-help text-ink/50">{ago(s.updatedAt)}</span>
                      </div>
                      <CardMenu
                        onRename={() => setRenaming(s.id)}
                        onDuplicate={async () => {
                          const copy = duplicateSystem(s);
                          await putSystem(copy);
                          void mirrorSystem(copy);
                          void refresh();
                        }}
                        onDelete={() => setDeleting(s)}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      {creating && <NewSystemDialog count={systems?.length ?? 0} onGuided={onGuided} onClose={() => setCreating(false)} />}

      {deleting && (
        <ConfirmDelete
          system={deleting}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteSystem(deleting.id);
            void unmirrorSystem(deleting.id);
            setDeleting(null);
            void refresh();
          }}
        />
      )}
    </div>
  );
}

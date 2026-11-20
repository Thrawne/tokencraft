"use client";

import { encodeShare } from "@tokencraft/core";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createLiveShare, getLiveShare, removeLiveShare, useAccount } from "@/lib/account";
import { useBuilder } from "@/lib/store";
import { accountsEnabled } from "@/lib/supabase";

/** Where a share code opens: this app's address with the system packed into the fragment. */
export function shareUrl(code: string): string {
  return `${window.location.origin}${window.location.pathname}#/view/${code}`;
}

/** A live link: a short id; the system is read from the account, so it's always current. */
export function liveShareUrl(id: string): string {
  return `${window.location.origin}${window.location.pathname}#/share/${id}`;
}

type Kind = "live" | "snapshot";

const isLocal = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) || window.location.hostname.endsWith(".localhost");

/** Share → a read-only link to this system as it is now. */
export function ShareDialog({ onClose }: { onClose: () => void }) {
  const system = useBuilder((s) => s.system);
  const config = useBuilder((s) => s.doc);
  const user = useAccount((s) => s.user);
  const canLive = accountsEnabled && !!user;
  const [kind, setKind] = useState<Kind>(canLive ? "live" : "snapshot");
  const [snapshot, setSnapshot] = useState<string | null>(null);
  // undefined: still checking; null: no live link yet.
  const [liveId, setLiveId] = useState<string | null | undefined>(undefined);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!system) return;
    let live = true;
    encodeShare({ name: system.name, config }).then((code) => live && setSnapshot(shareUrl(code)));
    return () => {
      live = false;
    };
  }, [system, config]);

  useEffect(() => {
    if (!canLive || !system) return;
    let live = true;
    getLiveShare(system.id).then((id) => live && setLiveId(id));
    return () => {
      live = false;
    };
  }, [canLive, system]);

  const url = kind === "live" ? (liveId ? liveShareUrl(liveId) : null) : snapshot;

  const makeLive = async () => {
    if (!system) return;
    setLiveBusy(true);
    setLiveError(null);
    try {
      setLiveId(await createLiveShare({ ...system, config }));
    } catch (e) {
      setLiveError(e instanceof Error ? e.message : "Couldn’t make the link.");
    } finally {
      setLiveBusy(false);
    }
  };

  const stopLive = async () => {
    if (!liveId) return;
    setLiveBusy(true);
    setLiveError(null);
    try {
      await removeLiveShare(liveId);
      setLiveId(null);
    } catch (e) {
      setLiveError(e instanceof Error ? e.message : "Couldn’t turn the link off.");
    } finally {
      setLiveBusy(false);
    }
  };

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!system) return null;
  const local = config.typography.localFonts ?? [];
  const usedLocal = [...new Set([config.typography.headingFamily, config.typography.bodyFamily])].filter((f) => local.includes(f));

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex w-[min(520px,100%)] flex-col gap-5 rounded-dialog bg-paper p-6 shadow-dialog"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="share-title" className="text-label">
              Share “{system.name}”
            </h2>
            <p className="text-help text-ink/64">Anyone with the link can look through the canvas and the brand guidelines, and save their own copy. They can’t change yours.</p>
          </div>
          <button ref={closeRef} onClick={onClose} aria-label="Close" className="tc-press -mr-2 -mt-2 flex size-8 shrink-0 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink">
            <X size={16} />
          </button>
        </header>

        {accountsEnabled && (
          // Track 12, tabs 8 inside 4px padding: concentric.
          <div role="tablist" aria-label="Kind of link" className="grid grid-cols-2 rounded-[12px] bg-ink/[0.04] p-1">
            {(
              [
                ["live", "Live link"],
                ["snapshot", "Snapshot"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={kind === id}
                onClick={() => setKind(id)}
                className={`tc-press h-8 rounded-[8px] text-ui ${kind === id ? "bg-paper text-ink shadow-ring" : "text-ink/50 hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {kind === "live" && !canLive ? (
          <p className="rounded-control bg-ink/[0.03] px-3 py-3 text-help text-ink/64">
            <span className="text-ink">Sign in to make a live link.</span> It shows your latest saved version, so clients never look at an old one. Use Sign in at the top right.
          </p>
        ) : kind === "live" && liveId === null ? (
          <button onClick={() => void makeLive()} disabled={liveBusy} className="tc-press flex h-10 items-center justify-center gap-1.5 rounded-control bg-ink text-ui text-paper shadow-primary disabled:opacity-60">
            {liveBusy ? "Making the link…" : "Make a live link"}
          </button>
        ) : (
          /* Field 12, button 8 inside 4px padding: concentric. */
          <div className="flex items-center gap-2 rounded-[12px] bg-ink/[0.03] p-1 pl-3 shadow-ring">
            <input
              readOnly
              aria-label="Share link"
              value={url ?? (kind === "live" ? "Checking for a link…" : "Making the link…")}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 truncate bg-transparent font-mono text-[12px] text-ink/64 outline-none"
            />
            <button onClick={copy} disabled={!url} className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-ink px-2.5 text-ui text-paper shadow-primary disabled:opacity-40">
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        )}

        {liveError && kind === "live" && (
          <p role="alert" className="text-help text-fail">
            {liveError}
          </p>
        )}

        <ul className="flex flex-col gap-2 text-help text-ink/64">
          {kind === "live" ? (
            <>
              <li>
                <span className="text-ink">Always up to date.</span> Viewers see your latest saved version, brands included.
              </li>
              <li>
                <span className="text-ink">You stay in control.</span> Turn the link off and it stops working for everyone.
              </li>
            </>
          ) : (
            <>
              <li>
                <span className="text-ink">It’s a snapshot.</span> Changes you make later don’t reach this link; share again for a fresh one.
              </li>
              <li>
                <span className="text-ink">Nothing is uploaded.</span> The whole system is packed into the link itself.
              </li>
            </>
          )}
          {usedLocal.length > 0 && (
            <li>
              <span className="text-ink">{usedLocal.join(" and ")}</span> came from your computer, so viewers see {usedLocal.length > 1 ? "them" : "it"} only if installed.
            </li>
          )}
        </ul>

        {isLocal() && (
          <p className="rounded-control bg-[#fff7e6] px-3 py-2 text-help text-[#7a4b00]">
            This link points to TokenCraft on your computer ({window.location.host}), so it only opens for you until TokenCraft is online.
          </p>
        )}

        <div className="flex justify-between gap-2">
          {kind === "live" && liveId ? (
            <button onClick={() => void stopLive()} disabled={liveBusy} className="tc-press flex h-8 items-center rounded-control px-2.5 text-ui text-fail hover:bg-ink/[0.03] disabled:opacity-60">
              {liveBusy ? "Turning off…" : "Turn off link"}
            </button>
          ) : (
            <span />
          )}
          <a href={url ?? undefined} aria-disabled={!url} target="_blank" rel="noreferrer" className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui shadow-ring hover:bg-ink/[0.03]">
            <ExternalLink size={14} /> Open as a viewer
          </a>
        </div>
      </div>
    </div>
  );
}

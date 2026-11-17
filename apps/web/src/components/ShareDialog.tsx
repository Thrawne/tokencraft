"use client";

import { encodeShare } from "@tokencraft/core";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useBuilder } from "@/lib/store";

/** Where a share code opens: this app's address with the system packed into the fragment. */
export function shareUrl(code: string): string {
  return `${window.location.origin}${window.location.pathname}#/view/${code}`;
}

const isLocal = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) || window.location.hostname.endsWith(".localhost");

/** Share → a read-only link to this system as it is now. */
export function ShareDialog({ onClose }: { onClose: () => void }) {
  const system = useBuilder((s) => s.system);
  const config = useBuilder((s) => s.config);
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!system) return;
    let live = true;
    encodeShare({ name: system.name, config }).then((code) => live && setUrl(shareUrl(code)));
    return () => {
      live = false;
    };
  }, [system, config]);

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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/20 p-6" onClick={onClose}>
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

        {/* Field 12, button 8 inside 4px padding: concentric. */}
        <div className="flex items-center gap-2 rounded-[12px] bg-ink/[0.03] p-1 pl-3 shadow-ring">
          <input
            readOnly
            aria-label="Share link"
            value={url ?? "Making the link…"}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 truncate bg-transparent font-mono text-[12px] text-ink/64 outline-none"
          />
          <button onClick={copy} disabled={!url} className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-ink px-2.5 text-ui text-paper shadow-primary disabled:opacity-40">
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy link"}
          </button>
        </div>

        <ul className="flex flex-col gap-2 text-help text-ink/64">
          <li>
            <span className="text-ink">It’s a snapshot.</span> Changes you make later don’t reach this link; share again for a fresh one.
          </li>
          <li>
            <span className="text-ink">Nothing is uploaded.</span> The whole system is packed into the link itself.
          </li>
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

        <div className="flex justify-end">
          <a href={url ?? undefined} target="_blank" rel="noreferrer" className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui shadow-ring hover:bg-ink/[0.03]">
            <ExternalLink size={14} /> Open as a viewer
          </a>
        </div>
      </div>
    </div>
  );
}

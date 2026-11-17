"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";

const KEY = "tc-small-screen-ok";

/** The builder, sketched: a panel of controls beside a live canvas, inside a laptop. */
function LaptopSketch() {
  return (
    <div aria-hidden className="flex w-[240px] flex-col items-center">
      {/* Lid 12 radius, 6px bezel → screen 6 (concentric). */}
      <div className="w-full rounded-[12px] bg-ink p-1.5">
        <div className="flex h-[136px] gap-1.5 rounded-[6px] bg-paper p-1.5">
          <div className="flex w-[58px] flex-col gap-1.5 rounded-[4px] bg-ink/[0.04] p-1.5">
            <span className="h-1.5 w-8 rounded-full bg-scrim" />
            <span className="grid grid-cols-2 gap-1">
              {[0.15, 0.35, 0.55, 0.75].map((o) => (
                <span key={o} className="h-3 rounded-[2px] bg-ink" style={{ opacity: o }} />
              ))}
            </span>
            <span className="mt-1 h-1.5 w-10 rounded-full bg-ink/15" />
            <span className="h-1.5 w-7 rounded-full bg-ink/15" />
            <span className="h-1.5 w-9 rounded-full bg-ink/15" />
          </div>
          <div className="flex flex-1 flex-col gap-1.5 rounded-[4px] p-1.5 shadow-[inset_0_0_0_1px_rgb(23_23_23/0.08)]">
            <span className="h-2.5 w-20 rounded-full bg-ink/80" />
            <span className="h-1.5 w-24 rounded-full bg-ink/15" />
            <span className="h-1.5 w-16 rounded-full bg-ink/15" />
            <span className="mt-auto flex gap-1">
              <span className="h-3.5 w-9 rounded-[3px] bg-ink" />
              <span className="h-3.5 w-9 rounded-[3px] shadow-[inset_0_0_0_1px_rgb(23_23_23/0.2)]" />
            </span>
          </div>
        </div>
      </div>
      <div className="h-2 w-[272px] rounded-b-[8px] rounded-t-[2px] bg-ink/80" />
    </div>
  );
}

/**
 * Phones and narrow windows get a friendly nudge toward a computer. It's CSS-gated
 * (below 900px), so desktops never see it, and "Squint and continue" lets anyone through
 * for the rest of the session.
 */
export function SmallScreenNotice() {
  // Only mounted on the client (App's gate renders it after its first effect), so reading storage here is safe.
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) === "1";
    } catch {
      return false; // private mode: just show it
    }
  });
  const [copied, setCopied] = useState(false);

  if (dismissed) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const proceed = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* fine */
    }
    setDismissed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="small-title"
      aria-describedby="small-body"
      className="fixed inset-0 z-[60] hidden flex-col overflow-y-auto bg-paper px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))] max-[899px]:flex"
    >
      <span className="flex items-center gap-2 text-ui text-ink">
        <Logo /> TokenCraft
      </span>

      <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col items-center justify-center gap-8 py-10 text-center">
        <LaptopSketch />
        <div className="flex flex-col gap-3">
          <h1 id="small-title" className="text-[28px] font-medium leading-[34px] tracking-[-0.02em] text-ink text-balance">
            Big ideas need a big screen.
          </h1>
          <p id="small-body" className="text-[15px] leading-6 text-ink/64 text-pretty">
            You wouldn’t sketch a whole brand on a sticky note. TokenCraft puts your system beside a live preview, and it really shines on a laptop or desktop.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2">
          <button onClick={() => void copy()} className="tc-press flex h-11 items-center justify-center gap-2 rounded-control bg-ink text-ui text-paper shadow-primary">
            {copied ? <Check size={16} /> : <Link2 size={16} />}
            <span aria-live="polite">{copied ? "Link copied" : "Copy link for later"}</span>
          </button>
          <button onClick={proceed} className="tc-press h-11 rounded-control text-ui text-ink/64 hover:bg-ink/[0.04] hover:text-ink">
            Squint and continue
          </button>
        </div>
      </div>

      <p className="mx-auto max-w-[360px] text-center text-help text-ink/50 text-pretty">
        Your systems are saved in the browser you made them in, so open TokenCraft on that computer to pick up where you left off.
      </p>
    </div>
  );
}

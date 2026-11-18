"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";

/* Shared pieces of the Export sheet, from the export design (Figma 1048:33963). */

/** A block with a 16px heading and a grey lead-in. */
export function ExportSection({ title, description, tight, children }: { title: string; description?: ReactNode; tight?: boolean; children?: ReactNode }) {
  return (
    <section className={`flex flex-col py-4 ${tight ? "gap-3" : "gap-6"}`}>
      <div className="flex flex-col gap-1">
        <h3 className="text-[16px] leading-6 tracking-[-0.03em] text-ink">{title}</h3>
        {description && <p className="text-[14px] leading-5 tracking-[-0.01em] text-g-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** One step: a soft dot in a 20px slot, then an optional bold title and its content. */
export function Bullet({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span aria-hidden className="flex size-5 shrink-0 items-center justify-center">
        <span className="size-2 rounded-full bg-ink/20" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {title && <h4 className="text-[14px] font-semibold leading-5 tracking-[-0.03em] text-g-900">{title}</h4>}
        {children}
      </div>
    </div>
  );
}

export function Body({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[14px] leading-5 tracking-[-0.01em] text-g-500 ${className}`}>{children}</p>;
}

/** Inline code in running text. */
export function Mono({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[13px] text-g-900">{children}</code>;
}

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string | null | undefined) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return { copied, copy };
}

/** A one-line command with a Copy segment on the right. */
export function CopyRow({ value, placeholder = "" }: { value: string | null; placeholder?: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="flex items-stretch overflow-hidden rounded-[10px] border border-g-100 bg-g-25">
      <code className="flex h-9 min-w-0 flex-1 items-center truncate px-3 font-mono text-[12px] text-g-600" title={value ?? undefined}>
        <span className="truncate">{value ?? placeholder}</span>
      </code>
      <button
        disabled={!value}
        onClick={() => void copy(value)}
        className="tc-press flex shrink-0 items-center gap-2 border-l border-g-100 px-2 text-[14px] text-g-500 hover:bg-raised hover:text-g-900 disabled:opacity-40"
      >
        {copied ? <Check size={18} className="text-pass" /> : <Copy size={18} />}
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}

const BTN = "tc-press flex h-8 w-fit shrink-0 items-center gap-2 rounded-[10px] px-2.5 text-[14px] tracking-[-0.01em] disabled:opacity-60";
/** Dark, for the one main action. */
export const primaryButton = `${BTN} bg-ink text-paper shadow-primary`;
/** Light, with the button shadow. */
export const secondaryButton = `${BTN} bg-paper text-g-900 shadow-btn hover:bg-g-25`;

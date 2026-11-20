"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useToast } from "@/lib/toast";

/** The toast, bottom centre. The timer pauses while the pointer is over it or it has focus. */
export function Toaster() {
  const t = useToast((s) => s.toast);
  const dismiss = useToast((s) => s.dismiss);
  const left = useRef(0);
  const started = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const run = (ms: number) => {
    if (!t) return;
    window.clearTimeout(timer.current);
    started.current = Date.now();
    left.current = ms;
    timer.current = window.setTimeout(() => dismiss(t.id), ms);
  };
  const pause = () => {
    window.clearTimeout(timer.current);
    left.current = Math.max(1500, left.current - (Date.now() - started.current));
  };

  useEffect(() => {
    if (!t) return;
    run(t.ms);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t?.id]);

  if (!t) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        key={t.id}
        role="status"
        aria-live="polite"
        onPointerEnter={pause}
        onPointerLeave={() => run(left.current)}
        onFocus={pause}
        onBlur={() => run(left.current)}
        className="tc-toast pointer-events-auto flex h-11 items-center gap-1 rounded-[14px] bg-ink pl-4 pr-1.5 text-ui text-paper shadow-dialog"
      >
        <span className="mr-2 max-w-[360px] truncate">{t.message}</span>
        {t.action && (
          <button
            onClick={() => {
              t.action!.run();
              dismiss(t.id, true);
            }}
            className="tc-press h-8 rounded-[10px] px-2.5 font-medium text-paper hover:bg-paper/10"
          >
            {t.action.label}
          </button>
        )}
        <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="tc-press flex size-8 items-center justify-center rounded-[10px] text-paper/60 hover:bg-paper/10 hover:text-paper">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

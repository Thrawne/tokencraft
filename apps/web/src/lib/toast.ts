"use client";

import { create } from "zustand";

/**
 * One short message at the bottom of the screen, usually with an Undo. A new toast
 * replaces the old one; the old one's `onExpire` still runs, so a pending delete is
 * never lost just because something else happened.
 */
export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
  /** Runs once when the toast goes without its action being used. */
  onExpire?: () => void;
  ms: number;
}

interface ToastState {
  toast: Toast | null;
  show: (t: Omit<Toast, "id" | "ms"> & { ms?: number }) => void;
  /** Close it: `acted` means the action ran, so onExpire is skipped. */
  dismiss: (id: number, acted?: boolean) => void;
}

let next = 1;

export const useToast = create<ToastState>((set, get) => ({
  toast: null,
  show: (t) => {
    const prev = get().toast;
    if (prev) prev.onExpire?.();
    set({ toast: { ms: 8000, ...t, id: next++ } });
  },
  dismiss: (id, acted = false) => {
    const t = get().toast;
    if (!t || t.id !== id) return;
    set({ toast: null });
    if (!acted) t.onExpire?.();
  },
}));

export const toast = (t: Parameters<ToastState["show"]>[0]) => useToast.getState().show(t);

/** Leaving the page: whatever was waiting for its toast to time out happens now. */
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    const t = useToast.getState().toast;
    if (t) useToast.getState().dismiss(t.id);
  });
}

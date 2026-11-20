"use client";

import type { ReactNode } from "react";
import { Logo } from "./Logo";

/**
 * One layout for every "this didn't work" page (a broken link, a system that isn't here):
 * the header, what happened in a sentence, and the next step as a button.
 */
export function StatusPage({ title, children, actions }: { title: string; children?: ReactNode; actions: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center px-6">
        <a href="#" className="flex items-center gap-3" aria-label="TokenCraft: your design systems">
          <Logo />
          <span className="text-ui">TokenCraft</span>
        </a>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-14">
        <div className="flex max-w-[400px] flex-col items-center gap-2 text-center">
          <h1 className="text-label">{title}</h1>
          {children && <div className="text-help text-ink/64">{children}</div>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div>
        </div>
      </main>
    </div>
  );
}

export const primaryBtn = "tc-press flex h-9 items-center gap-1.5 rounded-control bg-ink px-3 text-ui text-paper shadow-primary";
export const secondaryBtn = "tc-press flex h-9 items-center gap-1.5 rounded-control px-3 text-ui shadow-ring hover:bg-ink/[0.03]";

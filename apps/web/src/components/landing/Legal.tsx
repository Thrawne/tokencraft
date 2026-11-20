import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "../icons";

/** Shown on both pages. Replace before sharing the links. */
export const CONTACT = "[contact email]";
export const UPDATED = "20 November 2026";

/** A plain, readable page for the legal texts, in the landing page's look. */
export function LegalPage({ title, intro, children, stamp = true }: { title: string; intro: ReactNode; children: ReactNode; stamp?: boolean }) {
  return (
    <div className="lp-root min-h-full bg-paper text-ink">
      <header className="border-b border-ink/5">
        <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em]">
            <LogoMark />
            TokenCraft
          </Link>
          <a href="/app" className="tc-press inline-flex h-9 items-center rounded-control bg-raised px-3 text-ui font-medium shadow-btn hover:bg-g-25">
            Open TokenCraft
          </a>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[720px] px-4 pb-28 pt-16 sm:px-6 sm:pt-24">
        {stamp && <p className="mb-3 text-[14px] font-medium text-ink/50">Last updated {UPDATED}</p>}
        <h1 className="text-[40px] font-medium leading-[46px] tracking-[-0.025em]">{title}</h1>
        <div className="mt-5 text-[17px] leading-[27px] text-ink/64">{intro}</div>
        <div className="lp-legal mt-12">{children}</div>
      </main>
      <footer className="border-t border-ink/5">
        <div className="mx-auto flex h-14 w-full max-w-[1360px] items-center justify-between px-4 text-help text-ink/50 sm:px-6 lg:px-10">
          <span>© 2026 TokenCraft</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-ink">
              Terms
            </Link>
            <Link href="/feedback" className="hover:text-ink">
              Feedback
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-ink/5 py-8">
      <h2 className="text-[20px] font-medium leading-[26px] tracking-[-0.02em]">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-[15px] leading-[25px] text-ink/72">{children}</div>
    </section>
  );
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-ink/30">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

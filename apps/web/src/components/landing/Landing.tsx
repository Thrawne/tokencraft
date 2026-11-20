"use client";

import { STARTER_PRESETS } from "@tokencraft/core";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useGoogleFonts } from "@/lib/use-system";
import { Bento } from "./Bento";
import { ExportsSection } from "./Exports";
import { Playground } from "./Playground";
import { LogoMark } from "../icons";

const START = "/app#/new";
const OPEN = "/app";

/**
 * Links made before the landing page existed point at "/#/s/…", "/#/share/…" or carry a
 * sign-in "?code=". Send them on to the app before anything paints.
 */
const LEGACY_REDIRECT = `(function(){var l=location;if(/^#\\//.test(l.hash)||/[?&](code|error)=/.test(l.search))l.replace("/app"+l.search+l.hash)})()`;

export function Landing() {
  // Every font the hero and the feature tiles can show (all from the starter moods).
  useGoogleFonts(useMemo(() => [...new Set([...STARTER_PRESETS.flatMap((p) => [p.config.typography.headingFamily, p.config.typography.bodyFamily])])], []));
  // Same check for an app link pasted while this page is already open (a hash change, no reload).
  useEffect(() => {
    const onHash = () => window.location.hash.startsWith("#/") && window.location.replace("/app" + window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useReveal();
  return (
    <div className="lp-root min-h-full bg-paper text-ink">
      <script dangerouslySetInnerHTML={{ __html: LEGACY_REDIRECT }} />
      <Nav />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <ExportsSection
          eyebrow={
            <div {...rv()}>
              <Eyebrow tone="#5eead4">Exports</Eyebrow>
            </div>
          }
          title={
            <div {...rv(1)} className="mt-3 max-w-[760px]">
              <SectionTitle>Design it once. Use it in every tool.</SectionTitle>
            </div>
          }
        />
        <Audience />
        <Faq />
        <FinalCall />
      </main>
      <Footer />
    </div>
  );
}

/* ---------- Motion helpers ---------- */

/** Spread onto anything that should rise into view; `i` staggers siblings. */
const rv = (i = 0) => ({ "data-reveal": "", style: { "--d": `${i * 70}ms` } as CSSProperties });
/** Hero pieces arrive in order on load. */
const hin = (ms: number) => ({ className: "lp-in", style: { "--d": `${ms}ms` } as CSSProperties });

/**
 * Hides what's below the fold, then shows each piece as it scrolls in (once). What's
 * already on screen is left alone, so nothing blinks on load.
 */
function useReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...document.querySelectorAll<HTMLElement>("[data-reveal]")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.shown = "true";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of els) {
      el.dataset.shown = "false";
      io.observe(el);
    }
    return () => io.disconnect();
  }, []);
}

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className="lp-arrow">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- Shared pieces ---------- */

const column = "mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10";

function Button({ href, children, primary = false, size = "md", arrow = false }: { href: string; children: ReactNode; primary?: boolean; size?: "md" | "lg"; arrow?: boolean }) {
  const h = size === "lg" ? "h-11 px-5 text-[15px]" : "h-9 px-3 text-ui";
  return (
    <a
      href={href}
      className={`tc-press group inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium tracking-[-0.01em] ${h} ${
        primary ? "bg-ink text-paper shadow-primary" : "bg-raised text-ink shadow-btn hover:bg-g-25"
      }`}
    >
      {children}
      {arrow && <Arrow />}
    </a>
  );
}

/** Small coloured label over a section title: the only colour in the type (after family.co). */
function Eyebrow({ children, tone }: { children: ReactNode; tone: string }) {
  return (
    <p className="text-[14px] font-medium" style={{ color: tone }}>
      {children}
    </p>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-balance text-[32px] font-medium leading-[38px] tracking-[-0.025em] sm:text-[44px] sm:leading-[50px]">{children}</h2>;
}

/* ---------- Nav ---------- */

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header data-scrolled={scrolled} className="lp-nav sticky top-0 z-20 border-b border-ink/5 bg-paper/80 backdrop-blur-md">
      <div className={`${column} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em]">
          <LogoMark />
          TokenCraft
        </Link>
        <nav className="flex items-center gap-1">
          <a href="#features" className="hidden h-9 items-center rounded-control px-3 text-ui text-ink/64 transition-colors duration-150 hover:text-ink sm:inline-flex">
            Features
          </a>
          <a href="#exports" className="hidden h-9 items-center rounded-control px-3 text-ui text-ink/64 transition-colors duration-150 hover:text-ink sm:inline-flex">
            Exports
          </a>
          <a href="#faq" className="hidden h-9 items-center rounded-control px-3 text-ui text-ink/64 transition-colors duration-150 hover:text-ink md:inline-flex">
            FAQ
          </a>
          <span className="ml-2">
            <Button href={OPEN}>Open TokenCraft</Button>
          </span>
        </nav>
      </div>
    </header>
  );
}

/* ---------- Hero ---------- */

function Hero() {
  return (
    <section className="pt-16 sm:pt-24">
      <div className={`${column} flex flex-col items-center text-center`}>
        <h1 {...hin(0)} className="lp-in max-w-[900px] text-balance text-[42px] font-medium leading-[46px] tracking-[-0.025em] sm:text-[68px] sm:leading-[74px]">
          Build a design system. Watch it come alive.
        </h1>
        <p {...hin(90)} className="lp-in mt-5 max-w-[560px] text-pretty text-[17px] leading-[26px] tracking-[-0.01em] text-ink/64 sm:text-[18px] sm:leading-[28px]">
          Pick colours, type, spacing and corners. A real website and dashboard change as you go. Then send the system to Claude, Figma or
          your code.
        </p>
        <div {...hin(170)} className="lp-in mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button href={START} primary size="lg" arrow>
            Start a system
          </Button>
          <Button href={OPEN} size="lg">
            Open your systems
          </Button>
        </div>
        <p {...hin(230)} className="lp-in mt-4 text-help text-ink/50">No sign-up needed. Everything saves in your browser until you sign in.</p>
      </div>
      <div {...hin(320)}>
        <Playground />
      </div>
    </section>
  );
}

/* ---------- How it works ---------- */

const STEPS = [
  {
    title: "Start from something",
    body: "Answer a few quick questions, pick one of eight moods, or bring a brand in from a website, a logo or a token file.",
  },
  {
    title: "Tune the atoms",
    body: "Colour scales with contrast checks, a type scale, spacing, corners, shadows and motion. Dark mode is generated for you.",
  },
  {
    title: "Send it anywhere",
    body: "Claude reads it through a connector. Figma gets variables and styles. Your code gets CSS, Tailwind or tokens.",
  },
];

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 pt-28 sm:pt-36">
      <div className={column}>
        <div {...rv()}>
          <Eyebrow tone="#5b5bd6">How it works</Eyebrow>
        </div>
        <div {...rv(1)} className="mt-3 max-w-[760px]">
          <SectionTitle>From a blank page to a working system in minutes.</SectionTitle>
        </div>
        <ol className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} {...rv(i)} className="lp-card rounded-dialog bg-raised p-6 shadow-ring">
              <span className="flex size-7 items-center justify-center rounded-full bg-g-50 text-help font-medium tabular-nums text-ink/64">{i + 1}</span>
              <h3 className="mt-5 text-label font-medium tracking-[-0.01em]">{s.title}</h3>
              <p className="mt-2 text-ui font-normal text-ink/64">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Features ---------- */

function Features() {
  return (
    <section id="features" className="scroll-mt-16 pt-28 sm:pt-36">
      <div className={column}>
        <div {...rv()}>
          <Eyebrow tone="#0d9488">Features</Eyebrow>
        </div>
        <div {...rv(1)} className="mt-3 max-w-[760px]">
          <SectionTitle>The parts that usually take a week.</SectionTitle>
        </div>
        <div className="mt-10">
          <Bento />
        </div>
      </div>
    </section>
  );
}

/* ---------- Audience ---------- */

const AUDIENCE = [
  { title: "Freelance designers", body: "A fresh system for every client, without starting from zero each time." },
  { title: "Small studios", body: "One system per project, sub-brands where you need them, and links clients can open." },
  { title: "Developers who care about design", body: "Tokens as CSS, a Tailwind theme or a shadcn/ui install, ready to drop in." },
];

function Audience() {
  return (
    <section className="pt-28 sm:pt-36">
      <div className={column}>
        <div className="grid gap-10 border-t border-ink/5 pt-10 lg:grid-cols-[1fr_2fr]">
          <div {...rv()}>
            <Eyebrow tone="#f0567a">Who it’s for</Eyebrow>
            <h2 className="mt-3 text-balance text-[28px] font-medium leading-[34px] tracking-[-0.025em]">Anyone who starts a new design system more than once.</h2>
          </div>
          <ul className="grid gap-8 sm:grid-cols-3">
            {AUDIENCE.map((a, i) => (
              <li key={a.title} {...rv(i + 1)}>
                <h3 className="text-ui font-medium">{a.title}</h3>
                <p className="mt-1.5 text-ui font-normal text-ink/64">{a.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

const FAQ = [
  {
    q: "Do I need an account?",
    a: "No. Your systems save in your browser as you work. Sign in when you want them on every computer you use.",
  },
  {
    q: "Where are my systems kept?",
    a: "In your browser first. Once you sign in, a copy is kept in your account, where only you can see it. Nobody else sees a system unless you make a live link to it.",
  },
  {
    q: "Can I start from a brand I already have?",
    a: "Yes. Give it a website address, a logo or screenshot (colours only), or a token file from Tokens Studio, shadcn/ui, CSS or the standard design-token format.",
  },
  {
    q: "How does Claude use my system?",
    a: "The TokenCraft connector lets Claude list your systems and read their tokens, so what it designs and builds uses them. If you’d rather not connect, download a Claude Skill instead.",
  },
  {
    q: "What do I get in Figma?",
    a: "The TokenCraft plugin creates colour, spacing and radius variables with light, dark and brand modes, plus text styles and shadow styles.",
  },
  {
    q: "Does it work on my phone?",
    a: "Building a system needs a computer-sized screen. Share links open anywhere, so clients can check a system on their phones.",
  },
];

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 pt-28 sm:pt-36">
      <div className={`${column} grid gap-10 lg:grid-cols-[1fr_2fr]`}>
        <div {...rv()}>
          <Eyebrow tone="#b4532a">FAQ</Eyebrow>
          <div className="mt-3">
            <SectionTitle>Questions, answered.</SectionTitle>
          </div>
        </div>
        <div className="flex flex-col">
          {FAQ.map((f, i) => (
            <FaqItem key={f.q} q={f.q} a={f.a} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Final call ---------- */

function FinalCall() {
  return (
    <section className="pb-24 pt-28 sm:pb-32 sm:pt-36">
      <div className={column}>
        <div {...rv()} className="group relative flex flex-col items-center overflow-hidden rounded-dialog bg-g-900 px-6 py-16 text-center text-white sm:py-24">
          <div aria-hidden className="lp-dots flex gap-1.5">
            {STARTER_PRESETS.map((p, i) => (
              <span key={p.id} className="size-3 rounded-full" style={{ background: p.config.color.accent, "--i": i } as CSSProperties} />
            ))}
          </div>
          <h2 className="mt-8 max-w-[600px] text-balance text-[30px] font-medium leading-[36px] tracking-[-0.03em] sm:text-[44px] sm:leading-[50px]">
            Your next design system is a few clicks away.
          </h2>
          <p className="mt-4 max-w-[460px] text-pretty text-[16px] leading-[24px] text-white/64">Start with a mood, change anything, and take it to Claude, Figma or code.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={START} className="tc-press group/btn inline-flex h-11 items-center gap-1.5 rounded-control bg-white px-5 text-[15px] font-medium tracking-[-0.01em] text-g-900">
              Start a system
              <span className="transition-transform duration-200 ease-out group-hover/btn:translate-x-[3px]">
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
                  <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>
            <a href={OPEN} className="tc-press inline-flex h-11 items-center rounded-control px-5 text-[15px] font-medium tracking-[-0.01em] text-white shadow-[0_0_0_1px_rgb(255_255_255/0.16)] transition-colors duration-150 hover:bg-white/5">
              Open your systems
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */

const FOOTER: Array<{ title: string; links: Array<[string, string]> }> = [
  { title: "Product", links: [["Start a system", START], ["Your systems", OPEN], ["Features", "#features"], ["How it works", "#how"]] },
  { title: "Exports", links: [["Claude", "#exports"], ["Figma", "#exports"], ["CSS and Tailwind", "#exports"], ["shadcn/ui", "#exports"]] },
  { title: "Help", links: [["FAQ", "#faq"], ["Accounts and sync", "#faq"]] },
];

function Footer() {
  return (
    <footer className="border-t border-ink/5">
      <div className={`${column} grid gap-10 py-14 sm:grid-cols-[1.5fr_1fr_1fr_1fr]`}>
        <div>
          <span className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]">
            <LogoMark size={20} />
            TokenCraft
          </span>
          <p className="mt-3 max-w-[240px] text-help text-ink/50">Design systems from atoms, for designers who start fresh with every project.</p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title}>
            <h3 className="text-help font-medium text-ink/50">{col.title}</h3>
            <ul className="mt-3 flex flex-col gap-2">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="text-help text-ink/80 transition-colors duration-150 hover:text-ink">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className={`${column} flex h-14 items-center justify-between border-t border-ink/5 text-help text-ink/50`}>
        <span>© 2026 TokenCraft</span>
        <span>Made for designers</span>
      </div>
    </footer>
  );
}

/* ---------- Microinteractions ---------- */

function FaqItem({ q, a, i }: { q: string; a: string; i: number }) {
  const [open, setOpen] = useState(false);
  const id = `faq-${i}`;
  return (
    <div {...rv(i)} className="border-b border-ink/5 first:border-t">
      <button
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group flex w-full items-center justify-between gap-4 py-5 text-left text-label font-medium tracking-[-0.01em]"
      >
        <span className="transition-colors duration-150 group-hover:text-ink/80">{q}</span>
        <span aria-hidden className="relative size-4 shrink-0 text-ink/50 transition-transform duration-300" style={{ transform: open ? "rotate(180deg)" : undefined, transitionTimingFunction: "var(--ease-out)" }}>
          <span className="absolute left-0 top-[7px] h-[1.5px] w-4 rounded-full bg-current" />
          <span className="absolute left-[7px] top-0 h-4 w-[1.5px] rounded-full bg-current transition-transform duration-300" style={{ transform: open ? "scaleY(0)" : undefined, transitionTimingFunction: "var(--ease-out)" }} />
        </span>
      </button>
      <div id={id} role="region" data-open={open} inert={!open} className="lp-acc">
        <div>
          <p className="max-w-[600px] pb-5 text-ui font-normal text-ink/64">{a}</p>
        </div>
      </div>
    </div>
  );
}

"use client";

/*
 * "Comes alive" first-run setup: one question at a time on the left, a dashboard on the
 * right that starts as a grey skeleton and fills in with real tokens after each answer.
 */

import { AccountButton } from "./Account";
import {
  defaultConfig,
  ICON_LIBRARIES,
  RADIUS_PRESETS,
  SPACING_PRESETS,
  type IconLibraryId,
  type SystemConfig,
} from "@tokencraft/core";
import { ArrowLeft, Check } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { startSystem } from "@/lib/new-system";
import { systemVars, useGoogleFonts } from "@/lib/use-system";
import { Logo } from "./Logo";
import { Dashboard } from "./preview/Dashboard";
import { ScaledFrame } from "./preview/ScaledFrame";
import { IconLibraryProvider, SysIcon, type IconName } from "./preview/SysIcon";
import { ColorInput } from "./ui";

const SWATCHES = ["#5b5bd6", "#2563eb", "#0284c7", "#0d9488", "#16a34a", "#65a30d", "#d97706", "#ea580c", "#dc2626", "#e11d48", "#db2777", "#7c3aed"];

const PAIRS: Array<{ heading: string; body: string; mood: string }> = [
  { heading: "Inter", body: "Inter", mood: "Neutral" },
  { heading: "Fraunces", body: "Inter", mood: "Editorial" },
  { heading: "Space Grotesk", body: "Inter", mood: "Technical" },
  { heading: "Poppins", body: "Inter", mood: "Friendly" },
  { heading: "Cormorant Garamond", body: "Proza Libre", mood: "Elegant" },
  { heading: "Bricolage Grotesque", body: "Inter", mood: "Bold" },
];
const PAIR_FONTS = [...new Set(PAIRS.flatMap((p) => [p.heading, p.body]))];

const CORNERS = [
  { id: "sharp", label: "Sharp", radius: RADIUS_PRESETS.sharp },
  { id: "default", label: "Round", radius: RADIUS_PRESETS.default },
  { id: "round", label: "Very round", radius: RADIUS_PRESETS.round },
] as const;

const DENSITY = [
  { id: "4pt", label: "Compact", help: "4pt grid · dense tools and dashboards" },
  { id: "8pt", label: "Roomy", help: "8pt grid · marketing and consumer apps" },
] as const;

interface Answers {
  name: string;
  accent?: string;
  pair?: number;
  corners?: (typeof CORNERS)[number]["id"];
  density?: (typeof DENSITY)[number]["id"];
  icons?: IconLibraryId;
}

/** The config so far. Anything unanswered stays a neutral skeleton. */
function configFor(a: Answers): SystemConfig {
  const c = defaultConfig();
  c.color.accent = a.accent ?? "#8f8f8f";
  c.color.neutralTint = a.accent ? 0.3 : 0;
  // States arrive with the accent, so the first answer is the moment colour switches on.
  if (!a.accent) c.color.states = { destructive: "#8f8f8f", warning: "#a3a3a3", info: "#8f8f8f", success: "#8f8f8f" };
  const pair = a.pair === undefined ? null : PAIRS[a.pair]!;
  c.typography.headingFamily = pair?.heading ?? "system-ui";
  c.typography.bodyFamily = pair?.body ?? "system-ui";
  c.typography.localFonts = pair ? [] : ["system-ui"];
  c.radius = a.corners ? { ...CORNERS.find((x) => x.id === a.corners)!.radius } : { sm: 0, md: 0, lg: 0 };
  if (a.density) c.spacing = { ...SPACING_PRESETS[a.density], add: [], remove: [] };
  c.icons = { library: a.icons ?? "lucide" };
  return c;
}

/** Choice card. Inner content radius 8 + padding 4 → card radius 12 (concentric). */
function Choice({ on, onClick, children, label, className = "" }: { on: boolean; onClick: () => void; children: ReactNode; label: string; className?: string }) {
  return (
    <button
      role="radio"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`tc-press relative rounded-[12px] p-1 text-left transition-shadow ${on ? "bg-raised shadow-[0_0_0_1.5px_var(--color-ink)]" : "bg-raised shadow-[0_0_0_1px_#e4e4e4] hover:shadow-[0_0_0_1px_#adadad]"} ${className}`}
    >
      {children}
      {on && (
        <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-ink text-white">
          <Check size={10} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

const SAMPLE: IconName[] = ["arrow-right", "chart", "message", "calendar", "star"];

export function Onboarding({ onSkip }: { onSkip: () => void }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({ name: "" });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Answers>) => setA((prev) => ({ ...prev, ...patch }));

  useGoogleFonts(PAIR_FONTS);
  const config = useMemo(() => configFor(a), [a]);
  const vars = useMemo(() => systemVars(config), [config]);

  const steps: Array<{ title: string; help: string; done: boolean; body: ReactNode }> = [
    {
      title: "What are you designing?",
      help: "Give the system a name. You can change it any time.",
      done: true,
      body: (
        <input
          autoFocus
          aria-label="System name"
          value={a.name}
          placeholder="Acme rebrand"
          onChange={(e) => set({ name: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && setStep(1)}
          className="h-[42px] w-full rounded-[10px] border border-g-100 bg-field px-3 text-[15px] text-g-900 outline-none focus:border-g-400"
        />
      ),
    },
    {
      title: "Pick your accent colour",
      help: "Buttons, links and highlights. A 50–900 scale is built from it.",
      done: Boolean(a.accent),
      body: (
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label="Accent colour" className="grid grid-cols-6 gap-2">
            {SWATCHES.map((hex) => (
              <button
                key={hex}
                role="radio"
                aria-checked={a.accent === hex}
                aria-label={hex}
                onClick={() => set({ accent: hex })}
                className="tc-press flex aspect-square items-center justify-center rounded-full text-white transition-shadow"
                style={{ background: hex, boxShadow: a.accent === hex ? `0 0 0 2px #fff, 0 0 0 4px ${hex}` : undefined }}
              >
                {a.accent === hex && <Check size={16} strokeWidth={2.5} />}
              </button>
            ))}
          </div>
          <ColorInput label="Custom accent" value={a.accent ?? "#5b5bd6"} onChange={(hex) => set({ accent: hex })} />
        </div>
      ),
    },
    {
      title: "Choose your type",
      help: "Each pair is vetted to work together. Fine-tune sizes later.",
      done: a.pair !== undefined,
      body: (
        <div role="radiogroup" aria-label="Font pairing" className="grid grid-cols-2 gap-2">
          {PAIRS.map((p, i) => (
            <Choice key={p.mood} label={`${p.heading} with ${p.body}`} on={a.pair === i} onClick={() => set({ pair: i })}>
              <span className="flex flex-col gap-1 rounded-[8px] bg-g-25 px-3 py-2.5">
                <span className="truncate text-[26px] leading-[32px] text-g-900" style={{ fontFamily: `"${p.heading}"`, fontWeight: 600 }}>
                  Aa
                </span>
                <span className="truncate text-[12px] text-g-500" style={{ fontFamily: `"${p.body}"` }}>
                  {p.heading === p.body ? p.heading : `${p.heading} + ${p.body}`}
                </span>
              </span>
              <span className="block px-2 pb-1 pt-1.5 text-[13px] text-g-900">{p.mood}</span>
            </Choice>
          ))}
        </div>
      ),
    },
    {
      title: "How round are the corners?",
      help: "Sets small, medium and large radii. Nested corners stay concentric.",
      done: Boolean(a.corners),
      body: (
        <div role="radiogroup" aria-label="Corners" className="grid grid-cols-3 gap-2">
          {CORNERS.map((c) => (
            <Choice key={c.id} label={c.label} on={a.corners === c.id} onClick={() => set({ corners: c.id })}>
              <span className="flex h-20 items-end rounded-[8px] bg-g-25 p-2.5">
                <span className="flex w-full flex-col gap-1.5 border border-g-100 bg-raised p-1.5" style={{ borderRadius: c.radius.md + 6 }}>
                  <span className="h-2 w-2/3 rounded-full bg-g-100" />
                  <span className="h-5 w-12 bg-ink" style={{ borderRadius: c.radius.md }} />
                </span>
              </span>
              <span className="block px-2 pb-1 pt-1.5 text-[13px] text-g-900">{c.label}</span>
            </Choice>
          ))}
        </div>
      ),
    },
    {
      title: "How dense is it?",
      help: "The spacing grid every gap and padding snaps to.",
      done: Boolean(a.density),
      body: (
        <div role="radiogroup" aria-label="Density" className="flex flex-col gap-2">
          {DENSITY.map((d) => (
            <Choice key={d.id} label={d.label} on={a.density === d.id} onClick={() => set({ density: d.id })}>
              <span className="flex items-center gap-3 rounded-[8px] px-3 py-2.5">
                <span className="flex items-end" style={{ gap: d.id === "4pt" ? 3 : 7 }} aria-hidden>
                  {[10, 16, 22].map((h) => (
                    <span key={h} className="w-2 rounded-[2px] bg-g-200" style={{ height: h }} />
                  ))}
                </span>
                <span className="flex flex-col">
                  <span className="text-[14px] text-g-900">{d.label}</span>
                  <span className="text-[12px] text-g-500">{d.help}</span>
                </span>
              </span>
            </Choice>
          ))}
        </div>
      ),
    },
    {
      title: "Pick an icon style",
      help: "Free, open-source libraries. Switch whenever you like.",
      done: Boolean(a.icons),
      body: (
        <div role="radiogroup" aria-label="Icon library" className="grid grid-cols-2 gap-2">
          {ICON_LIBRARIES.map((lib) => (
            <Choice key={lib.id} label={lib.name} on={a.icons === lib.id} onClick={() => set({ icons: lib.id })}>
              <span className="flex flex-col gap-2 rounded-[8px] px-2.5 py-2">
                <span className="truncate text-[13px] text-g-900">{lib.name}</span>
                <IconLibraryProvider value={lib.id}>
                  <span className="flex gap-2 text-g-600">
                    {SAMPLE.map((n) => (
                      <SysIcon key={n} name={n} size={16} />
                    ))}
                  </span>
                </IconLibraryProvider>
              </span>
            </Choice>
          ))}
        </div>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const current = steps[step]!;

  const finish = async () => {
    setBusy(true);
    await startSystem(a.name.trim() || "My first system", configFor(a));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || (e.target as HTMLElement).tagName === "INPUT") return;
      if (current.done && !last) setStep((s) => s + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current.done, last]);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between px-6">
        <span className="flex items-center gap-3">
          <Logo />
          <span className="text-ui">TokenCraft</span>
        </span>
        <span className="flex items-center gap-2">
          <button onClick={onSkip} className="tc-press h-8 rounded-[10px] px-3 text-[14px] text-g-500 hover:bg-g-50 hover:text-g-900">
            Skip setup
          </button>
          {/* Someone back on a new computer signs in here instead of starting over. */}
          <AccountButton />
        </span>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[minmax(340px,420px)_1fr] gap-6 px-6 pb-6">
        <section className="flex min-h-0 flex-col overflow-y-auto pb-2 pl-2 pr-1 pt-8">
          <div className="flex gap-1" aria-label={`Step ${step + 1} of ${steps.length}`}>
            {steps.map((s, i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-g-100">
                <span className="block h-full origin-left rounded-full bg-ink transition-transform duration-300 ease-out" style={{ transform: `scaleX(${i < step || (i === step && s.done && i > 0) ? 1 : i === step ? 0.35 : 0})` }} />
              </span>
            ))}
          </div>
          <p className="mt-6 text-[13px] tabular-nums text-g-400">
            {step + 1} of {steps.length}
          </p>

          <div key={step} className="tc-view-in mt-1 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-[24px] font-semibold leading-[30px] tracking-[-0.02em] text-g-900">{current.title}</h1>
              <p className="text-[14px] leading-[20px] text-g-500">{current.help}</p>
            </div>
            {current.body}
          </div>

          <div className="mt-auto flex items-center justify-between gap-2 pt-8">
            <button
              onClick={() => setStep((s) => s - 1)}
              disabled={step === 0}
              className="tc-press flex h-9 items-center gap-1.5 rounded-[12px] px-3 text-[14px] text-g-600 hover:bg-g-50 disabled:invisible"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <button
              onClick={() => (last ? void finish() : setStep((s) => s + 1))}
              disabled={!current.done || busy}
              className="tc-press h-9 rounded-[12px] bg-ink px-4 text-[14px] text-white shadow-btn disabled:cursor-default disabled:opacity-40"
            >
              {last ? "Create system" : "Continue"}
            </button>
          </div>
        </section>

        <section aria-label="Live preview" className="flex min-h-0 flex-col gap-2 pt-8">
          <div className="tc-alive min-h-0 flex-1 overflow-hidden rounded-[16px] border border-g-100" style={{ ...(vars as CSSProperties), background: "var(--color-background)" }}>
            <IconLibraryProvider value={a.icons ?? "none"}>
              <ScaledFrame fill>
                <Dashboard />
              </ScaledFrame>
            </IconLibraryProvider>
          </div>
          <p className="text-center text-[12px] text-g-400">Live preview · fills in as you answer</p>
        </section>
      </main>
    </div>
  );
}

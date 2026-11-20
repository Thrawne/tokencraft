"use client";

import { RAMP_STEPS, contrast, contrastLevel, generateRamp } from "@tokencraft/core";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button, Mark, Skel, text, v } from "../preview/kit";
import { Cursor, IN_OUT, OUT, Scope, Spinner, Tick, cfg, reducedMotion, useLoop } from "./shared";

/**
 * Feature bento, in one ruled block. Every visual is drawn with real tokens from the starter
 * moods and plays one short story on a loop: a cause, its effect, a hold on the result, and
 * a visible reason to go back. Loops run only while on screen; under reduced motion each
 * cell rests on its result.
 */
export function Bento() {
  return (
    // Shared hairlines: the 1px gaps show the line colour behind the cells.
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[20px] bg-g-100 shadow-[0_0_0_1px_var(--color-g-100)] md:grid-cols-2">
      <Cell big className="md:row-span-2" tag="Accessibility" tone="#5b5bd6" title="Contrast you can trust." body="Every colour pair is checked against WCAG AA. One click nudges a failing colour until it passes.">
        <ContrastArt />
      </Cell>
      <Cell tag="Dark mode" tone="#0d9488" title="Dark mode, generated." body="Each colour role gets a dark value, checked and exported with the rest.">
        <DarkArt />
      </Cell>
      <Cell tag="Brands" tone="#f0567a" title="Several brands, one system." body="Sub-brands share spacing and type, and change colour, fonts and corners.">
        <BrandsArt />
      </Cell>
      <Cell tag="Import" tone="#e8462e" title="Bring a brand in." body="Start from a website, a logo or screenshot, or a token file you already have.">
        <ImportArt />
      </Cell>
      <Cell tag="Sharing" tone="#0f9f6e" title="Live links and sync." body="Share a view-only link that always shows the latest version. Sign in to sync between computers.">
        <LiveArt />
      </Cell>
      <Cell tag="Typography" tone="#b4532a" title="A type scale that holds." body="Pick a vetted pairing and a ratio. Headings can scale fluidly from phone to desktop.">
        <TypeArt />
      </Cell>
      <Cell tag="Radius" tone="#1d4ed8" title="Corners that nest." body="Radii stay concentric: the outer corner is the inner corner plus the padding.">
        <RadiusArt />
      </Cell>
    </div>
  );
}

function Cell({ big = false, className = "", tag, tone, title, body, children }: { big?: boolean; className?: string; tag: string; tone: string; title: string; body: string; children: ReactNode }) {
  const words = (
    <div data-reveal="" className={big ? "max-w-[560px]" : "max-w-[320px]"}>
      <p className="text-[13px] font-medium" style={{ color: tone }}>
        {tag}
      </p>
      <h3 className="mt-2 text-[21px] font-medium leading-[27px] tracking-[-0.02em] text-ink">{title}</h3>
      <p className="mt-2.5 text-[15px] font-normal leading-[23px] text-ink/56">{body}</p>
    </div>
  );
  if (big) {
    return (
      <div className={`lp-cell flex min-w-0 flex-col justify-between gap-10 bg-g-25 p-7 sm:p-9 ${className}`}>
        <div data-reveal="" className="flex flex-1 items-center justify-center pt-4">
          {children}
        </div>
        {words}
      </div>
    );
  }
  return (
    <div className={`lp-cell grid min-w-0 grid-cols-1 gap-6 bg-paper p-7 sm:p-9 lg:min-h-[320px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-end ${className}`}>
      <div className="order-2 lg:order-1">{words}</div>
      <div data-reveal="" style={{ "--d": "80ms" } as CSSProperties} className="relative order-1 flex h-[210px] min-w-0 items-center justify-center lg:order-2 lg:h-full lg:min-h-[230px]">
        {children}
      </div>
    </div>
  );
}

/* ---------- Contrast: a cursor fixes a failing colour, then undoes it ---------- */

const WHITE = "#ffffff";

/** Darken toward a deeper step just until white text passes AA: what the Fix button does. */
function fixFor(from: string, toward: string): string {
  const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [parse(from), parse(toward)];
  for (let t = 0; t <= 1; t += 0.02) {
    const hex = "#" + a.map((c, i) => Math.round(c + (b[i]! - c) * t).toString(16).padStart(2, "0")).join("");
    if (contrast(hex, WHITE) >= 4.5) return hex;
  }
  return toward;
}

// rest · travel to Fix · press · fixed (hold) · hover shows Undo · press → back to rest
const CONTRAST_STEPS = [1500, 750, 180, 2600, 800, 180];

function ContrastArt() {
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLSpanElement>(null);
  const step = useLoop(root, CONTRAST_STEPS, 3);
  const [target, setTarget] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const r = root.current?.getBoundingClientRect();
      const b = btn.current?.getBoundingClientRect();
      if (r && b) setTarget({ x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2, w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, []);

  const ramp = useMemo(() => generateRamp(cfg("calm").color.accent).ramp, []);
  const focus = 400; // fails with white text
  const fixedColour = useMemo(() => fixFor(ramp[focus], ramp[700]), [ramp]);
  const fixed = step >= 3;
  const colour = fixed ? fixedColour : ramp[focus];
  const ratio = contrast(colour, WHITE);
  const onButton = step >= 1 && step <= 5 && step !== 3;
  const pressed = step === 2 || step === 5;
  const undo = step >= 4;
  const still = reducedMotion();

  // Cursor rests low on the right, travels to the button, and drifts a little while the result holds.
  const home = target ? { x: target.w * 0.86, y: target.h * 0.94 } : { x: 0, y: 0 };
  const at = !target ? home : onButton ? { x: target.x - 2, y: target.y - 2 } : step === 3 ? { x: target.x + 18, y: target.y + 26 } : home;

  return (
    <div aria-hidden className="w-full max-w-[600px]">
      <div
        className="overflow-hidden rounded-[12px] bg-raised shadow-[0_0_0_1px_rgb(23_23_23/0.06),0_16px_40px_-20px_rgb(23_23_23/0.25)]"
        style={{ WebkitMaskImage: "linear-gradient(to bottom, black 80%, transparent)", maskImage: "linear-gradient(to bottom, black 80%, transparent)" }}
      >
        <div className="flex h-9 items-center gap-1.5 border-b border-ink/5 px-3">
          <span className="size-2 rounded-full bg-g-100" />
          <span className="size-2 rounded-full bg-g-100" />
          <span className="size-2 rounded-full bg-g-100" />
          <span className="mx-auto h-2 w-40 rounded-full bg-g-50" />
        </div>
        <div className="flex">
          <div className="hidden w-[118px] shrink-0 flex-col gap-3 border-r border-ink/5 p-4 sm:flex">
            {[70, 52, 64, 44, 58, 48].map((w, i) => (
              <span key={i} className="h-2 rounded-full bg-g-50" style={{ width: `${w}%` }} />
            ))}
          </div>
          <div ref={root} className="relative min-w-0 flex-1 py-5">
            <div className="mb-4 flex items-center justify-between px-5">
              <span className="text-[12px] font-medium text-ink/64">Colour</span>
              <span className="h-2 w-16 rounded-full bg-g-50" />
            </div>
            <div className="flex flex-col gap-3 px-5">
              <div className="flex gap-1">
                {RAMP_STEPS.map((s) => {
                  const isFocus = s === focus;
                  const c = isFocus ? colour : ramp[s];
                  const level = contrastLevel(contrast(c, WHITE));
                  const pass = level === "AA" || level === "AAA";
                  return (
                    <div
                      key={s}
                      className="flex h-[88px] min-w-0 flex-1 flex-col justify-end rounded-[8px] p-1.5"
                      style={{
                        background: c,
                        transition: `background-color 600ms ${OUT}, transform 600ms ${OUT}`,
                        transform: isFocus && fixed ? "translateY(-4px)" : undefined,
                        boxShadow: isFocus ? "0 0 0 2px var(--color-paper), 0 0 0 3.5px var(--color-ink)" : undefined,
                      }}
                    >
                      <span className="hidden text-[10px] font-medium tabular-nums sm:block" style={{ color: s >= 500 || (isFocus && fixed) ? WHITE : "rgb(23 23 23 / 0.6)", transition: "color 400ms ease" }}>
                        {s}
                      </span>
                      <span className="mt-0.5 block size-1.5 rounded-full" style={{ background: pass ? "var(--color-pass)" : "var(--color-fail)", transition: "background-color 300ms ease" }} />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-3 rounded-[12px] bg-raised px-3 py-2.5 shadow-ring">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="hidden h-7 shrink-0 items-center rounded-[6px] px-2 text-[12px] font-semibold text-white sm:flex" style={{ background: colour, transition: `background-color 600ms ${OUT}` }}>
                    Aa
                  </span>
                  <span className="truncate text-help">
                    {focus} · <span className="tabular-nums">{ratio.toFixed(2)}</span>:1
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className={`lp-swap rounded-full px-2 py-0.5 text-[12px] font-medium transition-colors duration-300 ${fixed ? "bg-pass/10 text-pass" : "bg-fail/10 text-fail"}`}>
                    <span data-on={!fixed}>Fails AA</span>
                    <span data-on={fixed}>Passes AA</span>
                  </span>
                  <span
                    ref={btn}
                    className="rounded-full bg-ink px-2.5 py-0.5 text-[12px] font-medium text-paper"
                    style={{ transform: pressed ? "scale(0.94)" : "scale(1)", transition: `transform 140ms ${OUT}` }}
                  >
                    <span className="lp-swap">
                      <span data-on={!fixed}>Fix</span>
                      <span data-on={fixed && !undo} className="flex items-center gap-1">
                        <Tick />
                        Fixed
                      </span>
                      <span data-on={fixed && undo}>Undo</span>
                    </span>
                  </span>
                </span>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2.5 px-5">
              <span className="h-2 w-2/3 rounded-full bg-g-50" />
              <span className="h-2 w-1/2 rounded-full bg-g-50" />
            </div>

            {target && !still && (
              <div
                className="pointer-events-none absolute left-0 top-0"
                style={{ transform: `translate(${at.x}px, ${at.y}px)`, transition: `transform ${step === 1 || step === 0 ? 750 : 900}ms ${IN_OUT}` }}
              >
                <Cursor pressed={pressed} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Dark mode: the light and dark cards trade places ---------- */

function MiniCard() {
  return (
    <div
      style={{
        width: 168,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        background: v("color-background"),
        border: `1px solid ${v("color-border")}`,
        borderRadius: v("card-radius"),
        boxShadow: v("card-shadow"),
      }}
    >
      <Mark size={18} />
      <Skel w="80%" h={7} tone="mid" />
      <Skel w="55%" h={7} />
      <Button size="sm" style={{ alignSelf: "flex-start", marginTop: 2 }}>
        Continue
      </Button>
    </div>
  );
}

// light in front · part · dark in front · part
const DARK_STEPS = [2400, 420, 2400, 420];
const SEAT = {
  front: "translate(-24%, 20px) rotate(2deg)",
  back: "translate(-76%, -4px) rotate(-3deg) scale(0.96)",
  frontOut: "translate(8%, 26px) rotate(7deg)",
  backOut: "translate(-108%, -8px) rotate(-7deg) scale(0.96)",
};

function DarkArt() {
  const root = useRef<HTMLDivElement>(null);
  const step = useLoop(root, DARK_STEPS, 2);
  const config = cfg("fresh");
  // Which card is in front. It changes while the two are apart, so they never pass through each other.
  const darkFront = step === 1 || step === 2;
  const parting = step === 1 || step === 3;
  const seat = (front: boolean) => (parting ? (front ? SEAT.frontOut : SEAT.backOut) : front ? SEAT.front : SEAT.back);
  const motion = `transform ${parting ? 420 : 620}ms ${IN_OUT}`;
  return (
    <div ref={root} aria-hidden className="relative h-full min-h-[200px] w-full">
      <Scope config={config} className="absolute left-1/2 top-1/2 -mt-[70px]" style={{ zIndex: darkFront ? 1 : 2 }}>
        <div style={{ transform: seat(!darkFront), transition: motion }}>
          <MiniCard />
        </div>
      </Scope>
      <Scope config={config} dark className="absolute left-1/2 top-1/2 -mt-[70px]" style={{ zIndex: darkFront ? 2 : 1 }}>
        <div style={{ transform: seat(darkFront), transition: motion }}>
          <MiniCard />
        </div>
      </Scope>
    </div>
  );
}

/* ---------- Brands: a brand switcher steps through three brands ---------- */

const BRANDS = [
  { id: "calm", label: "Main" },
  { id: "playful", label: "Kids" },
  { id: "luxe", label: "Studio" },
];
const BRAND_STEPS = [1900, 1900, 1900];

function BrandsArt() {
  const root = useRef<HTMLDivElement>(null);
  const active = useLoop(root, BRAND_STEPS, 0);
  const W = 64;
  return (
    <div ref={root} aria-hidden className="flex flex-col items-center gap-4">
      {/* Concentric: outer 10 = inner 8 + 2 padding. Equal widths, so the indicator just slides. */}
      <div className="relative flex rounded-[10px] bg-g-50 p-0.5">
        <span className="absolute left-0.5 top-0.5 h-7 rounded-[8px] bg-raised shadow-btn" style={{ width: W, transform: `translateX(${active * W}px)`, transition: `transform 420ms ${IN_OUT}` }} />
        {BRANDS.map((b, i) => (
          <span key={b.id} className="relative flex h-7 items-center justify-center text-[12px] font-medium" style={{ width: W, color: i === active ? "var(--color-ink)" : "color-mix(in srgb, var(--color-ink) 50%, transparent)", transition: "color 300ms ease" }}>
            {b.label}
          </span>
        ))}
      </div>
      <div className="flex flex-col items-center gap-2">
        {BRANDS.map((b, i) => (
          <Scope key={b.id} config={cfg(b.id)}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                opacity: i === active ? 1 : 0.32,
                filter: i === active ? "none" : "saturate(0.4)",
                transform: i === active ? "scale(1)" : "scale(0.97)",
                transition: `opacity 420ms ${OUT}, filter 420ms ${OUT}, transform 420ms ${OUT}`,
              }}
            >
              <Button size="sm">Get started</Button>
              <Button size="sm" variant="secondary">
                Learn more
              </Button>
            </div>
          </Scope>
        ))}
      </div>
    </div>
  );
}

/* ---------- Import: an address is typed, then the brand is found ---------- */

const SITE = "yourclient.com";
// empty · typing · reading · found (hold) · clearing
const IMPORT_STEPS = [700, 1200, 1000, 2800, 450];

function ImportArt() {
  const root = useRef<HTMLDivElement>(null);
  const step = useLoop(root, IMPORT_STEPS, 3);
  const [typed, setTyped] = useState(0);

  // Type the address a character at a time during the typing step.
  useEffect(() => {
    if (step !== 1) return;
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      setTyped(n);
      if (n >= SITE.length) clearInterval(t);
    }, 1000 / SITE.length);
    return () => clearInterval(t);
  }, [step]);

  const shown = step === 0 ? 0 : step === 1 ? typed : SITE.length;
  const reading = step === 2;
  const found = step === 3;
  const clearing = step === 4;
  const ramp = useMemo(() => generateRamp(cfg("bold").color.accent).ramp, []);
  const colours = [ramp[100], ramp[300], ramp[500], ramp[700], "#1c1917"];

  return (
    <div ref={root} aria-hidden className="flex w-full max-w-[270px] flex-col gap-2.5">
      <div className="flex h-9 items-center gap-2 rounded-[10px] bg-raised px-3 shadow-ring">
        <span className="size-2 shrink-0 rounded-full bg-g-300" />
        <span className="flex min-w-0 items-center text-help text-ink/80" style={{ opacity: clearing ? 0 : 1, transition: "opacity 300ms ease" }}>
          <span className="truncate">{SITE.slice(0, shown)}</span>
          {step <= 1 && <span className="lp-caret ml-px h-4 w-px bg-ink" />}
        </span>
      </div>
      <div className="flex flex-col gap-2 rounded-[12px] bg-raised p-3 shadow-ring">
        <span className="flex h-4 items-center gap-1.5 text-[12px] font-medium text-ink/50">
          {reading ? (
            <>
              <Spinner /> Reading the page…
            </>
          ) : (
            "Found"
          )}
        </span>
        <div className="flex gap-1">
          {colours.map((c, i) => (
            <span
              key={c}
              className="h-6 flex-1 rounded-[6px]"
              style={{
                background: found ? c : "var(--color-g-50)",
                transform: found ? "scale(1)" : "scale(0.92)",
                transition: `background-color 360ms ${OUT} ${found ? i * 70 : 0}ms, transform 420ms ${OUT} ${found ? i * 70 : 0}ms`,
              }}
            />
          ))}
        </div>
        <span className="flex h-5 items-center gap-2 text-help" style={{ opacity: found ? 1 : 0, transform: found ? "none" : "translateY(3px)", transition: `opacity 300ms ${OUT} 380ms, transform 400ms ${OUT} 380ms` }}>
          <span className="font-semibold" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
            Ag
          </span>
          <span className="truncate text-ink/64">Bricolage Grotesque</span>
        </span>
      </div>
    </div>
  );
}

/* ---------- Live: the link is copied, then someone opens it ---------- */

// idle · press Copy · copied · a viewer joins (hold) · they leave
const LIVE_STEPS = [1600, 180, 1100, 2800, 600];

function LiveArt() {
  const root = useRef<HTMLDivElement>(null);
  const step = useLoop(root, LIVE_STEPS, 3);
  const pressed = step === 1;
  const copied = step === 2;
  const viewing = step === 3;
  return (
    <div ref={root} aria-hidden className="flex w-full max-w-[330px] flex-col gap-2.5">
      <div className="flex items-center gap-2 rounded-[12px] bg-raised p-1.5 pl-3 shadow-ring">
        <span className="relative flex size-2 shrink-0">
          <span className="absolute inset-0 rounded-full bg-pass" />
          <span className="tc-live-ping absolute inset-0 rounded-full bg-pass" />
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink/64">…/share/k3x9t2</span>
        <span className="shrink-0 rounded-[8px] bg-ink px-2.5 py-1 text-[12px] font-medium text-paper" style={{ transform: pressed ? "scale(0.94)" : "scale(1)", transition: `transform 140ms ${OUT}` }}>
          <span className="lp-swap">
            <span data-on={!copied}>Copy</span>
            <span data-on={copied} className="flex items-center gap-1">
              <Tick />
              Copied
            </span>
          </span>
        </span>
      </div>
      <div className="flex h-11 items-center justify-between gap-3 rounded-[12px] bg-raised px-3 shadow-ring">
        <span className="flex items-center">
          <span className="flex size-6 items-center justify-center rounded-full bg-g-100 text-[11px] font-semibold text-ink/64 ring-2 ring-raised">A</span>
          <span
            className="-ml-1.5 flex size-6 items-center justify-center rounded-full text-[11px] font-semibold text-white ring-2 ring-raised"
            style={{ background: "#0f9f6e", opacity: viewing ? 1 : 0, transform: viewing ? "translateX(0) scale(1)" : "translateX(-6px) scale(0.8)", transition: `opacity 300ms ${OUT}, transform 420ms ${OUT}` }}
          >
            M
          </span>
        </span>
        <span className="lp-swap text-right text-[12px] font-medium text-ink/64">
          <span data-on={!viewing}>Only you</span>
          <span data-on={viewing} className="text-ink">
            Mia is viewing
          </span>
        </span>
      </div>
    </div>
  );
}

/* ---------- Type: the scale ratio changes and the headings follow ---------- */

const RATIOS = [
  { name: "Minor third", r: 1.2 },
  { name: "Major third", r: 1.25 },
  { name: "Perfect fourth", r: 1.333 },
];
const TYPE_STEPS = [2200, 2200, 2200];

function TypeArt() {
  const root = useRef<HTMLDivElement>(null);
  const step = useLoop(root, TYPE_STEPS, 2);
  const base = 13;
  return (
    <div ref={root} aria-hidden className="w-full">
      <Scope config={cfg("editorial")} style={{ color: v("color-foreground") }}>
        <div className="mb-3 flex items-center gap-2 pl-9">
          <span className="rounded-full bg-g-50 px-2 py-0.5 font-sans text-[11px] font-medium text-ink/64">
            <span className="lp-swap">
              {RATIOS.map((x, i) => (
                <span key={x.name} data-on={i === step}>
                  {x.name} · {x.r}
                </span>
              ))}
            </span>
          </span>
        </div>
        {/* One layer per ratio, crossfaded: sizes never animate, so the text never re-lays out. */}
        <div className="grid">
          {RATIOS.map(({ name, r }, i) => {
            const on = i === step;
            const rows = [
              { s: "h1", sample: "Quiet", size: base * r ** 4 },
              { s: "h3", sample: "Quiet type", size: base * r ** 2 },
              { s: "h5", sample: "Quiet type, set well", size: base * r },
            ] as const;
            return (
              <div
                key={name}
                className="flex flex-col gap-1 [grid-area:1/1]"
                style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(4px)", transition: `opacity 450ms ${OUT}, transform 600ms ${OUT}` }}
              >
                {rows.map(({ s, sample, size }) => (
                  <div key={s} style={{ display: "flex", alignItems: "baseline", gap: 12, whiteSpace: "nowrap", overflow: "hidden" }}>
                    <span className="w-6 shrink-0 font-sans text-[11px] font-medium uppercase text-ink/40">{s}</span>
                    <span style={{ ...text(s), fontSize: size, lineHeight: 1.15 }}>{sample}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </Scope>
    </div>
  );
}

/* ---------- Radius: the padding grows and the corner follows ---------- */

const RADIUS_STEPS = [2000, 2000];

function RadiusArt() {
  const root = useRef<HTMLDivElement>(null);
  const big = useLoop(root, RADIUS_STEPS, 1) === 1;
  const ease = `600ms ${IN_OUT}`;
  return (
    <div ref={root} aria-hidden className="flex items-center gap-5">
      {/* Two outer shapes (padding 12 → radius 28, padding 20 → radius 36) trade places with
          opacity and scale only, so nothing re-lays out. */}
      <div className="relative p-5">
        <span className="absolute inset-0 rounded-[36px] bg-g-100" style={{ opacity: big ? 1 : 0, transform: big ? "scale(1)" : "scale(0.94)", transition: `opacity ${ease}, transform ${ease}` }} />
        <span className="absolute inset-2 rounded-[28px] bg-g-100" style={{ opacity: big ? 0 : 1, transform: big ? "scale(1.04)" : "scale(1)", transition: `opacity ${ease}, transform ${ease}` }} />
        <div className="relative rounded-[16px] bg-g-50 p-2">
          <div className="flex h-[64px] w-[96px] items-end rounded-[8px] bg-raised p-2.5 shadow-ring">
            <span className="block h-1.5 w-3/5 rounded-full bg-g-100" />
          </div>
        </div>
      </div>
      <div className="hidden shrink-0 flex-col gap-2 whitespace-nowrap font-mono text-[12px] text-ink/64 sm:flex">
        <span>
          <span className="lp-swap tabular-nums">
            <span data-on={!big}>28</span>
            <span data-on={big} className="text-ink">
              36
            </span>
          </span>{" "}
          <span className="text-ink/40">=</span> 16 <span className="text-ink/40">+</span>{" "}
          <span className="lp-swap tabular-nums">
            <span data-on={!big}>12</span>
            <span data-on={big} className="text-ink">
              20
            </span>
          </span>
        </span>
        <span>
          16 <span className="text-ink/40">=</span> 8 <span className="text-ink/40">+</span> 8
        </span>
        <span className="text-ink">8</span>
      </div>
    </div>
  );
}

"use client";

import { applyMode, buildTokens, defaultConfig, resolveTree, toCSS, toCssVariables, toTailwind, type SystemConfig } from "@tokencraft/core";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button, Skel, text, v } from "../preview/kit";
import { BrandClaude, BrandFigma, BrandShadcn, CodeLine } from "../icons";
import { Cursor, IN_OUT, OUT, Scope, Spinner, Tick, cfg, reducedMotion, useLoop } from "./shared";

/**
 * Exports, after navattic.com's product rows: ruled rows, words on the left, a scene on the
 * right running off the edge. Each scene is the same system ("Acme", the Fresh fintech mood)
 * arriving in a different tool, and plays one short story while on screen.
 * The section is the page's one dark band.
 */

/**
 * "Acme" (the Fresh fintech mood's type, spacing and corners), with its accent set to suit
 * each platform: Claude's orange in Claude, Figma's blue in Figma, near-black elsewhere.
 */
const ACCENT = { claude: "#d97757", figma: "#0d99ff", ink: "#171717" } as const;
function acme(accent: string = ACCENT.ink): SystemConfig {
  const c = structuredClone(cfg("fresh"));
  c.color.accent = accent;
  c.color.neutralTint = 0;
  return c;
}
const ACME = () => acme();
const OPEN = "/app";

interface Row {
  icon: ReactNode;
  label: string;
  title: string;
  body: string;
  link?: string;
  soon?: boolean;
  scene: ReactNode;
}

const ROWS: Row[] = [
  {
    icon: <BrandClaude size={14} />,
    label: "Claude",
    title: "Claude designs with your system.",
    body: "Connect TokenCraft once and Claude can list your systems and read their tokens, so what it builds already looks like yours.",
    link: "Connect Claude",
    scene: <ClaudeScene />,
  },
  {
    icon: <BrandFigma size={14} />,
    label: "Figma",
    title: "Variables and styles, straight into Figma.",
    body: "The plugin creates colour, spacing and radius variables with light, dark and brand modes, plus text and shadow styles.",
    link: "Get the plugin",
    scene: <FigmaScene />,
  },
  {
    icon: <CodeLine size={14} />,
    label: "Code",
    title: "CSS, Tailwind and design tokens.",
    body: "Download CSS variables, a Tailwind v4 theme, or design tokens in the standard JSON format that any token tool can read.",
    link: "See the exports",
    scene: <CodeScene />,
  },
  {
    icon: <BrandShadcn size={14} />,
    label: "shadcn/ui",
    title: "One command for shadcn/ui.",
    body: "Paste one line and every shadcn component in your project picks up your colours, radius and fonts.",
    link: "Try it",
    scene: <ShadcnScene />,
  },
  {
    icon: <PaperGlyph />,
    label: "Paper",
    title: "Paper is next.",
    body: "Send a system to Paper and start designing with your tokens already in place.",
    soon: true,
    scene: <PaperScene />,
  },
];

export function ExportsSection({ eyebrow, title }: { eyebrow: ReactNode; title: ReactNode }) {
  return (
    <section id="exports" className="lp-dark mt-28 scroll-mt-16 bg-paper py-28 text-ink sm:mt-36 sm:py-36">
      <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10">
        {eyebrow}
        {title}
        {/* One ruled block: rows separated by hatched bands, as on navattic.com. */}
        <div className="mt-12 overflow-hidden rounded-[20px] shadow-[0_0_0_1px_var(--color-g-100)]">
          {ROWS.map((r, i) => (
            <div key={r.label}>
              {i > 0 && <div aria-hidden className="lp-hatch h-10 border-y border-g-100 sm:h-14" />}
              <ExportRow row={r} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ExportRow({ row }: { row: Row }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2">
      <div data-reveal="" className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-12">
        <p className="flex items-center gap-2 text-[14px] font-medium text-ink/80">
          <span className="flex size-6 items-center justify-center rounded-[7px] bg-g-50 text-ink">{row.icon}</span>
          {row.label}
          {row.soon && <span className="rounded-full bg-g-50 px-2 py-0.5 text-[12px] font-medium text-ink/64">Coming soon</span>}
        </p>
        <h3 className="mt-5 max-w-[460px] text-balance text-[28px] font-medium leading-[34px] tracking-[-0.025em] sm:text-[34px] sm:leading-[40px]">{row.title}</h3>
        <p className="mt-4 max-w-[460px] text-[15px] leading-[24px] text-ink/56">{row.body}</p>
        {row.link && (
          <a href={OPEN} className="tc-press group mt-7 inline-flex h-9 w-fit items-center gap-1 rounded-[10px] bg-raised px-3 text-[14px] font-medium text-ink shadow-btn">
            {row.link}
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className="lp-arrow">
              <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        )}
      </div>
      <SceneFrame dim={row.soon}>{row.scene}</SceneFrame>
    </div>
  );
}

/**
 * Scenes are composed once at a fixed size (STAGE) and scaled to their panel, so a phone
 * sees the same composition as a laptop instead of a crop through its words.
 */
const STAGE = { w: 600, h: 440 };

function SceneFrame({ children, dim = false }: { children: ReactNode; dim?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, Math.max(0.6, el.clientWidth / STAGE.w)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative overflow-hidden border-g-100 lg:border-l" style={{ height: STAGE.h * scale }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: STAGE.w, height: STAGE.h, transform: `scale(${scale})`, opacity: dim ? 0.7 : 1 }}>
        {children}
      </div>
    </div>
  );
}

function PaperGlyph() {
  // A plain page shape: Paper has no mark here, and we don't invent one.
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path d="M4 2.5h5.5L12 5v8.5H4z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- Frame: a window hung from the top-left, running off right and bottom ---------- */

function Hung({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`absolute left-[60px] top-14 w-[640px] overflow-hidden rounded-[14px] shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_30px_60px_-24px_rgb(0_0_0/0.6)] ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

function Dots({ light = true }: { light?: boolean }) {
  const c = light ? "bg-black/10" : "bg-white/15";
  return (
    <span className="flex gap-1.5">
      <span className={`size-2.5 rounded-full ${c}`} />
      <span className={`size-2.5 rounded-full ${c}`} />
      <span className={`size-2.5 rounded-full ${c}`} />
    </span>
  );
}

/* ---------- Claude: asks for a card, reads the system, answers in Acme's style ---------- */

// asked · reading the system · read · answer arrives (hold) · next chat
const CLAUDE_STEPS = [1100, 1300, 450, 3400, 500];

function ClaudeScene() {
  const root = useRef<HTMLDivElement>(null);
  const step = useLoop(root, CLAUDE_STEPS, 3);
  const reading = step === 1;
  const read = step >= 2 && step <= 3;
  const answered = step === 3;
  const leaving = step === 4;
  return (
    <div ref={root} aria-hidden className="absolute inset-0">
      <Hung className="bg-[#faf9f5] text-[#29261b]">
        <div className="flex h-10 items-center gap-3 border-b border-black/5 px-4">
          <Dots />
          <span className="mx-auto flex items-center gap-1.5 text-[12px] font-medium text-black/50">
            <BrandClaude size={12} /> Pricing card
          </span>
        </div>
        <div className="flex max-w-[470px] flex-col gap-3 p-5" style={{ opacity: leaving ? 0 : 1, transition: "opacity 400ms ease" }}>
          <div className="self-end rounded-[14px] bg-[#f0eee6] px-3.5 py-2.5 text-[14px] leading-[20px]">Make a pricing card with my Acme system.</div>
          {/* The tool call: TokenCraft's connector reads the system. */}
          <div
            className="flex w-fit items-center gap-2 rounded-[10px] border border-black/10 bg-white px-3 py-2 text-[13px]"
            style={{ opacity: step >= 1 ? 1 : 0, transform: step >= 1 ? "none" : "translateY(4px)", transition: `opacity 300ms ${OUT}, transform 400ms ${OUT}` }}
          >
            <span className="font-mono text-[12px] text-black/56">get_design_system</span>
            <span className="text-black/30">·</span>
            <span className="flex items-center gap-1.5 font-medium">
              {reading ? <Spinner /> : read ? <span className="text-[#d97757]"><Tick size={12} /></span> : null}
              Acme
            </span>
          </div>
          <div style={{ opacity: answered ? 1 : 0, transform: answered ? "none" : "translateY(6px)", transition: `opacity 400ms ${OUT}, transform 500ms ${OUT}` }}>
            <p className="mb-2.5 text-[14px] leading-[20px]">Here it is, using Acme’s colours, type and corners:</p>
            <Scope config={acme(ACCENT.claude)} className="w-[260px]">
              <PricingCard />
            </Scope>
          </div>
        </div>
      </Hung>
    </div>
  );
}

function PricingCard() {
  return (
    <div style={{ background: v("color-background"), border: `1px solid ${v("color-border")}`, borderRadius: v("card-radius"), padding: 16, display: "flex", flexDirection: "column", gap: 10, color: v("color-foreground"), boxShadow: v("card-shadow") }}>
      <span style={{ ...text("body-sm"), color: v("color-accent-700"), fontWeight: 600 }}>Pro</span>
      <span style={{ ...text("h3"), fontSize: 30, lineHeight: 1.1 }}>
        $24<span style={{ ...text("body-sm"), color: v("color-muted-foreground") }}> /month</span>
      </span>
      <Skel w="72%" h={7} />
      <Button style={{ justifyContent: "center" }}>Upgrade</Button>
    </div>
  );
}

/* ---------- Figma: the frame's variable mode flips from Light to Dark ---------- */

// light · cursor to the mode chip · press · dark (hold) · press again
const FIGMA_STEPS = [1800, 750, 180, 2600, 750, 180];

/** The Figma table shows the scene system's real light and dark values. */
function figmaVariables(): Array<[string, string, string]> {
  const config = acme(ACCENT.figma);
  const tree = buildTokens(config);
  const light = toCssVariables(resolveTree(tree));
  const dark = toCssVariables(resolveTree(applyMode(tree, "dark")));
  const hex = (x: string | undefined) => (x ?? "").toUpperCase();
  return [
    ["color/accent", hex(light["--color-accent"]), hex(dark["--color-accent"])],
    ["color/background", hex(light["--color-background"]), hex(dark["--color-background"])],
    ["spacing/md", light["--spacing-md"]!.replace("px", ""), dark["--spacing-md"]!.replace("px", "")],
    ["radius/md", light["--radius-md"]!.replace("px", ""), dark["--radius-md"]!.replace("px", "")],
  ];
}

function FigmaScene() {
  const root = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const step = useLoop(root, FIGMA_STEPS, 3);
  const dark = step >= 3 && step <= 4;
  const pressed = step === 2 || step === 5;
  const onChip = step === 1 || step === 2 || step === 4 || step === 5;
  const at = useAnchor(root, chip);
  const still = reducedMotion();
  const variables = useMemo(() => figmaVariables(), []);
  const figmaSystem = useMemo(() => acme(ACCENT.figma), []);
  const home = at ? { x: at.w * 0.72, y: at.h * 0.9 } : null;
  const pos = !at ? null : onChip ? { x: at.x, y: at.y } : step === 3 ? { x: at.x + 24, y: at.y + 34 } : home!;

  return (
    <div aria-hidden className="absolute inset-0">
      <Hung className="bg-[#f5f5f5]">
        <div className="flex h-10 items-center gap-3 border-b border-black/5 bg-white px-4">
          <Dots />
          <span className="mx-auto flex items-center gap-1.5 text-[12px] font-medium text-black/50">
            <BrandFigma size={12} /> Acme · Components
          </span>
        </div>
        <div ref={root} className="relative flex h-[420px]">
          {/* Local variables */}
          <div className="w-[220px] shrink-0 border-r border-black/5 bg-white">
            <div className="flex h-10 items-center border-b border-black/5 px-3 text-[12px] font-medium text-black/80">Local variables</div>
            <div className="grid grid-cols-[1fr_64px] px-3 py-2 text-[11px] text-black/40">
              <span>Name</span>
              <span className="lp-swap">
                <span data-on={!dark}>Light</span>
                <span data-on={dark}>Dark</span>
              </span>
            </div>
            {variables.map(([name, light, darkV]) => {
              const val = dark ? darkV : light;
              const isColour = val.startsWith("#");
              return (
                <div key={name} className="grid h-8 grid-cols-[1fr_64px] items-center px-3 text-[12px] text-black/80">
                  <span className="truncate">{name}</span>
                  <span className="flex items-center gap-1.5 font-mono text-[11px]">
                    {isColour && <span className="size-3 rounded-[3px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ background: val, transition: "background-color 400ms ease" }} />}
                    {isColour ? val.slice(1) : val}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Canvas: a frame using the variables, with its mode chip */}
          <div className="relative flex-1 p-8 pl-10">
            <span className="mb-1.5 flex items-center gap-2 text-[11px] text-black/50">
              Checkout
              <span ref={chip} className="rounded-[5px] bg-[#e5f4ff] px-1.5 py-0.5 font-medium text-[#007be5]" style={{ transform: pressed ? "scale(0.94)" : "scale(1)", transition: `transform 140ms ${OUT}` }}>
                <span className="lp-swap">
                  <span data-on={!dark}>Light</span>
                  <span data-on={dark}>Dark</span>
                </span>
              </span>
            </span>
            <div className="relative w-[230px]">
              <Scope config={figmaSystem} className="tc-alive absolute inset-0" style={{ opacity: dark ? 0 : 1, transition: "opacity 450ms ease" }}>
                <CheckoutCard />
              </Scope>
              <Scope config={figmaSystem} dark className="tc-alive" style={{ opacity: dark ? 1 : 0, transition: "opacity 450ms ease" }}>
                <CheckoutCard />
              </Scope>
            </div>
          </div>
          {pos && !still && (
            <div className="pointer-events-none absolute left-0 top-0" style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: `transform 750ms ${IN_OUT}` }}>
              <Cursor pressed={pressed} />
            </div>
          )}
        </div>
      </Hung>
    </div>
  );
}

function CheckoutCard() {
  return (
    <div style={{ background: v("color-background"), border: `1px solid ${v("color-border")}`, borderRadius: v("card-radius"), padding: 16, display: "flex", flexDirection: "column", gap: 10, color: v("color-foreground") }}>
      <span style={{ ...text("body-md"), fontWeight: 600 }}>Pay $24</span>
      <Skel w="100%" h={26} style={{ borderRadius: v("radius-field") }} />
      <Skel w="100%" h={26} style={{ borderRadius: v("radius-field") }} />
      <Button style={{ justifyContent: "center" }}>Pay now</Button>
    </div>
  );
}

/** Where `target` sits inside `root`, kept current on resize. */
function useAnchor(root: React.RefObject<HTMLElement | null>, target: React.RefObject<HTMLElement | null>) {
  const [at, setAt] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = root.current;
      const r = el?.getBoundingClientRect();
      const t = target.current?.getBoundingClientRect();
      if (!el || !r || !t) return;
      // The scene may be scaled to fit its panel: measure in its own (unscaled) pixels.
      const k = r.width / el.offsetWidth || 1;
      setAt({ x: (t.left - r.left + t.width / 2) / k - 2, y: (t.top - r.top + t.height / 2) / k - 2, w: el.offsetWidth, h: el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, [root, target]);
  return at;
}

/* ---------- Code: the real CSS and Tailwind exports, tab to tab ---------- */

// css · cursor to the Tailwind tab · press · tailwind (hold) · back to css · press
const CODE_STEPS = [2600, 700, 160, 2600, 700, 160];
const WANT = [
  "--color-background:",
  "--color-foreground:",
  "--color-accent:",
  "--color-accent-100:",
  "--color-accent-700:",
  "--color-border:",
  "--spacing-sm:",
  "--spacing-md:",
  "--radius-md:",
  "--radius-lg:",
  "--font-family-heading:",
  "--font-heading:",
];

function exportLines(content: string): string[] {
  const lines = content.split("\n");
  const picked = lines.filter((l) => WANT.some((w) => l.trim().startsWith(w))).slice(0, 11);
  // Keep the first family of a font stack, so no line runs off the window.
  return picked.map((l) => l.trim().replace(/("[^"]+"),.*;$/, "$1, …;"));
}

function CodeScene() {
  const root = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLSpanElement>(null);
  const tab0 = useRef<HTMLSpanElement>(null);
  const step = useLoop(root, CODE_STEPS, 0);
  const tw = step >= 3 && step <= 4;
  const pressed = step === 2 || step === 5;
  const target = step === 1 || step === 2 ? tab : step === 4 || step === 5 ? tab0 : null;
  const atTw = useAnchor(root, tab);
  const atCss = useAnchor(root, tab0);
  const still = reducedMotion();

  const files = useMemo(() => {
    // A fixed record (no clock), so the page can be prerendered.
    const sys = { id: "acme", name: "Acme", slug: "acme", schemaVersion: 1 as const, createdAt: "", updatedAt: "", config: ACME() };
    return { css: exportLines(toCSS(sys).content), tw: exportLines(toTailwind(sys).content) };
  }, []);

  const at = target === tab ? atTw : target === tab0 ? atCss : null;
  const rest = atCss ? { x: atCss.w * 0.62, y: atCss.h * 0.86 } : null;
  const pos = at ? { x: at.x, y: at.y } : rest;

  return (
    <div aria-hidden className="absolute inset-0">
      <Hung className="bg-[#1b1a18] text-[#e7e5e1]">
        <div ref={root} className="relative">
          <div className="flex h-10 items-center gap-3 border-b border-white/5 px-4">
            <Dots light={false} />
          </div>
          <div className="flex h-9 items-end gap-1 border-b border-white/5 px-3 font-mono text-[12px]">
            <span ref={tab0} className={`rounded-t-[6px] px-3 py-2 transition-colors duration-200 ${!tw ? "bg-white/[0.06] text-white" : "text-white/40"}`} style={{ transform: pressed && target === tab0 ? "scale(0.96)" : undefined, transition: `transform 140ms ${OUT}` }}>
              acme.css
            </span>
            <span ref={tab} className={`rounded-t-[6px] px-3 py-2 transition-colors duration-200 ${tw ? "bg-white/[0.06] text-white" : "text-white/40"}`} style={{ transform: pressed && target === tab ? "scale(0.96)" : undefined, transition: `transform 140ms ${OUT}` }}>
              acme.tailwind.css
            </span>
          </div>
          <div className="relative h-[360px] p-5 font-mono text-[13px] leading-[24px]">
            <CodeBlock open={tw ? "@theme {" : ":root {"} lines={tw ? files.tw : files.css} k={tw ? "tw" : "css"} />
          </div>
          {pos && !still && (
            <div className="pointer-events-none absolute left-0 top-0" style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: `transform 700ms ${IN_OUT}` }}>
              <Cursor pressed={pressed} />
            </div>
          )}
        </div>
      </Hung>
    </div>
  );
}

function CodeBlock({ open, lines, k }: { open: string; lines: string[]; k: string }) {
  return (
    <div key={k} className="lp-code-in">
      <Line n={1}>
        <span className="text-[#e5b567]">{open.replace(" {", "")}</span> <span className="text-white/50">{"{"}</span>
      </Line>
      {lines.map((l, i) => {
        const [name, ...rest] = l.split(":");
        const value = rest.join(":").replace(/;$/, "").trim();
        const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : null;
        return (
          <Line key={l} n={i + 2}>
            {"  "}
            <span className="text-[#9cdcfe]">{name}</span>
            <span className="text-white/50">: </span>
            {hex && <span className="mr-1.5 inline-block size-2.5 translate-y-[1px] rounded-[2px]" style={{ background: hex, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.2)" }} />}
            <span className="text-[#ce9178]">{value}</span>
            <span className="text-white/50">;</span>
          </Line>
        );
      })}
      <Line n={lines.length + 2}>
        <span className="text-white/50">{"}"}</span>
      </Line>
    </div>
  );
}

function Line({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex whitespace-pre">
      <span className="w-8 shrink-0 select-none text-right text-white/20">{n}</span>
      <span className="pl-4">{children}</span>
    </div>
  );
}

/* ---------- shadcn/ui: one command, and the app takes on Acme ---------- */

const COMMAND = "npx shadcn add …/r/k3x9t2.json";
// ready · typing · installing · installed (hold) · back to before
const SHADCN_STEPS = [900, 1300, 1000, 3200, 600];

function shadcnDefault(): SystemConfig {
  // shadcn/ui's own neutral look: near-black primary, Inter, 8px corners.
  const c = defaultConfig();
  c.color.accent = "#171717";
  c.color.neutralTint = 0;
  c.typography.headingFamily = "Inter";
  c.typography.bodyFamily = "Inter";
  c.radius = { sm: 4, md: 8, lg: 10 };
  return c;
}

function ShadcnScene() {
  const root = useRef<HTMLDivElement>(null);
  const step = useLoop(root, SHADCN_STEPS, 3);
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (step !== 1) return;
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      setTyped(n);
      if (n >= COMMAND.length) clearInterval(t);
    }, 1200 / COMMAND.length);
    return () => clearInterval(t);
  }, [step]);
  const installed = step === 3;
  const shown = step === 0 ? 0 : step === 1 ? typed : COMMAND.length;
  const before = useMemo(() => toCssVariables(resolveTree(buildTokens(shadcnDefault()))), []);

  return (
    <div ref={root} aria-hidden className="absolute inset-0">
      <Hung className="bg-white">
        <div className="flex h-10 items-center gap-3 border-b border-black/5 px-4">
          <Dots />
          <span className="mx-auto h-5 w-44 rounded-full bg-black/[0.04]" />
        </div>
        <div className="flex h-[420px] items-start gap-6 bg-[#fafafa] py-8 pl-[240px]">
          <div className="w-[256px]">
            {installed ? (
              <Scope config={ACME()} className="tc-alive">
                <ProjectCard />
              </Scope>
            ) : (
              <div className="tc-alive" style={before as CSSProperties}>
                <ProjectCard />
              </div>
            )}
          </div>
        </div>
      </Hung>
      {/* The terminal: a satellite straddling the window's lower-left edge. */}
      <div className="absolute bottom-8 left-6 w-[262px] overflow-hidden rounded-[12px] bg-[#141413] font-mono text-[12px] leading-[20px] text-[#e7e5e1] shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_20px_40px_-12px_rgb(0_0_0/0.6)]">
        <div className="flex h-8 items-center border-b border-white/5 px-3">
          <Dots light={false} />
        </div>
        <div className="flex h-[96px] flex-col gap-0.5 p-3">
          <div className="flex min-w-0">
            <span className="text-white/70">$</span>
            <span className="ml-2 truncate">{COMMAND.slice(0, shown)}</span>
            {step <= 1 && <span className="lp-caret ml-px mt-[3px] h-3.5 w-[7px] bg-white/70" />}
          </div>
          {step === 2 && (
            <span className="flex items-center gap-2 text-white/60">
              <Spinner size={11} /> Installing theme…
            </span>
          )}
          <span className="text-white/80" style={{ opacity: installed ? 1 : 0, transition: `opacity 300ms ${OUT}` }}>
            <span className="text-white/70">✔</span> Updated src/app/globals.css
          </span>
          <span className="text-white/80" style={{ opacity: installed ? 1 : 0, transition: `opacity 300ms ${OUT} 120ms` }}>
            <span className="text-white/70">✔</span> Theme Acme installed
          </span>
        </div>
      </div>
    </div>
  );
}

function ProjectCard() {
  return (
    <div style={{ background: v("color-background"), border: `1px solid ${v("color-border")}`, borderRadius: v("card-radius"), padding: 20, display: "flex", flexDirection: "column", gap: 14, color: v("color-foreground"), boxShadow: v("card-shadow") }}>
      <div>
        <div style={{ ...text("body-lg"), fontWeight: 600 }}>Create project</div>
        <div style={{ ...text("body-sm"), color: v("color-muted-foreground"), marginTop: 2 }}>Deploy in one click.</div>
      </div>
      {["Name", "Framework"].map((l) => (
        <div key={l} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ ...text("body-xs"), fontWeight: 500 }}>{l}</span>
          <span style={{ height: 32, borderRadius: v("radius-field"), border: `1px solid ${v("color-border")}`, background: v("color-background") }} />
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <Button variant="secondary">Cancel</Button>
        <Button>Deploy</Button>
      </div>
    </div>
  );
}

/* ---------- Paper: coming soon, so a quiet still ---------- */

function PaperScene() {
  return (
    <div aria-hidden className="absolute inset-0">
      <Hung className="bg-[#f2f1ee]">
        <div className="flex h-10 items-center gap-3 border-b border-black/5 bg-white px-4">
          <Dots />
        </div>
        <div className="flex h-[420px]">
          <div className="w-[150px] shrink-0 border-r border-black/5 bg-white p-3">
            {[66, 50, 58, 44].map((w, i) => (
              <span key={i} className="mb-3 block h-2 rounded-full bg-black/[0.06]" style={{ width: `${w}%` }} />
            ))}
          </div>
          <div className="flex-1 p-10">
            <div className="h-[280px] w-[300px] rounded-[4px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06)]">
              <span className="block h-3 w-1/2 rounded-full bg-black/[0.08]" />
              <span className="mt-3 block h-2 w-3/4 rounded-full bg-black/[0.05]" />
              <span className="mt-2 block h-2 w-2/3 rounded-full bg-black/[0.05]" />
              <span className="mt-6 block h-24 rounded-[8px] bg-black/[0.04]" />
            </div>
          </div>
        </div>
      </Hung>
    </div>
  );
}

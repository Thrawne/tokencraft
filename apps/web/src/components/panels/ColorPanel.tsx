"use client";

import {
  RAMP_STEPS,
  STATE_NAMES,
  colorFamilyName,
  generateNeutralRamp,
  generateRamp,
  bestForeground,
  fixAllContrast,
  nearestPassingColor,
  type RampStep,
  type StateName,
  type TextOnColor,
} from "@tokencraft/core";
import { Check, MoreHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Refresh } from "../icons";
import { AddButton, ColorInput, DarkSlider, Field, GhostButton, StepChip } from "../ui";

/** Stable empty list, so store selectors don't return a new array on every read. */
const NONE: string[] = [];

const STATE_LABEL: Record<StateName, string> = {
  destructive: "Destructive",
  warning: "Warning",
  info: "Info",
  success: "Success",
};

/** The contrast check for a colour role's text pair (`<role>-foreground` on `<role>`). */
function useRoleCheck(role: "accent" | StateName) {
  const { contrast } = useSystem();
  return contrast.find((c) => c.foreground === `${role}-foreground` && c.background === role);
}

/**
 * "6.92 AA", amber when text on this colour misses AA, followed by a fix button (from the
 * design) that swaps in the closest colour that passes: same hue, nearest lightness.
 */
function ContrastBadge({ role }: { role: "accent" | StateName }) {
  const check = useRoleCheck(role);
  const update = useBuilder((s) => s.update);
  if (!check) return null;
  const fix = () => {
    const hex = nearestPassingColor(useBuilder.getState().config, role);
    if (!hex) return;
    update((d) => {
      if (role === "accent") d.color.accent = hex;
      else d.color.states[role] = hex;
    });
  };
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span
        title={`Text on this colour: ${check.ratio.toFixed(2)}:1 (${check.level})`}
        className={`text-[14px] tabular-nums tracking-[-0.01em] ${check.passes ? "text-g-400" : "text-warn"}`}
      >
        {check.ratio.toFixed(2)} {check.passes ? check.level : "AA"}
      </span>
      {!check.passes && (
        <button
          type="button"
          onClick={fix}
          aria-label="Fix contrast: use the closest colour that passes AA"
          title="Fix contrast: use the closest colour that passes AA"
          className="tc-press -mx-1 flex size-6 items-center justify-center rounded-[6px] text-warn hover:bg-warn/10"
        >
          <Refresh size={16} />
        </button>
      )}
    </span>
  );
}

/**
 * ⋯ menu beside a colour field: "Text on it: Auto / White / Dark". Auto picks whichever
 * contrasts more. Rendered in a portal because the colour field clips its overflow.
 */
function TextOnMenu({ role }: { role: "accent" | StateName }) {
  const value: TextOnColor = useBuilder((s) => s.config.color.textOn?.[role] ?? "auto");
  const update = useBuilder((s) => s.update);
  const { vars } = useSystem();
  const button = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const name = role === "accent" ? "accent" : STATE_LABEL[role].toLowerCase();

  useEffect(() => {
    if (!at) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setAt(null);
    const away = () => setAt(null);
    window.addEventListener("keydown", close);
    window.addEventListener("resize", away);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("resize", away);
    };
  }, [at]);

  const open = () => {
    const r = button.current!.getBoundingClientRect();
    setAt((cur) => (cur ? null : { top: r.bottom + 6, right: window.innerWidth - r.right }));
  };
  const choose = (v: TextOnColor) => {
    update((d) => {
      const next = { ...d.color.textOn, [role]: v };
      if (v === "auto") delete next[role];
      d.color.textOn = next;
    });
    setAt(null);
  };
  const bg = vars[`--color-${role}`];
  const options: Array<{ v: TextOnColor; label: string; help: string; fg?: string }> = [
    // Auto previews what auto would pick, even while White or Dark is forced.
    { v: "auto", label: "Auto", help: "Whichever contrasts more", fg: bg ? bestForeground(bg, ["#ffffff", vars["--color-neutral-900"]!]) : undefined },
    { v: "white", label: "White", help: "Always white text", fg: "#ffffff" },
    { v: "dark", label: "Dark", help: "Always dark text", fg: vars["--color-neutral-900"] },
  ];

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={open}
        aria-haspopup="menu"
        aria-expanded={Boolean(at)}
        aria-label={`Text on ${name}: ${value}`}
        title={`Text on ${name}`}
        className="tc-press -mr-1 flex size-6 shrink-0 items-center justify-center rounded-[6px] text-g-400 hover:bg-g-50 hover:text-g-900"
      >
        <MoreHorizontal size={16} />
      </button>
      {at &&
        createPortal(
          <>
            <button aria-hidden tabIndex={-1} className="fixed inset-0 z-40 cursor-default" onClick={() => setAt(null)} />
            <div
              role="menu"
              aria-label={`Text on ${name}`}
              className="tc-menu fixed z-50 flex w-60 origin-top-right flex-col rounded-[12px] bg-raised p-1 shadow-dialog"
              style={{ top: at.top, right: at.right }}
            >
              <span className="px-2 pb-1 pt-1.5 text-[12px] text-g-400">Text on {name}</span>
              {options.map((o) => (
                <button
                  key={o.v}
                  role="menuitemradio"
                  aria-checked={value === o.v}
                  onClick={() => choose(o.v)}
                  className="tc-press flex items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left hover:bg-g-50"
                >
                  <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[13px] font-semibold" style={{ background: bg, color: o.fg }}>
                    Aa
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[14px] leading-5 text-g-900">{o.label}</span>
                    <span className="truncate text-[12px] leading-4 text-g-400">{o.help}</span>
                  </span>
                  {value === o.v && <Check size={14} className="shrink-0 text-g-900" />}
                </button>
              ))}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}

function ContrastWarning({ role }: { role: "accent" | StateName }) {
  const check = useRoleCheck(role);
  const config = useBuilder((s) => s.config);
  // Only worth searching while it fails; a search is a few ms.
  const fixable = useMemo(() => (check && !check.passes ? nearestPassingColor(config, role) !== null : true), [check, config, role]);
  if (!check || check.passes) return null;
  return (
    <p className="-mt-1 text-[12px] leading-4 tracking-[-0.01em] text-warn">
      {fixable
        ? "Contrast is off for this colour. Click the icon to fix it."
        : "Contrast is off for this colour, and a step edit pins it. Reset edits, then fix it."}
    </p>
  );
}

/**
 * A scale as step chips. Click a swatch to edit that step; × removes the step from the
 * scale (except the step holding your own colour). Removed steps can be added back.
 */
function ScaleChips({ name, family, ramp, anchor }: { name: string; family: string; ramp: Record<number, string>; anchor?: RampStep }) {
  const overrides = useBuilder((s) => s.config.color.overrides);
  const removed = useBuilder((s) => s.config.color.removed ?? NONE);
  const update = useBuilder((s) => s.update);
  const [restoring, setRestoring] = useState(false);
  const gone = RAMP_STEPS.filter((st) => removed.includes(`${name}.${st}`) && st !== anchor);

  useEffect(() => {
    if (!restoring) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setRestoring(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [restoring]);

  return (
    <div className="flex flex-wrap gap-1.5">
      {RAMP_STEPS.filter((st) => !gone.includes(st)).map((step) => {
        const key = `${name}.${step}`;
        const value = overrides[key] ?? ramp[step]!;
        return (
          <StepChip
            key={step}
            name={`${family}-${step}`}
            color={value}
            customised={key in overrides}
            onEdit={(hex) => update((d) => void (d.color.overrides[key] = hex))}
            onRemove={step === anchor ? undefined : () => update((d) => void (d.color.removed = [...(d.color.removed ?? []), key]))}
            removeHint={step === anchor ? "This step is your colour itself, so it can’t be removed" : undefined}
          />
        );
      })}
      {gone.length > 0 && (
        <span className="relative">
          <AddButton label={`Add back (${gone.length})`} onClick={() => setRestoring((r) => !r)} />
          {restoring && (
            <>
              <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setRestoring(false)} />
              {/* Menu 12 → 4 padding → rows 8 (concentric). */}
              <ul role="menu" className="tc-menu absolute left-0 top-10 z-30 w-44 rounded-[12px] bg-raised p-1 shadow-dialog" style={{ transformOrigin: "top left" }}>
                {gone.map((st) => (
                  <li key={st}>
                    <button
                      role="menuitem"
                      onClick={() => update((d) => void (d.color.removed = (d.color.removed ?? []).filter((k) => k !== `${name}.${st}`)))}
                      className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left font-mono text-[13px] text-g-600 hover:bg-g-50"
                    >
                      <span className="size-4 rounded-[4px] shadow-ring" style={{ background: overrides[`${name}.${st}`] ?? ramp[st] }} />
                      {family}-{st}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </span>
      )}
    </div>
  );
}

function resetOverrides(prefix: string) {
  useBuilder.getState().update((d) => {
    for (const k of Object.keys(d.color.overrides)) if (k.startsWith(`${prefix}.`)) delete d.color.overrides[k];
  });
}

/** Chevron inside the state's hex field that switches which state is shown. */
/**
 * All four states in view, each with its colour dot: pick one to edit it below.
 * (Was a chevron inside the colour field, where the field's clipping hid its menu.)
 */
function StateTabs({ value, onChange }: { value: StateName; onChange: (s: StateName) => void }) {
  const states = useBuilder((s) => s.config.color.states);
  const { contrast } = useSystem();
  // Track 12 → 2px → items 10 (concentric), like the other segmented controls.
  return (
    <div role="tablist" aria-label="State colour" className="flex rounded-[12px] bg-g-50 p-0.5">
      {STATE_NAMES.map((s) => {
        const on = s === value;
        const failing = contrast.some((c) => c.background === s && !c.passes);
        return (
          <button
            key={s}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(s)}
            title={failing ? `${STATE_LABEL[s]}: text on it misses AA` : STATE_LABEL[s]}
            className={`tc-press flex h-8 min-w-0 flex-auto items-center justify-center gap-1.5 rounded-[10px] px-2 text-[13px] tracking-[-0.01em] ${
              on ? "bg-raised text-g-900 shadow-btn" : "text-g-500 hover:text-g-900"
            }`}
          >
            <span className="relative size-2.5 shrink-0 rounded-full" style={{ background: states[s] }}>
              {failing && <span aria-hidden className="absolute -right-1 -top-1 size-1.5 rounded-full bg-warn ring-2 ring-g-50" />}
            </span>
            <span className="truncate">{STATE_LABEL[s]}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * WCAG checks for light and the generated dark mode, with one button that fixes every
 * failing accent/state pair (nearest passing colour, same as each field's fix icon).
 */
function ContrastField() {
  const { contrast, darkContrast } = useSystem();
  const dark = useBuilder((s) => s.dark);
  const update = useBuilder((s) => s.update);
  // Follows the canvas Dark Mode toggle until you pick a tab here.
  const [picked, setMode] = useState<"light" | "dark" | null>(null);
  const mode = picked ?? (dark ? "dark" : "light");
  const list = mode === "dark" ? darkContrast : contrast;
  const failing = (l: typeof contrast) => l.filter((c) => !c.passes);
  const config = useBuilder((s) => s.config);
  // A few builds per fix search; recomputed only when the config changes.
  const fixable = useMemo(() => fixAllContrast(config).changes.length, [config]);
  const [fixed, setFixed] = useState<string | null>(null);

  const fixAll = () => {
    const { config, changes } = fixAllContrast(useBuilder.getState().config);
    if (!changes.length) return;
    update((d) => {
      d.color.accent = config.color.accent;
      d.color.states = config.color.states;
    });
    setFixed(changes.map((c) => (c.role === "accent" ? "accent" : STATE_LABEL[c.role].toLowerCase())).join(", "));
    setTimeout(() => setFixed(null), 3000);
  };

  const count = (l: typeof contrast) => failing(l).length;
  return (
    <Field
      label="Contrast"
      help="WCAG checks on the colour pairs your UI renders, in light and in the generated dark mode."
      aside={
        fixable > 0 ? (
          <button onClick={fixAll} className="tc-press flex h-7 items-center gap-1.5 rounded-[8px] px-2 text-[12px] text-warn hover:bg-warn/10" title="Nudge each failing accent/state colour to the closest one that passes AA">
            <Refresh size={14} /> Fix all
          </button>
        ) : (
          <span className={`text-[12px] ${count(contrast) + count(darkContrast) ? "text-warn" : "text-pass"}`}>
            {count(contrast) + count(darkContrast) ? `${count(contrast) + count(darkContrast)} below AA` : "All pass"}
          </span>
        )
      }
    >
      <div role="tablist" aria-label="Contrast mode" className="flex self-start rounded-[10px] bg-g-50 p-0.5">
        {(["light", "dark"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`tc-press flex h-7 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] ${mode === m ? "bg-raised text-g-900 shadow-btn" : "text-g-500 hover:text-g-900"}`}
          >
            {m === "light" ? "Light" : "Dark"}
            {count(m === "dark" ? darkContrast : contrast) > 0 && (
              <span className="rounded-full bg-warn/15 px-1.5 text-[11px] tabular-nums text-warn">{count(m === "dark" ? darkContrast : contrast)}</span>
            )}
          </button>
        ))}
      </div>
      {fixed && <p className="text-[12px] text-pass">Fixed {fixed}. Undo with ⌘Z.</p>}
      <ul className="flex flex-col gap-1">
        {list.map((c) => (
          <li key={`${c.foreground}/${c.background}`} className="flex items-center justify-between text-[12px] leading-5">
            <span className="font-mono text-g-600">
              {c.foreground} <span className="font-sans text-g-400">on</span> {c.background}
            </span>
            <span className={`tabular-nums ${c.passes ? "text-g-400" : "text-warn"}`}>
              {c.ratio.toFixed(2)} · {c.level}
            </span>
          </li>
        ))}
      </ul>
    </Field>
  );
}

export function ColorPanel() {
  const color = useBuilder((s) => s.config.color);
  const update = useBuilder((s) => s.update);
  const [state, setState] = useState<StateName>("destructive");

  const accent = useMemo(() => generateRamp(color.accent), [color.accent]);
  const neutralRamp = useMemo(() => generateNeutralRamp(color.accent, color.neutralTint), [color.accent, color.neutralTint]);
  const stateRamp = useMemo(() => generateRamp(color.states[state]), [color.states, state]);
  const hasOverrides = (p: string) => Object.keys(color.overrides).some((k) => k.startsWith(`${p}.`));

  return (
    <>
      <Field
        label="Accent"
        lock="accent"
        help="Your brand colour. The 50–900 scale is generated from it; click any step to fine-tune."
        aside={hasOverrides("accent") && <GhostButton onClick={() => resetOverrides("accent")}>Reset edits</GhostButton>}
      >
        <div className="flex flex-col gap-2">
          <ColorInput value={color.accent} onChange={(v) => update((d) => void (d.color.accent = v))} label="Accent colour" trailing={
              <>
                <ContrastBadge role="accent" />
                <TextOnMenu role="accent" />
              </>
            }
          />
          <ContrastWarning role="accent" />
        </div>
        <ScaleChips name="accent" family={colorFamilyName(color.accent)} ramp={accent.ramp} anchor={accent.anchor} />
      </Field>

      <Field
        label="Neutral"
        lock="neutral"
        help="Greys for text, borders and surfaces, tinted toward your accent."
        aside={hasOverrides("neutral") && <GhostButton onClick={() => resetOverrides("neutral")}>Reset edits</GhostButton>}
      >
        <DarkSlider
          label="Neutral tint"
          value={Math.round(color.neutralTint * 100)}
          min={0}
          max={100}
          format={(v) => `${v}%`}
          onChange={(v) => update((d) => void (d.color.neutralTint = v / 100))}
        />
        <ScaleChips name="neutral" family="grey" ramp={neutralRamp} />
      </Field>

      <Field
        label="States"
        lock="states"
        help="Feedback colours. Each gets its own scale."
        aside={hasOverrides(state) && <GhostButton onClick={() => resetOverrides(state)}>Reset edits</GhostButton>}
      >
        <div className="flex flex-col gap-2">
          <StateTabs value={state} onChange={setState} />
          <ColorInput
            value={color.states[state]}
            onChange={(v) => update((d) => void (d.color.states[state] = v))}
            label={`${STATE_LABEL[state]} colour`}
            trailing={
              <>
                <ContrastBadge role={state} />
                <TextOnMenu role={state} />
              </>
            }
          />
          <ContrastWarning role={state} />
        </div>
        <ScaleChips name={state} family={colorFamilyName(color.states[state])} ramp={stateRamp.ramp} anchor={stateRamp.anchor} />
      </Field>

      <ContrastField />
    </>
  );
}

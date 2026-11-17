"use client";

import {
  RAMP_STEPS,
  STATE_NAMES,
  colorFamilyName,
  generateNeutralRamp,
  generateRamp,
  nearestPassingColor,
  type RampStep,
  type StateName,
  type TextOnColor,
} from "@tokencraft/core";
import { useEffect, useMemo, useState } from "react";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Down, Refresh } from "../icons";
import { AddButton, ColorInput, DarkSlider, Field, GhostButton, Label, Segmented, StepChip } from "../ui";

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

/** "Text on it: Auto / White / Dark". Auto picks whichever contrasts more. */
function TextOnControl({ role }: { role: "accent" | StateName }) {
  const value: TextOnColor = useBuilder((s) => s.config.color.textOn?.[role] ?? "auto");
  const update = useBuilder((s) => s.update);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-[13px] tracking-[-0.01em] text-g-500">Text on it</span>
      <div className="w-[216px]">
        <Segmented
          label={`Text on ${role === "accent" ? "accent" : STATE_LABEL[role].toLowerCase()}`}
          value={value}
          options={[
            { value: "auto", label: "Auto" },
            { value: "white", label: "White" },
            { value: "dark", label: "Dark" },
          ]}
          onChange={(v) =>
            update((d) => {
              const next = { ...d.color.textOn, [role]: v };
              if (v === "auto") delete next[role];
              d.color.textOn = next;
            })
          }
        />
      </div>
    </div>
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
              <ul role="menu" className="tc-menu absolute left-0 top-10 z-30 w-44 rounded-[12px] bg-white p-1 shadow-dialog" style={{ transformOrigin: "top left" }}>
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
function StatePicker({ value, onChange }: { value: StateName; onChange: (s: StateName) => void }) {
  const states = useBuilder((s) => s.config.color.states);
  const [open, setOpen] = useState(false);
  return (
    <span className="relative -mr-1.5 flex">
      <button aria-label="Choose state" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex size-6 items-center justify-center rounded-[6px] text-g-400 hover:bg-g-50 hover:text-g-900">
        <Down size={16} />
      </button>
      {open && (
        <>
          <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
          <ul role="menu" className="tc-menu absolute right-0 top-8 z-30 w-40 rounded-[12px] bg-white p-1 shadow-dialog">
            {STATE_NAMES.map((s) => (
              <li key={s}>
                <button
                  role="menuitemradio"
                  aria-checked={s === value}
                  onClick={() => (onChange(s), setOpen(false))}
                  className={`flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[14px] hover:bg-g-50 ${s === value ? "text-g-900" : "text-g-600"}`}
                >
                  <span className="size-3 rounded-full" style={{ background: states[s] }} />
                  {STATE_LABEL[s]}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </span>
  );
}

export function ColorPanel() {
  const color = useBuilder((s) => s.config.color);
  const update = useBuilder((s) => s.update);
  const { contrast } = useSystem();
  const [state, setState] = useState<StateName>("destructive");

  const accent = useMemo(() => generateRamp(color.accent), [color.accent]);
  const neutralRamp = useMemo(() => generateNeutralRamp(color.accent, color.neutralTint), [color.accent, color.neutralTint]);
  const stateRamp = useMemo(() => generateRamp(color.states[state]), [color.states, state]);
  const hasOverrides = (p: string) => Object.keys(color.overrides).some((k) => k.startsWith(`${p}.`));
  const failing = contrast.filter((c) => !c.passes);

  return (
    <>
      <Field
        label="Accent"
        lock="accent"
        help="Your brand colour. The 50–900 scale is generated from it; click any step to fine-tune."
        aside={hasOverrides("accent") && <GhostButton onClick={() => resetOverrides("accent")}>Reset edits</GhostButton>}
      >
        <div className="flex flex-col gap-2">
          <ColorInput value={color.accent} onChange={(v) => update((d) => void (d.color.accent = v))} label="Accent colour" trailing={<ContrastBadge role="accent" />} />
          <ContrastWarning role="accent" />
          <TextOnControl role="accent" />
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
          <Label>{STATE_LABEL[state]}</Label>
          <ColorInput
            value={color.states[state]}
            onChange={(v) => update((d) => void (d.color.states[state] = v))}
            label={`${STATE_LABEL[state]} colour`}
            trailing={
              <>
                <ContrastBadge role={state} />
                <StatePicker value={state} onChange={setState} />
              </>
            }
          />
          <ContrastWarning role={state} />
          <TextOnControl role={state} />
        </div>
        <ScaleChips name={state} family={colorFamilyName(color.states[state])} ramp={stateRamp.ramp} anchor={stateRamp.anchor} />
      </Field>

      <Field
        label="Contrast"
        help="WCAG checks on the colour pairs your UI renders."
        aside={<span className={`text-[12px] ${failing.length ? "text-warn" : "text-pass"}`}>{failing.length ? `${failing.length} below AA` : "All pass"}</span>}
      >
        <ul className="flex flex-col gap-1">
          {contrast.map((c) => (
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
    </>
  );
}

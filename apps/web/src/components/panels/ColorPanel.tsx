"use client";

import { generateNeutralRamp, generateRamp, RAMP_STEPS, STATE_NAMES, type StateName } from "@tokencraft/core";
import { useMemo } from "react";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { ColorInput, Field, GhostButton, SliderField } from "../ui";

const STATE_LABEL: Record<StateName, string> = {
  destructive: "Destructive",
  warning: "Warning",
  info: "Info",
  success: "Success",
};

/** 50–900 strip; click a step to override it with a native picker. */
function RampStrip({ name, base }: { name: string; base: Record<number, string> }) {
  const overrides = useBuilder((s) => s.config.color.overrides);
  const update = useBuilder((s) => s.update);
  return (
    <div className="grid grid-cols-10 overflow-hidden rounded-chip shadow-ring">
      {RAMP_STEPS.map((step) => {
        const key = `${name}.${step}`;
        const value = overrides[key] ?? base[step]!;
        const overridden = key in overrides;
        return (
          <label key={step} className="group relative h-9 cursor-pointer" style={{ background: value }} title={`${name}-${step} ${value}${overridden ? " (custom)" : ""}`}>
            <input
              type="color"
              aria-label={`${name} ${step}`}
              value={value}
              onChange={(e) => update((d) => void (d.color.overrides[key] = e.target.value))}
              className="absolute inset-0 size-full opacity-0"
            />
            {overridden && (
              <span className="pointer-events-none absolute right-0.5 top-0.5 size-1.5 rounded-full bg-paper shadow-ring" />
            )}
            <span className="pointer-events-none absolute inset-x-0 bottom-0 text-center text-[9px] leading-3 text-paper opacity-0 mix-blend-difference group-hover:opacity-100">
              {step}
            </span>
          </label>
        );
      })}
    </div>
  );
}

function resetOverrides(prefix: string) {
  useBuilder.getState().update((d) => {
    for (const k of Object.keys(d.color.overrides)) if (k.startsWith(`${prefix}.`)) delete d.color.overrides[k];
  });
}

export function ColorPanel() {
  const color = useBuilder((s) => s.config.color);
  const update = useBuilder((s) => s.update);
  const { contrast } = useSystem();
  const accentRamp = useMemo(() => generateRamp(color.accent).ramp, [color.accent]);
  const neutralRamp = useMemo(() => generateNeutralRamp(color.accent, color.neutralTint), [color.accent, color.neutralTint]);
  const stateRamps = useMemo(
    () => Object.fromEntries(STATE_NAMES.map((s) => [s, generateRamp(color.states[s]).ramp])),
    [color.states],
  );
  const hasOverrides = (p: string) => Object.keys(color.overrides).some((k) => k.startsWith(`${p}.`));
  const failing = contrast.filter((c) => !c.passes);

  return (
    <>
      <Field
        label="Accent"
        lock="accent"
        help="Your brand colour. The 50–900 scale is generated from it; click any step to fine-tune."
        aside={hasOverrides("accent") && <GhostButton onClick={() => resetOverrides("accent")}>Reset steps</GhostButton>}
      >
        <ColorInput value={color.accent} onChange={(v) => update((d) => void (d.color.accent = v))} label="Accent colour" />
        <RampStrip name="accent" base={accentRamp} />
      </Field>

      <Field
        label="Neutral"
        lock="neutral"
        help="Greys for text, borders and surfaces, tinted toward your accent."
        aside={hasOverrides("neutral") && <GhostButton onClick={() => resetOverrides("neutral")}>Reset steps</GhostButton>}
      >
        <SliderField
          label="Neutral tint"
          value={Math.round(color.neutralTint * 100)}
          min={0}
          max={100}
          suffix="%"
          onChange={(v) => update((d) => void (d.color.neutralTint = Math.min(1, Math.max(0, v / 100))))}
        />
        <RampStrip name="neutral" base={neutralRamp} />
      </Field>

      <Field label="States" lock="states" help="Feedback colours. Each gets its own scale.">
        <div className="flex flex-col gap-3">
          {STATE_NAMES.map((s) => (
            <div key={s} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-help text-ink/64">{STATE_LABEL[s]}</span>
                {hasOverrides(s) && <GhostButton onClick={() => resetOverrides(s)}>Reset steps</GhostButton>}
              </div>
              <ColorInput size="sm" value={color.states[s]} onChange={(v) => update((d) => void (d.color.states[s] = v))} label={`${STATE_LABEL[s]} colour`} />
              <RampStrip name={s} base={stateRamps[s]!} />
            </div>
          ))}
        </div>
      </Field>

      <Field
        label="Contrast"
        help="WCAG checks on the colour pairs your UI renders."
        aside={
          <span className={`text-help ${failing.length ? "text-fail" : "text-pass"}`}>
            {failing.length ? `${failing.length} failing` : "All pass"}
          </span>
        }
      >
        <ul className="flex flex-col gap-1">
          {contrast.map((c) => (
            <li key={`${c.foreground}/${c.background}`} className="flex items-center justify-between text-help">
              <span className="text-ink/64">
                {c.foreground} <span className="text-ink/40">on</span> {c.background}
              </span>
              <span className={`tabular-nums ${c.passes ? "text-ink/64" : "text-fail"}`}>
                {c.ratio.toFixed(2)} · {c.level}
              </span>
            </li>
          ))}
        </ul>
      </Field>
    </>
  );
}

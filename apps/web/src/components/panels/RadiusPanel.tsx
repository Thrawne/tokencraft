"use client";

import { RADIUS_FULL, RADIUS_PRESETS, type RadiusConfig } from "@tokencraft/core";
import { useBuilder } from "@/lib/store";
import { Field, Segmented, SliderField } from "../ui";

type Preset = keyof typeof RADIUS_PRESETS | "custom";

const ROWS: Array<{ key: keyof RadiusConfig; label: string; help: string }> = [
  { key: "sm", label: "Small", help: "Chips, tooltips, checkboxes" },
  { key: "md", label: "Medium · main", help: "Text fields, buttons and cards" },
  { key: "lg", label: "Large", help: "Modals and large surfaces" },
];

export function RadiusPanel() {
  const radius = useBuilder((s) => s.config.radius);
  const update = useBuilder((s) => s.update);
  const preset: Preset =
    (Object.entries(RADIUS_PRESETS).find(
      ([, p]) => p.sm === radius.sm && p.md === radius.md && p.lg === radius.lg,
    )?.[0] as Preset | undefined) ?? "custom";

  return (
    <>
      <Field label="Style" lock="radius" help="Start from a preset, then set any size to an exact px.">
        <Segmented
          label="Radius style"
          value={preset}
          options={[
            { value: "sharp", label: "Sharp" },
            { value: "default", label: "Default" },
            { value: "round", label: "Round" },
            { value: "custom", label: "Custom" },
          ]}
          onChange={(v) => v !== "custom" && update((d) => void (d.radius = { ...RADIUS_PRESETS[v] }))}
        />
      </Field>
      {ROWS.map((row) => (
        <Field key={row.key} label={row.label} help={row.help}>
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="size-9 shrink-0 border-[1.5px] border-ink/40 bg-ink/[0.03]"
              style={{ borderRadius: Math.min(radius[row.key], 18) }}
            />
            <div className="flex-1">
              <SliderField
                label={`${row.label} radius`}
                value={radius[row.key]}
                min={0}
                max={32}
                onChange={(v) => update((d) => void (d.radius[row.key] = v))}
              />
            </div>
          </div>
        </Field>
      ))}
      <Field label="Full" help="Pills, badges and avatars. Always the last step.">
        <div className="flex items-center gap-3">
          <span aria-hidden className="h-9 w-14 shrink-0 rounded-full border-[1.5px] border-ink/40 bg-ink/[0.03]" />
          <span className="flex h-9 flex-1 items-center justify-end rounded-input bg-ink/[0.03] px-3 text-ui tabular-nums text-ink/64">
            {RADIUS_FULL}
            <span className="ml-1 text-help text-ink/50">px</span>
          </span>
        </div>
      </Field>
    </>
  );
}

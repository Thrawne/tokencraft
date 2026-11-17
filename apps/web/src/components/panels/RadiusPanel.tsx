"use client";

import { RADIUS_FULL, RADIUS_PRESETS, type RadiusConfig } from "@tokencraft/core";
import { useBuilder } from "@/lib/store";
import { DarkSlider, Field, Segmented, TokenTag } from "../ui";

type Preset = keyof typeof RADIUS_PRESETS | "custom";

const ROWS: Array<{ key: keyof RadiusConfig; label: string; help: string }> = [
  { key: "sm", label: "Small", help: "Radius for chips, tooltips, checkboxes" },
  { key: "md", label: "Medium", help: "Text fields, buttons and cards" },
  { key: "lg", label: "Large", help: "Modals and large surfaces" },
];

/** Corner glyph for radius tags. */
const Corner = ({ full = false }: { full?: boolean }) =>
  full ? (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ) : (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M1.5 10.5V7a5.5 5.5 0 0 1 5.5-5.5h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );

export function RadiusPanel() {
  const radius = useBuilder((s) => s.config.radius);
  const update = useBuilder((s) => s.update);
  const preset: Preset =
    (Object.entries(RADIUS_PRESETS).find(([, p]) => p.sm === radius.sm && p.md === radius.md && p.lg === radius.lg)?.[0] as Preset | undefined) ?? "custom";

  return (
    <>
      <Field label="Style" lock="radius" help="Start from a preset, then set any size to an exact px.">
        <Segmented
          label="Radius style"
          value={preset}
          options={[
            { value: "sharp", label: "Sharp" },
            { value: "default", label: "Round" },
            { value: "round", label: "Very round" },
            { value: "custom", label: "Custom" },
          ]}
          onChange={(v) => v !== "custom" && update((d) => void (d.radius = { ...RADIUS_PRESETS[v] }))}
        />
      </Field>
      {ROWS.map((row) => (
        <Field key={row.key} label={row.label} help={row.help} aside={<TokenTag icon={<Corner />}>radius-{row.key}</TokenTag>}>
          <DarkSlider
            label={`${row.label} radius`}
            value={radius[row.key]}
            min={0}
            max={32}
            format={(v) => `${v} px`}
            onChange={(v) => update((d) => void (d.radius[row.key] = v))}
          />
        </Field>
      ))}
      <Field label="Full" help="Pills, badges and avatars. Always the last step." aside={<TokenTag icon={<Corner full />}>radius-full</TokenTag>}>
        <DarkSlider label="Full radius (fixed)" value={RADIUS_FULL} min={0} max={RADIUS_FULL} format={(v) => `${v} px`} disabled />
      </Field>
    </>
  );
}

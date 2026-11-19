"use client";

import { BREAKPOINT_NAMES, DEFAULT_BREAKPOINTS, generateSpacing, SPACING_FULL, SPACING_PRESETS } from "@tokencraft/core";
import { useBuilder } from "@/lib/store";
import { AddChip, Chip, Field, GhostButton, Label, NumberInput, Segmented, ChangeDot } from "../ui";

const SpaceIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path d="M2.5 3v10M13.5 3v10M6 8h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

type Preset = keyof typeof SPACING_PRESETS | "custom";

export function SpacingPanel() {
  const spacing = useBuilder((s) => s.config.spacing);
  const update = useBuilder((s) => s.update);
  const breakpoints = useBuilder((s) => s.config.breakpoints ?? DEFAULT_BREAKPOINTS);
  const bpEdited = BREAKPOINT_NAMES.some((n) => breakpoints[n] !== DEFAULT_BREAKPOINTS[n]);
  const scale = generateSpacing(spacing);
  const preset: Preset =
    (Object.entries(SPACING_PRESETS).find(([, p]) => p.base === spacing.base)?.[0] as Preset | undefined) ?? "custom";
  const edited = spacing.add.length > 0 || spacing.remove.length > 0;

  return (
    <>
      <Field label="Sequence" lock="spacing" help="Every gap, padding and line-height in your system snaps to this.">
        <Segmented
          label="Spacing sequence"
          value={preset}
          options={[
            { value: "3pt", label: "3pt" },
            { value: "4pt", label: "4pt" },
            { value: "8pt", label: "8pt" },
            { value: "custom", label: "Custom" },
          ]}
          onChange={(v) =>
            update((d) => {
              if (v === "custom") return;
              d.spacing.base = SPACING_PRESETS[v].base;
              d.spacing.max = SPACING_PRESETS[v].max;
            })
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label>Base unit</Label>
            <NumberInput className="w-full" label="Base unit" value={spacing.base} min={1} max={16} onChange={(v) => update((d) => void (d.spacing.base = v))} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Largest step</Label>
            <NumberInput className="w-full" label="Largest step" value={spacing.max} min={8} max={512} onChange={(v) => update((d) => void (d.spacing.max = v))} />
          </div>
        </div>
      </Field>

      <Field
        label="Scale tokens"
        help={`${scale.length} steps from ${scale[0] ?? 0}px to ${scale[scale.length - 1] ?? 0}px, plus full. Remove any you won’t use, or add your own.`}
        aside={edited && <GhostButton onClick={() => update((d) => void ((d.spacing.add = []), (d.spacing.remove = [])))}>Reset</GhostButton>}
      >
        <div className="flex flex-wrap gap-1.5">
          {scale.map((v) => (
            <Chip
              key={v}
              icon={<SpaceIcon />}
              value={v}
              removeLabel={`Remove spacing-${v}`}
              onRemove={() =>
                update((d) => {
                  if (d.spacing.add.includes(v)) d.spacing.add = d.spacing.add.filter((x) => x !== v);
                  else d.spacing.remove.push(v);
                })
              }
            >
              spacing-{String(v).replace(".", "_")}
              {spacing.add.includes(v) && !generateSpacing({ ...spacing, add: [] }).includes(v) && <ChangeDot label="custom" />}
            </Chip>
          ))}
          <Chip icon={<SpaceIcon />} value={SPACING_FULL}>
            spacing-full
          </Chip>
          <AddChip
            label="Add spacing step in px"
            onAdd={(n) =>
              update((d) => {
                if (n >= SPACING_FULL) return; // full is fixed as the last step

                d.spacing.remove = d.spacing.remove.filter((x) => x !== n);
                if (!generateSpacing({ ...d.spacing, add: [] }).includes(n) && !d.spacing.add.includes(n)) d.spacing.add.push(n);
              })
            }
          />
        </div>
      </Field>

      <Field
        label="Breakpoints"
        help="The screen widths layouts change at, smallest first. Fluid headings reach full size at xl."
        aside={bpEdited && <GhostButton onClick={() => update((d) => void (d.breakpoints = { ...DEFAULT_BREAKPOINTS }))}>Reset</GhostButton>}
      >
        <div className="grid grid-cols-4 gap-2">
          {BREAKPOINT_NAMES.map((name, i) => (
            <div key={name} className="flex flex-col gap-1.5">
              <Label>{name}</Label>
              <NumberInput
                label={`Breakpoint ${name} in px`}
                className="w-full"
                value={breakpoints[name]}
                // Each stays between its neighbours, so the order holds.
                min={i ? breakpoints[BREAKPOINT_NAMES[i - 1]!] + 1 : 320}
                max={i < BREAKPOINT_NAMES.length - 1 ? breakpoints[BREAKPOINT_NAMES[i + 1]!] - 1 : 2560}
                onChange={(v) => update((d) => void (d.breakpoints = { ...breakpoints, [name]: v }))}
              />
            </div>
          ))}
        </div>
      </Field>

      <Field label="Scale" help="How the steps compare.">
        <div className="flex flex-col gap-2">
          {scale.map((v) => (
            <div key={v} className="flex items-center gap-3">
              <span className="w-6 text-right text-[14px] leading-5 tabular-nums text-g-600">{v}</span>
              <span className="h-3 max-w-[calc(100%-36px)] rounded-[3px] bg-[#cce8ff]" style={{ width: v * 3 + 48 }} />
            </div>
          ))}
          <div className="flex items-center gap-3">
            <span className="w-6 text-right text-[14px] leading-5 text-g-600">full</span>
            <span className="h-3 flex-1 rounded-[3px] bg-[#cce8ff]/60" aria-label={`${SPACING_FULL}px`} />
          </div>
        </div>
      </Field>
    </>
  );
}

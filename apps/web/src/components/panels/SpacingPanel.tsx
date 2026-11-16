"use client";

import { generateSpacing, SPACING_FULL, SPACING_PRESETS } from "@tokencraft/core";
import { useBuilder } from "@/lib/store";
import { AddChip, Chip, Field, GhostButton, NumberInput, Segmented } from "../ui";

type Preset = keyof typeof SPACING_PRESETS | "custom";

export function SpacingPanel() {
  const spacing = useBuilder((s) => s.config.spacing);
  const update = useBuilder((s) => s.update);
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
          <div className="flex flex-col gap-1.5">
            <span className="text-help text-ink/50">Base unit</span>
            <NumberInput className="w-full" label="Base unit" value={spacing.base} min={1} max={16} onChange={(v) => update((d) => void (d.spacing.base = v))} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-help text-ink/50">Largest step</span>
            <NumberInput className="w-full" label="Largest step" value={spacing.max} min={8} max={512} onChange={(v) => update((d) => void (d.spacing.max = v))} />
          </div>
        </div>
      </Field>

      <Field
        label="Steps"
        help={`${scale.length} steps plus full. Remove any you won't use, or add your own (e.g. 6px).`}
        aside={edited && <GhostButton onClick={() => update((d) => void ((d.spacing.add = []), (d.spacing.remove = [])))}>Reset</GhostButton>}
      >
        <div className="flex flex-wrap gap-1.5">
          {scale.map((v) => (
            <Chip
              key={v}
              removeLabel={`Remove ${v}px`}
              onRemove={() =>
                update((d) => {
                  if (d.spacing.add.includes(v)) d.spacing.add = d.spacing.add.filter((x) => x !== v);
                  else d.spacing.remove.push(v);
                })
              }
            >
              {v}
              {spacing.add.includes(v) && !generateSpacing({ ...spacing, add: [] }).includes(v) && <span className="ml-1 text-ink/40">custom</span>}
            </Chip>
          ))}
          <Chip>
            full<span className="ml-1 text-ink/40">{SPACING_FULL}</span>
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

      <Field label="Scale" help="How the steps compare.">
        <div className="flex flex-col gap-1">
          {scale.map((v) => (
            <div key={v} className="flex items-center gap-3">
              <span className="w-8 text-right text-help tabular-nums text-ink/50">{v}</span>
              <span className="h-2 rounded-[2px] bg-ink/20" style={{ width: Math.min(v, 220) }} />
            </div>
          ))}
          <div className="flex items-center gap-3">
            <span className="w-8 text-right text-help text-ink/50">full</span>
            <span className="h-2 flex-1 rounded-[2px] bg-ink/10" aria-label={`${SPACING_FULL}px`} />
          </div>
        </div>
      </Field>
    </>
  );
}

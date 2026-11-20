"use client";

import type { SystemConfig } from "@tokencraft/core";
import {
  FONT_PAIRINGS,
  bodiesFor,
  findPairing,
  headingsFor,
  type FontPairing,
  baselineGrid,
  generateSpacing,
  generateTextStyles,
  SCALE_RATIOS,
  type TextStyleName,
  type TextStyleOverride,
  type TypographyConfig,
} from "@tokencraft/core";
import { useEffect, useRef, useState } from "react";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Field, GhostButton, LockToggle, MetricField, NumberInput, Segmented, ToggleRow, ChangeDot } from "../ui";
import { FontPicker } from "./FontPicker";
import { StandInNote } from "../StandInNote";

/** Set a font role and keep `localFonts` listing exactly the non-Google families in use. */
function setFamily(d: SystemConfig, role: "headingFamily" | "bodyFamily", family: string, local: boolean) {
  const t = d.typography;
  const list = new Set(t.localFonts ?? []);
  if (local) list.add(family);
  else list.delete(family);
  t[role] = family;
  t.localFonts = [...list].filter((f) => f === t.headingFamily || f === t.bodyFamily);
  // A stand-in belongs to an imported brand font: drop it once that font is no longer used.
  if (t.fontStandIns) t.fontStandIns = Object.fromEntries(Object.entries(t.fontStandIns).filter(([f]) => t.localFonts!.includes(f)));
}

const MOOD_LABEL: Record<FontPairing["mood"], string> = {
  neutral: "Neutral",
  editorial: "Editorial",
  friendly: "Friendly",
  technical: "Technical",
  elegant: "Elegant",
  bold: "Bold",
};

/**
 * Shows whether the current fonts are a vetted pair, and up to three vetted
 * alternatives that respect the font locks. One click applies a pair.
 */
function PairingSuggestions() {
  const { headingFamily: heading, bodyFamily: body } = useBuilder((s) => s.config.typography);
  const locks = useBuilder((s) => s.locks);
  const update = useBuilder((s) => s.update);
  const hLocked = locks.includes("headingFont");
  const bLocked = locks.includes("bodyFont");
  const current = findPairing(heading, body);

  const seen = new Set([`${heading}|${body}`]);
  const options: FontPairing[] = [];
  const add = (list: FontPairing[]) => {
    for (const p of list) {
      const k = `${p.heading}|${p.body}`;
      if (options.length >= 3 || seen.has(k)) continue;
      if (hLocked && p.heading !== heading) continue;
      if (bLocked && p.body !== body) continue;
      seen.add(k);
      options.push(p);
    }
  };
  if (!bLocked) add(bodiesFor(heading));
  if (!hLocked) add(headingsFor(body));
  // Nothing matches either font: offer one pair per mood.
  if (options.length === 0 && !hLocked && !bLocked) {
    add(Object.keys(MOOD_LABEL).map((m) => FONT_PAIRINGS.find((p) => p.mood === m)!).filter(Boolean));
  }

  return (
    <div className="flex flex-col gap-2 rounded-[16px] bg-g-25 p-2">
      {/* Concentric: chips 8 + padding 8 = box 16. */}
      {current ? (
        <span className="flex flex-col gap-0.5 px-1 pt-1">
          <span className="text-[13px] text-g-900">
            Vetted pairing <span className="text-g-400">·</span> {MOOD_LABEL[current.mood]}
          </span>
          <span className="text-[12px] leading-4 text-g-400">{current.note}</span>
        </span>
      ) : (
        <span className="px-1 pt-1 text-[13px] text-g-600">This pair isn’t in the vetted list. Try one of these:</span>
      )}
      {options.length > 0 && (
        <div className="flex flex-col gap-1">
          {current && <span className="px-1 text-[12px] text-g-400">Also works well</span>}
          {options.map((p) => (
            <button
              key={`${p.heading}|${p.body}`}
              onClick={() =>
                update((d) => {
                  setFamily(d, "headingFamily", p.heading, false);
                  setFamily(d, "bodyFamily", p.body, false);
                })
              }
              title={p.note}
              className="tc-press flex items-center justify-between gap-2 rounded-[8px] bg-raised px-2 py-1.5 text-left text-[13px] shadow-btn hover:bg-g-25"
            >
              <span className="truncate text-g-900">
                {p.heading} <span className="text-g-400">+</span> {p.body}
              </span>
              <span className="shrink-0 text-g-400">{MOOD_LABEL[p.mood]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const WEIGHT_ROLES: Array<keyof TypographyConfig["weights"]> = ["regular", "medium", "semibold", "bold"];

function Select<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={String(value)}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)!.value)}
      className="h-[38px] w-full rounded-[8px] border border-g-100 bg-field px-3 text-[14px] text-g-900 outline-none focus:border-g-400"
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function StyleRow({
  name,
  metrics,
  override,
  steps,
}: {
  name: TextStyleName;
  metrics: { fontSize: number; fontWeight: number; lineHeight: number; letterSpacing: number };
  override: TextStyleOverride | undefined;
  /** The user's spacing steps, offered as presets for px values. */
  steps: number[];
}) {
  const update = useBuilder((s) => s.update);
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const focus = useBuilder((s) => s.focusStyle);
  const row = useRef<HTMLDivElement>(null);
  // The canvas inspector asks for this style: open it, bring it into view, flash it once.
  useEffect(() => {
    if (focus !== name) return;
    setOpen(true);
    setFlash(true);
    useBuilder.getState().focusTextStyle(null);
    requestAnimationFrame(() => row.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }, [focus, name]);
  // The flash fades on its own timer. (It used to share the effect above, whose cleanup ran as
  // soon as the request was cleared, cancelling the timer and leaving the row highlighted.)
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(t);
  }, [flash]);
  // Turning the inspector off clears any highlight straight away.
  const inspecting = useBuilder((s) => s.inspect);
  const accent600 = useSystem().vars["--color-accent-600"];
  const highlighted = flash && inspecting;
  const o = override ?? {};
  const set = (patch: TextStyleOverride) =>
    update((d) => void (d.typography.overrides[name] = { ...d.typography.overrides[name], ...patch }));
  const customised = Object.keys(o).length > 0;
  const lhUnit = o.lineHeightUnit ?? "px";
  const lsUnit = o.letterSpacingUnit ?? "px";
  const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  // Shown values: in % mode, express the resolved px as a % of the font size.
  const lhShown = lhUnit === "%" ? round((metrics.lineHeight / metrics.fontSize) * 100, 1) : metrics.lineHeight;
  const lsShown = lsUnit === "%" ? round((metrics.letterSpacing / metrics.fontSize) * 100, 2) : metrics.letterSpacing;

  return (
    <div ref={row} id={`type-style-${name}`} className="-mx-2 rounded-[8px] px-2 transition-colors duration-500"
      style={{ background: highlighted && accent600 ? `color-mix(in srgb, ${accent600} 12%, transparent)` : "transparent" }}
    >
      <button
        onClick={() => setOpen((x) => !x)}
        aria-expanded={open}
        className="tc-press flex w-full items-center justify-between py-1 text-left"
      >
        <span className="inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-g-50 px-2 font-mono text-[14px] text-g-600 hover:bg-g-100">
          <span className="text-g-400">Aa</span>
          {name}
          {customised && <ChangeDot label="customised" />}
        </span>
        <span className="text-[14px] tabular-nums text-g-400">
          {metrics.fontSize}/{Math.round(metrics.lineHeight * 10) / 10} · {metrics.fontWeight}
        </span>
      </button>
      {open && (
        <div className="flex flex-col gap-2 pb-3 pt-2">
          <Row label="Size">
            <MetricField label={`${name} size`} value={metrics.fontSize} min={1} max={200} presets={steps} onChange={(v) => set({ fontSize: v })} />
          </Row>
          <Row label="Line height">
            <MetricField
              label={`${name} line height`}
              value={lhShown}
              unit={lhUnit}
              step={lhUnit === "%" ? 5 : 1}
              min={1}
              max={lhUnit === "%" ? 400 : 400}
              presets={steps}
              onUnit={(u) =>
                set({
                  lineHeightUnit: u,
                  lineHeight: u === "%" ? round((metrics.lineHeight / metrics.fontSize) * 100, 1) : metrics.lineHeight,
                })
              }
              onChange={(v) => set({ lineHeight: v, lineHeightUnit: lhUnit })}
            />
          </Row>
          <Row label="Weight">
            <Select
              label={`${name} weight`}
              value={metrics.fontWeight}
              options={WEIGHTS.map((w) => ({ value: w, label: String(w) }))}
              onChange={(v) => set({ fontWeight: v })}
            />
          </Row>
          <Row label="Tracking">
            <MetricField
              label={`${name} letter spacing`}
              value={lsShown}
              unit={lsUnit}
              step={lsUnit === "%" ? 0.5 : 0.1}
              min={-50}
              max={50}
              onUnit={(u) =>
                set({
                  letterSpacingUnit: u,
                  letterSpacing: u === "%" ? round((metrics.letterSpacing / metrics.fontSize) * 100, 2) : metrics.letterSpacing,
                })
              }
              onChange={(v) => set({ letterSpacing: v, letterSpacingUnit: lsUnit })}
            />
          </Row>
          {customised && (
            <div>
              <GhostButton onClick={() => update((d) => void delete d.typography.overrides[name])}>Reset to scale</GhostButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[76px_1fr] items-center gap-2">
      <span className="text-[14px] text-g-600">{label}</span>
      {children}
    </div>
  );
}

/** The phone ratio: the saved one if it's still smaller than the scale, else the next ratio down. */
function mobileRatioFor(scale: number, saved?: number): number {
  if (saved !== undefined && saved < scale) return saved;
  const smaller = Object.values(SCALE_RATIOS).filter((r) => r < scale);
  return smaller.length ? smaller[smaller.length - 1]! : scale;
}

export function TypePanel() {
  const type = useBuilder((s) => s.config.typography);
  const spacing = useBuilder((s) => s.config.spacing);
  const update = useBuilder((s) => s.update);
  const styles = generateTextStyles(type, baselineGrid(spacing));
  const ratioOptions = Object.entries(SCALE_RATIOS).map(([label, value]) => ({ value, label: `${label} · ${value}` }));
  if (!ratioOptions.some((o) => o.value === type.scaleRatio)) {
    ratioOptions.push({ value: type.scaleRatio as never, label: `Custom · ${type.scaleRatio}` });
  }

  return (
    <>
      <Field label="Fonts" help="Any Google Font. Randomize only picks vetted pairings.">
        <div className="flex flex-col gap-2">
          <span className="flex items-center justify-between">
            <span className="text-[14px] leading-5 text-g-900">Headings</span>
            <LockToggle lockKey="headingFont" />
          </span>
          <FontPicker label="Heading font" value={type.headingFamily} onChange={(f, local) => update((d) => setFamily(d, "headingFamily", f, local))} />
          <StandInNote typography={type} family={type.headingFamily} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="flex items-center justify-between">
            <span className="text-[14px] leading-5 text-g-900">Body</span>
            <LockToggle lockKey="bodyFont" />
          </span>
          <FontPicker label="Body font" value={type.bodyFamily} onChange={(f, local) => update((d) => setFamily(d, "bodyFamily", f, local))} />
          {type.bodyFamily !== type.headingFamily && <StandInNote typography={type} family={type.bodyFamily} />}
        </div>
        <PairingSuggestions />
      </Field>

      <Field label="Scale" lock="typeScale" help="Sizes grow from the base by the ratio. Line-heights snap to your spacing grid.">
        <div className="grid grid-cols-[124px_1fr] gap-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] leading-5 text-g-900">Base size</span>
            <NumberInput className="w-full" label="Base font size" value={type.baseSize} min={10} max={24} onChange={(v) => update((d) => void (d.typography.baseSize = v))} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] leading-5 text-g-900">Ratio</span>
            <Select label="Scale ratio" value={type.scaleRatio} options={ratioOptions} onChange={(v) => update((d) => void (d.typography.scaleRatio = v))} />
          </div>
        </div>
        <ToggleRow
          label="Fluid headings"
          help="Headings shrink smoothly on small screens, with no breakpoints to manage"
          checked={!!type.fluid?.enabled}
          onChange={(enabled) =>
            update((d) => void (d.typography.fluid = { mobileRatio: mobileRatioFor(type.scaleRatio, type.fluid?.mobileRatio), ...d.typography.fluid, enabled }))
          }
        />
        {type.fluid?.enabled && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] leading-5 text-g-900">Ratio on a phone</span>
            <Select
              label="Scale ratio on a phone"
              value={mobileRatioFor(type.scaleRatio, type.fluid.mobileRatio)}
              options={ratioOptions.filter((o) => o.value < type.scaleRatio)}
              onChange={(v) => update((d) => void (d.typography.fluid = { enabled: true, mobileRatio: v }))}
            />
            <p className="text-[12px] leading-4 text-g-400">
              {styles
                .filter((st) => st.minFontSize !== undefined)
                .slice(0, 3)
                .map((st) => `${st.name.toUpperCase()} ${st.minFontSize}→${st.fontSize}px`)
                .join(" · ") || "The scale is already small enough that headings stay the same size."}
            </p>
          </div>
        )}
      </Field>

      <Field label="Weights" help="The four weights every text style draws from.">
        <div className="grid grid-cols-2 gap-x-2 gap-y-3">
          {WEIGHT_ROLES.map((role) => (
            <div key={role} className="flex flex-col gap-2">
              <span className="text-[14px] capitalize leading-5 text-g-900">{role}</span>
              <NumberInput
                className="w-full"
                label={`${role} weight`}
                value={type.weights[role]}
                min={100}
                max={900}
                step={100}
                suffix=""
                onChange={(v) => update((d) => void (d.typography.weights[role] = Math.round(v / 100) * 100))}
              />
            </div>
          ))}
        </div>
      </Field>

      <Field label="Styles" help="Click a style to set exact values.">
        <div className="flex flex-col gap-2">
          <ToggleRow label="Headings" help="H1 – H6" checked={type.headings} onChange={(v) => update((d) => void (d.typography.headings = v))} />
          <ToggleRow label="Body" help="lg, md, sm, xs" checked={type.body} onChange={(v) => update((d) => void (d.typography.body = v))} />
        </div>
        {(["heading", "body"] as const).map((role) => {
          const group = styles.filter((st) => st.role === role);
          if (!group.length) return null;
          return (
            <div key={role} className="flex flex-col gap-1">
              <span className="text-[14px] leading-5 text-g-900">{role === "heading" ? "Headings" : "Body"}</span>
              {group.map((st) => (
                <StyleRow key={st.name} name={st.name} metrics={st} override={type.overrides[st.name]} steps={generateSpacing(spacing)} />
              ))}
            </div>
          );
        })}
      </Field>

      <Field label="Emphasis & links">
        <ToggleRow label="Bold and italic" help="Body styles for emphasis" checked={type.emphasis} onChange={(v) => update((d) => void (d.typography.emphasis = v))} />
        <ToggleRow label="Link style" checked={type.link.enabled} onChange={(v) => update((d) => void (d.typography.link.enabled = v))} />
        {type.link.enabled && (
          <Segmented
            label="Link underline"
            value={type.link.underline}
            options={[
              { value: "solid", label: "Solid underline" },
              { value: "dotted", label: "Dotted underline" },
            ]}
            onChange={(v) => update((d) => void (d.typography.link.underline = v))}
          />
        )}
      </Field>
    </>
  );
}

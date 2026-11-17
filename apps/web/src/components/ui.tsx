"use client";

import type { LockKey } from "@tokencraft/core";
import { useEffect, useState, type ReactNode } from "react";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Close, Down, Lock2 } from "./icons";

/**
 * The "changed from the generated value" dot, in the system's own accent-600
 * (edited colour steps, custom spacing steps, customised text styles).
 */
export function ChangeDot({ label = "edited" }: { label?: string }) {
  const accent600 = useSystem().vars["--color-accent-600"];
  return <span aria-label={label} className="size-1.5 shrink-0 rounded-full" style={{ background: accent600 }} />;
}

/*
 * Chrome primitives, styled from the TokenCraft Figma design (file 92PtXj…, node 1027:26645):
 * Geist 16/24 semibold titles, 14/20 medium help in grey-400, grey-100 hairlines,
 * 8px fields, a 12/10 segmented track, dark fill sliders and mono token chips.
 */

const LOCK_NAMES: Record<LockKey, string> = {
  accent: "Accent colour",
  states: "State colours",
  neutral: "Neutral tint",
  spacing: "Spacing sequence",
  radius: "Radius",
  headingFont: "Heading font",
  bodyFont: "Body font",
  typeScale: "Type scale",
  icons: "Icon library",
  shadows: "Shadow style",
};

/** Lock beside a title: a locked part stays as it is when you randomize. */
export function LockToggle({ lockKey }: { lockKey: LockKey }) {
  const label = LOCK_NAMES[lockKey];
  const locked = useBuilder((s) => s.locks.includes(lockKey));
  const toggle = useBuilder((s) => s.toggleLock);
  const tip = locked ? `${label} is locked — Randomize leaves it alone` : `Lock ${label.toLowerCase()} to keep it when you randomize`;
  return (
    <button
      onClick={() => toggle(lockKey)}
      aria-pressed={locked}
      aria-label={locked ? `Unlock ${label.toLowerCase()}` : `Lock ${label.toLowerCase()}`}
      title={tip}
      className={`tc-press flex size-6 shrink-0 items-center justify-center rounded-[6px] ${
        locked ? "bg-g-900 text-paper" : "text-g-400 hover:bg-g-50 hover:text-g-900"
      }`}
    >
      <Lock2 size={16} />
    </button>
  );
}

/** A collapsible section: chevron in the left gutter, title, optional lock, help, content. */
export function Field({
  label,
  help,
  aside,
  lock,
  children,
}: {
  label: string;
  help?: string;
  aside?: ReactNode;
  /** Shows a lock toggle at the end of the title row. */
  lock?: LockKey;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <section className="relative flex flex-col gap-3 border-b border-g-100 py-6 first:pt-0 last:border-b-0">
      <div className="flex flex-col gap-1">
        <div className="relative flex min-h-6 items-center gap-2">
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={`${open ? "Collapse" : "Expand"} ${label}`}
            className="absolute -left-[22px] top-0.5 flex size-5 items-center justify-center text-g-400 hover:text-g-900"
          >
            <Down size={20} className={`transition-transform duration-150 ${open ? "" : "-rotate-90"}`} />
          </button>
          <h3 title={label} className="min-w-0 flex-1 truncate text-[16px] font-semibold leading-6 tracking-[-0.03em] text-g-900">{label}</h3>
          {aside}
          {lock && <LockToggle lockKey={lock} />}
        </div>
        {help && <p className="text-[14px] leading-5 tracking-[-0.01em] text-g-400">{help}</p>}
      </div>
      {open && children}
    </section>
  );
}

/** Small label above a control. */
export function Label({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <span className="flex items-center justify-between">
      <span className="min-w-0 truncate text-[14px] leading-5 tracking-[-0.01em] text-g-900">{children}</span>
      {aside}
    </span>
  );
}

/** Segmented control: grey-50 track (12) → 2px → white items (10). */
export function Segmented<T extends string>({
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
    <div role="radiogroup" aria-label={label} className="flex rounded-[12px] bg-g-50 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          title={o.label}
          className={`tc-press h-8 min-w-0 flex-1 truncate rounded-[10px] px-3 text-[14px] tracking-[-0.01em] ${
            value === o.value ? "bg-raised text-g-900 shadow-btn" : "text-g-500 hover:text-g-900"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const fieldBox = "rounded-[8px] border border-g-100 bg-field focus-within:border-g-400";

/** Numeric input that commits on blur/Enter, so typing "1" on the way to "12" doesn't thrash the system. */
export function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix = "px",
  label,
  className = "w-20",
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  label: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const n = Number(draft);
    if (draft.trim() === "" || Number.isNaN(n)) return setDraft(String(value));
    const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    setDraft(String(clamped));
    if (clamped !== value) onChange(clamped);
  };
  return (
    <label className={`flex h-[38px] items-center px-3 ${fieldBox} ${className}`}>
      <input
        aria-label={label}
        inputMode="decimal"
        value={draft}
        step={step}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const n = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value + (e.key === "ArrowUp" ? step : -step)));
            onChange(Math.round(n * 1000) / 1000);
          }
        }}
        className="w-full min-w-0 bg-transparent text-[14px] tracking-[-0.01em] text-g-900 outline-none"
      />
      {suffix && <span className="text-[14px] text-g-400">{suffix}</span>}
    </label>
  );
}

/**
 * The design's slider: a grey-25 track with a dark fill up to the value, a white grip at
 * the fill's end and the value on the right. A native range input sits on top for
 * keyboard and screen-reader access.
 */
export function DarkSlider({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  format,
  disabled = false,
}: {
  value: number;
  onChange?: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  format: (v: number) => string;
  disabled?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, (Math.min(value, max) - min) / (max - min || 1)));
  const fill = `max(28px, ${pct * 100}%)`;
  const labelOnFill = pct > 0.82;
  return (
    <div className={`relative h-9 overflow-hidden rounded-[8px] bg-g-25 ${disabled ? "opacity-60" : ""}`}>
      <div className={`absolute inset-y-0 left-0 rounded-[8px] ${disabled ? "bg-g-150" : "bg-g-800"}`} style={{ width: fill }}>
        <span className={`absolute right-2 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full ${disabled ? "bg-paper/70" : "bg-paper"}`} />
      </div>
      <span
        className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[14px] tracking-[-0.01em] tabular-nums ${
          labelOnFill && !disabled ? "text-paper/80" : "text-g-500"
        } ${labelOnFill ? "right-6" : ""}`}
      >
        {format(value)}
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, value)}
        disabled={disabled}
        onChange={(e) => onChange?.(Number(e.target.value))}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0 disabled:cursor-not-allowed"
      />
    </div>
  );
}

/** Backwards-compatible slider used by older panels: dark slider plus an exact-value input. */
export function SliderField({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  suffix = "px",
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  suffix?: string;
}) {
  return <DarkSlider value={value} onChange={onChange} min={min} max={max} step={step} label={label} format={(v) => `${v}${suffix === "%" ? "%" : ` ${suffix}`}`} />;
}

/**
 * Hex field from the design: an edge-to-edge swatch (opens the colour picker), a hairline,
 * "#" in grey then the hex, and an optional trailing slot (contrast badge, menus).
 */
export function ColorInput({
  value,
  onChange,
  label,
  trailing,
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
  trailing?: ReactNode;
}) {
  const [draft, setDraft] = useState(value.replace("#", "").toUpperCase());
  useEffect(() => setDraft(value.replace("#", "").toUpperCase()), [value]);
  const commit = (v: string) => {
    const hex = `#${v.replace("#", "")}`;
    if (/^#[0-9a-f]{6}$/i.test(hex)) onChange(hex.toLowerCase());
    else setDraft(value.replace("#", "").toUpperCase());
  };
  return (
    <div className="flex h-[38px] items-stretch overflow-hidden rounded-[8px] border border-g-100 focus-within:border-g-400">
      <label className="relative w-9 shrink-0 cursor-pointer" style={{ background: value }} title="Pick a colour">
        <input type="color" aria-label={`${label} picker`} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full opacity-0" />
      </label>
      <div className="flex min-w-0 flex-1 items-center gap-2 border-l border-g-100 bg-field px-3">
        <span className="text-[14px] text-g-400">#</span>
        <input
          aria-label={`${label} hex`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && commit((e.target as HTMLInputElement).value)}
          className="-ml-1.5 w-full min-w-0 bg-transparent text-[14px] uppercase tracking-[-0.01em] text-g-900 outline-none"
          spellCheck={false}
        />
        {trailing}
      </div>
    </div>
  );
}

/**
 * A colour step chip: swatch (click to edit the colour), mono name, and × to remove the
 * step from the scale.
 */
export function StepChip({
  name,
  color,
  onEdit,
  onRemove,
  customised,
  removeHint,
}: {
  name: string;
  color: string;
  onEdit: (hex: string) => void;
  onRemove?: () => void;
  customised?: boolean;
  /** Shown instead of × when a step can't be removed. */
  removeHint?: string;
}) {
  return (
    <span className="inline-flex h-[34px] items-stretch overflow-hidden rounded-[8px] border border-g-100 bg-raised" title={`${name} ${color.toUpperCase()}${customised ? " (edited)" : ""}`}>
      <label className="relative w-8 shrink-0 cursor-pointer" style={{ background: color }}>
        <input type="color" aria-label={`Edit ${name}`} value={color} onChange={(e) => onEdit(e.target.value)} className="absolute inset-0 size-full opacity-0" />
      </label>
      <span className="flex items-center gap-1 whitespace-nowrap border-l border-g-100 p-1.5 font-mono text-[14px] leading-5 tracking-[-0.01em] text-g-600">
        {name}
        {customised && <ChangeDot />}
      </span>
      {onRemove ? (
        <button aria-label={`Remove ${name}`} onClick={onRemove} className="flex items-center pl-1 pr-2 text-g-400 hover:text-g-900">
          <Close size={16} />
        </button>
      ) : (
        <span title={removeHint} className="flex items-center pl-1 pr-2 text-g-150" aria-hidden>
          <Close size={16} />
        </span>
      )}
    </span>
  );
}

/** A token chip: optional icon, mono name, value and ×. Used for spacing steps. */
export function Chip({
  children,
  onRemove,
  removeLabel,
  icon,
  value,
}: {
  children: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  icon?: ReactNode;
  value?: ReactNode;
}) {
  return (
    <span className="inline-flex h-[34px] items-stretch overflow-hidden rounded-[8px] border border-g-100 bg-g-50">
      <span className="flex items-center gap-1.5 whitespace-nowrap px-2 font-mono text-[14px] leading-5 tracking-[-0.01em] text-g-600">
        {icon && <span className="text-g-400">{icon}</span>}
        {children}
        {value !== undefined && <span className="text-g-400">{value}</span>}
      </span>
      {onRemove && (
        <button aria-label={removeLabel} onClick={onRemove} className="flex items-center border-l border-g-100 px-1.5 text-g-400 hover:text-g-900">
          <Close size={16} />
        </button>
      )}
    </span>
  );
}

/** A quiet token name tag, e.g. "radius-sm" beside a title. */
export function TokenTag({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] bg-g-50 px-1.5 font-mono text-[13px] tracking-[-0.01em] text-g-400">
      {icon}
      {children}
    </span>
  );
}

/** Dashed "Add +" chip that turns into an inline number input. */
export function AddChip({ onAdd, label }: { onAdd: (n: number) => void; label: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  if (editing) {
    return (
      <input
        autoFocus
        aria-label={label}
        inputMode="decimal"
        placeholder="px"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const n = Number(draft);
          if (draft && n > 0) onAdd(n);
          setDraft("");
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setDraft("");
            setEditing(false);
          }
        }}
        className="h-[34px] w-20 rounded-[8px] border border-g-400 bg-raised px-2 text-[14px] outline-none"
      />
    );
  }
  return <AddButton onClick={() => setEditing(true)} />;
}

export function AddButton({ onClick, label = "Add" }: { onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      className="tc-press inline-flex h-[34px] items-center gap-1 whitespace-nowrap rounded-[8px] border border-dashed border-g-100 px-2.5 text-[14px] tracking-[-0.01em] text-g-400 hover:border-g-400 hover:text-g-600"
    >
      {label}
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-8 shrink-0 rounded-full transition-colors ${checked ? "bg-g-900" : "bg-g-100"}`}
    >
      <span className={`absolute left-0 top-0.5 size-4 rounded-full bg-raised shadow-sm transition-transform ${checked ? "translate-x-3.5" : "translate-x-0.5"}`} />
    </button>
  );
}

export function ToggleRow({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <span className="text-[14px] tracking-[-0.01em] text-g-900">{label}</span>
        {help && <span className="text-[12px] leading-4 text-g-400">{help}</span>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export function GhostButton({ children, onClick, label }: { children: ReactNode; onClick: () => void; label?: string }) {
  return (
    <button aria-label={label} onClick={onClick} className="tc-press inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] px-1.5 text-[12px] text-g-500 hover:bg-g-50 hover:text-g-900">
      {children}
    </button>
  );
}

/**
 * Number field with an optional px/% unit switch (as in Figma) and an optional menu of
 * preset values — e.g. the user's spacing steps — shown when the unit is px.
 */
export function MetricField({
  label,
  value,
  onChange,
  unit = "px",
  onUnit,
  presets,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: "px" | "%" | "";
  onUnit?: (u: "px" | "%") => void;
  presets?: number[];
  min?: number;
  max?: number;
  step?: number;
}) {
  const [open, setOpen] = useState(false);
  const showPresets = presets && presets.length > 0 && unit === "px";
  return (
    <div className="relative flex items-center gap-1.5">
      <NumberInput className="min-w-0 flex-1" label={label} value={value} onChange={onChange} min={min} max={max} step={step} suffix={onUnit ? "" : unit} />
      {onUnit && (
        <div role="radiogroup" aria-label={`${label} unit`} className="flex h-[38px] shrink-0 rounded-[12px] bg-g-50 p-0.5">
          {(["px", "%"] as const).map((u) => (
            <button
              key={u}
              role="radio"
              aria-checked={unit === u}
              onClick={() => unit !== u && onUnit(u)}
              className={`tc-press w-8 rounded-[10px] text-[12px] ${unit === u ? "bg-raised text-g-900 shadow-btn" : "text-g-500 hover:text-g-900"}`}
            >
              {u}
            </button>
          ))}
        </div>
      )}
      {showPresets && (
        <>
          <button
            aria-label={`${label}: pick from spacing`}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="tc-press flex size-[38px] shrink-0 items-center justify-center rounded-[8px] border border-g-100 bg-field text-g-400 hover:text-g-900"
          >
            <Down size={16} />
          </button>
          {open && (
            <>
              <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
              {/* Menu 12 radius, 4 padding → options 8 (concentric). */}
              <ul role="listbox" aria-label={`${label} spacing steps`} className="tc-menu absolute right-0 top-11 z-30 max-h-56 w-32 overflow-auto rounded-[12px] bg-raised p-1 shadow-dialog">
                <li className="px-2 pb-1 pt-0.5 text-[12px] text-g-400">Spacing steps</li>
                {presets!.map((p) => (
                  <li
                    key={p}
                    role="option"
                    aria-selected={p === value}
                    onClick={() => {
                      onChange(p);
                      setOpen(false);
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-[8px] px-2 py-1 text-[14px] tabular-nums hover:bg-g-50 ${p === value ? "text-g-900" : "text-g-600"}`}
                  >
                    {p}
                    <span className="text-[12px] text-g-400">px</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

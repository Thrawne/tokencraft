"use client";

import type { LockKey } from "@tokencraft/core";
import { Lock, LockOpen } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useBuilder } from "@/lib/store";

/* Chrome primitives styled from docs/ui-style-brief.md. */

const LOCK_NAMES: Record<LockKey, string> = {
  accent: "Accent colour",
  states: "State colours",
  neutral: "Neutral tint",
  spacing: "Spacing sequence",
  radius: "Radius",
  headingFont: "Heading font",
  bodyFont: "Body font",
  typeScale: "Type scale",
};

/** Lock beside a section title: a locked part stays as it is when you randomize. */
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
      className={`tc-press flex size-7 shrink-0 items-center justify-center rounded-chip ${
        locked ? "bg-ink/[0.06] text-ink" : "text-ink/30 hover:bg-ink/[0.04] hover:text-ink/64"
      }`}
    >
      {locked ? <Lock size={14} /> : <LockOpen size={14} />}
    </button>
  );
}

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
  return (
    <div className="flex flex-col gap-3 border-b border-ink/5 py-4 last:border-b-0">
      <div className="flex flex-col gap-1">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <span className="text-ui text-ink">{label}</span>
          {(aside || lock) && (
            <span className="flex items-center gap-1">
              {aside}
              {lock && <LockToggle lockKey={lock} />}
            </span>
          )}
        </div>
        {help && <span className="text-help tracking-[-0.005em] text-ink/50">{help}</span>}
      </div>
      {children}
    </div>
  );
}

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
    <div role="radiogroup" aria-label={label} className="flex rounded-input bg-ink/[0.04] p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 flex-1 rounded-[8px] px-2 text-ui transition-colors ${
            value === o.value ? "bg-paper text-ink shadow-ring" : "text-ink/64 hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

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
    <label className={`flex h-9 items-center rounded-input border border-ink/12 bg-paper px-3 focus-within:border-ink/40 ${className}`}>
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
        className="w-full min-w-0 bg-transparent text-ui text-ink outline-none"
      />
      {suffix && <span className="text-help text-ink/50">{suffix}</span>}
    </label>
  );
}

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
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        aria-label={`${label} slider`}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1 flex-1"
      />
      <NumberInput value={value} onChange={onChange} min={0} label={label} suffix={suffix} />
    </div>
  );
}

export function ColorInput({
  value,
  onChange,
  label,
  size = "md",
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = (v: string) => {
    const hex = v.startsWith("#") ? v : `#${v}`;
    if (/^#[0-9a-f]{6}$/i.test(hex)) onChange(hex.toLowerCase());
    else setDraft(value);
  };
  // Concentric: the swatch sits the same distance from the field's edge on every side,
  // and its radius is the field radius minus that distance.
  const FIELD_RADIUS = 10;
  const SWATCH = 24;
  const height = size === "sm" ? 32 : 36;
  const gap = (height - SWATCH) / 2;
  return (
    <div
      className="flex items-center gap-2 rounded-input border border-ink/12 bg-paper pr-3"
      style={{ height, paddingLeft: gap - 1 /* minus the 1px border */ }}
    >
      <input
        type="color"
        aria-label={`${label} picker`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="shrink-0 shadow-ring"
        style={{ width: SWATCH, height: SWATCH, borderRadius: FIELD_RADIUS - gap }}
      />
      <input
        aria-label={`${label} hex`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && commit((e.target as HTMLInputElement).value)}
        className="w-full min-w-0 bg-transparent font-mono text-help uppercase text-ink outline-none"
        spellCheck={false}
      />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-8 shrink-0 rounded-full transition-colors ${checked ? "bg-ink" : "bg-ink/12"}`}
    >
      <span
        className={`absolute left-0 top-0.5 size-4 rounded-full bg-paper shadow-sm transition-transform ${
          checked ? "translate-x-3.5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export function ToggleRow({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <span className="text-ui">{label}</span>
        {help && <span className="text-help text-ink/50">{help}</span>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export function Chip({ children, onRemove, removeLabel }: { children: ReactNode; onRemove?: () => void; removeLabel?: string }) {
  return (
    <span className="inline-flex h-7 items-center overflow-hidden rounded-chip border-[0.5px] border-ink/8 bg-ink/[0.03]">
      <span className={`px-1.5 text-help tracking-[-0.005em] text-ink/64 ${onRemove ? "border-r-[0.5px] border-ink/8" : ""}`}>
        {children}
      </span>
      {onRemove && (
        <button aria-label={removeLabel} onClick={onRemove} className="flex h-full items-center px-1 text-ink/40 hover:text-ink">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M4.5 4.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
      )}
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
        className="h-7 w-16 rounded-chip border border-ink/20 bg-paper px-2 text-help outline-none"
      />
    );
  }
  return (
    <button
      onClick={() => setEditing(true)}
      className="inline-flex h-7 items-center gap-1 rounded-chip border border-dashed border-ink/10 pl-1.5 pr-1 text-help text-ink/50 hover:border-ink/20 hover:text-ink/64"
    >
      Add
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function GhostButton({ children, onClick, label }: { children: ReactNode; onClick: () => void; label?: string }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-7 items-center gap-1 rounded-chip px-1.5 text-help text-ink/50 hover:bg-ink/[0.04] hover:text-ink"
    >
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
        <div role="radiogroup" aria-label={`${label} unit`} className="flex h-9 shrink-0 rounded-input bg-ink/[0.04] p-0.5">
          {(["px", "%"] as const).map((u) => (
            <button
              key={u}
              role="radio"
              aria-checked={unit === u}
              onClick={() => unit !== u && onUnit(u)}
              className={`tc-press w-8 rounded-[8px] text-help ${unit === u ? "bg-paper text-ink shadow-ring" : "text-ink/50 hover:text-ink"}`}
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
            className="tc-press flex size-9 shrink-0 items-center justify-center rounded-input border border-ink/12 text-ink/50 hover:text-ink"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {open && (
            <>
              <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
              {/* Menu 12 radius, 4 padding → options 8 (concentric). */}
              <ul
                role="listbox"
                aria-label={`${label} spacing steps`}
                className="tc-menu absolute right-0 top-10 z-30 max-h-56 w-32 overflow-auto rounded-control bg-paper p-1 shadow-dialog"
              >
                <li className="px-2 pb-1 pt-0.5 text-help text-ink/50">Spacing steps</li>
                {presets!.map((p) => (
                  <li
                    key={p}
                    role="option"
                    aria-selected={p === value}
                    onClick={() => {
                      onChange(p);
                      setOpen(false);
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-chip px-2 py-1 text-ui tabular-nums hover:bg-ink/[0.05] ${p === value ? "text-ink" : "text-ink/64"}`}
                  >
                    {p}
                    <span className="text-help text-ink/40">px</span>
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

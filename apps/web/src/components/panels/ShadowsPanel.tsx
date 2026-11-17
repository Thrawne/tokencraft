"use client";

import { SHADOW_ROLES, SHADOW_STEPS, type ShadowStyle } from "@tokencraft/core";
import type { CSSProperties } from "react";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Field, Segmented, TokenTag } from "../ui";

const ROLE_HELP: Record<string, string> = {
  button: "Buttons and small raised controls",
  card: "Cards and panels resting on the page",
  dropdown: "Menus, popovers and tooltips",
  modal: "Dialogs and sheets above everything",
};

/** Shadow style + the five steps and four roles it produces, shown on the system's own surface. */
export function ShadowsPanel() {
  const style = useBuilder((s) => s.config.shadow?.style ?? "soft");
  const update = useBuilder((s) => s.update);
  const dark = useBuilder((s) => s.dark);
  const { vars, darkVars } = useSystem();
  const v = dark ? darkVars : vars;
  // Each sample is drawn with the system's own variables, on its own background.
  const plate: CSSProperties = { ...(v as CSSProperties), background: "var(--color-surface)" };

  return (
    <>
      <Field label="Style" lock="shadows" help="One setting for every shadow. Tinted with your darkest neutral, so they match the greys.">
        <Segmented
          label="Shadow style"
          value={style}
          options={[
            { value: "flat", label: "Flat" },
            { value: "subtle", label: "Subtle" },
            { value: "soft", label: "Soft" },
            { value: "bold", label: "Bold" },
          ]}
          onChange={(s: ShadowStyle) => update((d) => void (d.shadow = { style: s }))}
        />
      </Field>

      <Field label="Steps" help="Two layers each: a tight contact shadow and a soft ambient one.">
        {/* Plate 12 radius, 16 padding; samples sit on it with the system's card radius. */}
        <div className="grid grid-cols-5 gap-3 rounded-[12px] p-4" style={plate}>
          {SHADOW_STEPS.map((step) => (
            <div key={step} className="flex flex-col items-center gap-2">
              <span className="aspect-square w-full" style={{ background: "var(--color-background)", borderRadius: "var(--radius-md)", boxShadow: `var(--shadow-${step})` }} />
              <span className="font-mono text-[12px] text-g-500">{step}</span>
            </div>
          ))}
        </div>
      </Field>

      <Field label="Roles" help="Use these in your UI; they point at a step, so changing the style updates them all.">
        <div className="flex flex-col gap-2">
          {Object.entries(SHADOW_ROLES).map(([role, step]) => (
            <div key={role} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-col">
                <span className="text-[14px] leading-5 text-g-900">{role[0]!.toUpperCase() + role.slice(1)}</span>
                <span className="truncate text-[12px] leading-4 text-g-400">{ROLE_HELP[role]}</span>
              </span>
              <TokenTag>{`shadow-${role} → ${step}`}</TokenTag>
            </div>
          ))}
        </div>
      </Field>
    </>
  );
}

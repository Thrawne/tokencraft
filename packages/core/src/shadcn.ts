/**
 * shadcn/ui registry export. A `registry:theme` item the shadcn CLI installs with
 * `npx shadcn@latest add <file or URL>`: it writes our colours into the project's :root and
 * .dark blocks under shadcn's own variable names, so every shadcn component picks the
 * system up with no other changes. Our extra roles (success, warning, info, fonts, shadows)
 * come along as Tailwind theme variables.
 */

import { applyMode, buildTokens } from "./build";
import { brandConfig } from "./brands";
import { STATE_NAMES } from "./config";
import { shadowCss } from "./css";
import { resolveTree, type ResolvedToken } from "./resolve";
import { slugify, type DesignSystem } from "./system";
import type { ColorValue, DimensionValue } from "./types";

export interface ShadcnRegistryItem {
  $schema: string;
  name: string;
  type: "registry:theme";
  title: string;
  description: string;
  cssVars: {
    theme: Record<string, string>;
    light: Record<string, string>;
    dark: Record<string, string>;
  };
}

/** shadcn variable ← our semantic role (or a raw scale step for the few with no role). */
const MAP: Array<[shadcn: string, light: string, dark?: string]> = [
  ["background", "semantic.color.background"],
  ["foreground", "semantic.color.foreground"],
  // Cards and popovers sit on the page colour with a border, as in shadcn's own themes.
  ["card", "semantic.color.background"],
  ["card-foreground", "semantic.color.foreground"],
  ["popover", "semantic.color.background"],
  ["popover-foreground", "semantic.color.foreground"],
  ["primary", "semantic.color.accent"],
  ["primary-foreground", "semantic.color.accent-foreground"],
  // Secondary buttons are quiet greys: the light end of the neutral scale, the dark end in dark mode.
  ["secondary", "primitive.color.neutral.100", "primitive.color.neutral.800"],
  ["secondary-foreground", "semantic.color.foreground"],
  ["muted", "semantic.color.surface"],
  ["muted-foreground", "semantic.color.muted-foreground"],
  // shadcn's "accent" is the hover/selected tint in menus and ghost buttons.
  ["accent", "semantic.color.accent-subtle"],
  ["accent-foreground", "semantic.color.accent-text"],
  ["destructive", "semantic.color.destructive"],
  ["destructive-foreground", "semantic.color.destructive-foreground"],
  ["border", "semantic.color.border"],
  ["input", "semantic.color.input"],
  ["ring", "semantic.color.ring"],
  ["chart-1", "semantic.color.accent"],
  ["chart-2", "semantic.color.info"],
  ["chart-3", "semantic.color.success"],
  ["chart-4", "semantic.color.warning"],
  ["chart-5", "semantic.color.destructive"],
  ["sidebar", "semantic.color.surface"],
  ["sidebar-foreground", "semantic.color.foreground"],
  ["sidebar-primary", "semantic.color.accent"],
  ["sidebar-primary-foreground", "semantic.color.accent-foreground"],
  ["sidebar-accent", "semantic.color.accent-subtle"],
  ["sidebar-accent-foreground", "semantic.color.accent-text"],
  ["sidebar-border", "semantic.color.border"],
  ["sidebar-ring", "semantic.color.ring"],
];

const hex = (t?: ResolvedToken) => (t?.value as ColorValue | undefined)?.hex?.toLowerCase();
const px = (t?: ResolvedToken) => {
  const d = t?.value as DimensionValue | undefined;
  return d ? `${d.value}${d.unit}` : undefined;
};

const stack = (family: string, fallback: string) => `"${family}", ${fallback}`;

/** `brandId` picks one brand: a shadcn project holds one theme, so each brand is its own item. */
export function toShadcnRegistry(system: DesignSystem, brandId: string | null = null): ShadcnRegistryItem {
  const brand = brandId ? system.config.brands?.find((b) => b.id === brandId) : undefined;
  const config = brandConfig(system.config, brand?.id ?? null);
  const title = brand ? `${system.name} ${brand.name}` : system.name;
  const tree = buildTokens(config);
  const light = resolveTree(tree);
  const dark = resolveTree(applyMode(tree, "dark"));

  const colours = (r: Map<string, ResolvedToken>, isDark: boolean) => {
    const out: Record<string, string> = {};
    for (const [name, l, d] of MAP) {
      // A removed scale step falls back to the surface role.
      const v = hex(r.get(isDark && d ? d : l)) ?? (l.startsWith("primitive.") ? hex(r.get("semantic.color.surface")) : undefined);
      if (v) out[name] = v;
    }
    // Our extra states, as shadcn-style pairs (success / success-foreground…).
    for (const s of STATE_NAMES) {
      if (s === "destructive") continue;
      out[s] = hex(r.get(`semantic.color.${s}`))!;
      out[`${s}-foreground`] = hex(r.get(`semantic.color.${s}-foreground`))!;
    }
    return out;
  };

  const lightVars = colours(light, false);
  // shadcn derives sm/md/lg/xl from one radius; ours is the field/button/card radius.
  lightVars.radius = px(light.get("semantic.radius.card")) ?? `${config.radius.md}px`;

  const theme: Record<string, string> = {
    "font-sans": stack(config.typography.bodyFamily, "ui-sans-serif, system-ui, sans-serif"),
    "font-heading": stack(config.typography.headingFamily, "ui-sans-serif, system-ui, sans-serif"),
  };
  // Map the extra roles into Tailwind so bg-success, text-warning-foreground… work.
  for (const s of STATE_NAMES) {
    if (s === "destructive") continue;
    theme[`color-${s}`] = `var(--${s})`;
    theme[`color-${s}-foreground`] = `var(--${s}-foreground)`;
  }
  // Shadows: shadow-xs … shadow-xl follow the system's shadow style.
  for (const t of light.values()) {
    if (t.type === "shadow" && t.path.startsWith("primitive.shadow.")) theme[`shadow-${t.path.split(".").pop()}`] = shadowCss(t.value);
  }

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: slugify(title),
    type: "registry:theme",
    title,
    description: `${title} design system from TokenCraft: light and dark colours, radius, fonts and shadows.`,
    cssVars: { theme, light: lightVars, dark: colours(dark, true) },
  };
}

export function toShadcnFile(system: DesignSystem, brandId: string | null = null) {
  const item = toShadcnRegistry(system, brandId);
  return {
    filename: `${item.name}.shadcn.json`,
    mime: "application/json",
    content: `${JSON.stringify(item, null, 2)}\n`,
  };
}

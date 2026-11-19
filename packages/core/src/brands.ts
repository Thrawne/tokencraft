/**
 * Brands: several looks on one system. A brand has its own colours, fonts and corner radius;
 * spacing, the type scale, shadows, motion, breakpoints and icons stay shared. The system's
 * own values are the main brand, so a system with no extra brands works exactly as before.
 */

import { applyMode, buildTokens } from "./build";
import type { Brand, SystemConfig } from "./config";
import { slugify } from "./system";
import type { Token, TokenGroup } from "./types";

/** The CSS / file name for a brand: "Acme Kids" → "acme-kids". */
export function brandSlug(brand: Pick<Brand, "name">): string {
  return slugify(brand.name);
}

/** A brand's own values, taken from a config (deep copies, so later edits don't leak). */
function pickBrand(config: SystemConfig): Omit<Brand, "id" | "name"> {
  const { accent, neutralTint, overrides, removed, textOn } = config.color;
  return structuredClone({
    color: { accent, neutralTint, overrides, removed, textOn },
    typography: { headingFamily: config.typography.headingFamily, bodyFamily: config.typography.bodyFamily },
    radius: config.radius,
  });
}

/** The system as one brand sees it: shared values, with that brand's own on top. `null` = the main brand. */
export function brandConfig(config: SystemConfig, brandId: string | null): SystemConfig {
  const brand = brandId ? config.brands?.find((b) => b.id === brandId) : undefined;
  if (!brand) return config;
  const out = structuredClone(config);
  out.color = { ...out.color, ...structuredClone(brand.color) };
  out.typography = { ...out.typography, ...brand.typography };
  out.radius = { ...brand.radius };
  return out;
}

/**
 * Write an edited brand view back into the system. Shared values come from `edited`; the
 * brand's own values go to that brand, and the main brand's stay as they were.
 */
export function writeBrand(config: SystemConfig, brandId: string | null, edited: SystemConfig): SystemConfig {
  const brands = config.brands ?? [];
  if (!brandId || !brands.some((b) => b.id === brandId)) return { ...edited, brands: config.brands };
  const main = pickBrand(config);
  const out = structuredClone(edited);
  out.color = { ...out.color, ...main.color };
  out.typography = { ...out.typography, ...main.typography };
  out.radius = main.radius;
  out.brands = brands.map((b) => (b.id === brandId ? { ...b, ...pickBrand(edited) } : b));
  return out;
}

/** A new brand that starts as a copy of `from` (the brand being viewed), so it looks the same until edited. */
export function addBrand(config: SystemConfig, name: string, from: string | null = null): { config: SystemConfig; id: string } {
  const id = crypto.randomUUID();
  const brand: Brand = { id, name: uniqueBrandName(config, name), ...pickBrand(brandConfig(config, from)) };
  return { config: { ...config, brands: [...(config.brands ?? []), brand] }, id };
}

export function renameBrand(config: SystemConfig, brandId: string, name: string): SystemConfig {
  const trimmed = name.trim();
  if (!trimmed) return config;
  return { ...config, brands: (config.brands ?? []).map((b) => (b.id === brandId ? { ...b, name: uniqueBrandName(config, trimmed, brandId) } : b)) };
}

export function removeBrand(config: SystemConfig, brandId: string): SystemConfig {
  return { ...config, brands: (config.brands ?? []).filter((b) => b.id !== brandId) };
}

/** Brand names must give distinct slugs, since CSS selects them by slug. */
function uniqueBrandName(config: SystemConfig, name: string, except?: string): string {
  const taken = new Set((config.brands ?? []).filter((b) => b.id !== except).map(brandSlug));
  taken.add("main");
  if (!taken.has(slugify(name))) return name;
  for (let i = 2; ; i++) if (!taken.has(slugify(`${name} ${i}`))) return `${name} ${i}`;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The main brand's token tree, with every other brand's differing values recorded on each
 * token as modes, beside "dark": `modes["brand:<slug>"]` and `modes["brand:<slug>:dark"]`.
 * Only differences are written. Read them back as: brand = modes["brand:x"] ?? $value;
 * brand dark = modes["brand:x:dark"] ?? modes.dark ?? $value.
 */
export function buildBrandedTokens(config: SystemConfig): TokenGroup {
  const tree = buildTokens(config);
  const brands = config.brands ?? [];
  if (!brands.length) return tree;
  const baseDark = applyMode(tree, "dark");
  for (const brand of brands) {
    const light = buildTokens(brandConfig(config, brand.id));
    const dark = applyMode(light, "dark");
    const slug = brandSlug(brand);
    const walk = (base: TokenGroup, bDark: TokenGroup, l: TokenGroup, d: TokenGroup) => {
      for (const [k, node] of Object.entries(base)) {
        if (k.startsWith("$") || typeof node !== "object" || node === null) continue;
        const ln = l[k] as TokenGroup | Token | undefined;
        const dn = d[k] as TokenGroup | Token | undefined;
        if (!ln || !dn) continue;
        if ("$value" in node) {
          const token = node as Token;
          const modes: Record<string, unknown> = {};
          if (!same((ln as Token).$value, token.$value)) modes[`brand:${slug}`] = (ln as Token).$value;
          if (!same((dn as Token).$value, (bDark[k] as Token).$value)) modes[`brand:${slug}:dark`] = (dn as Token).$value;
          if (Object.keys(modes).length) {
            const ext = (token.$extensions ?? {}) as Record<string, { modes?: Record<string, unknown> } & Record<string, unknown>>;
            const own = ext["app.tokencraft"] ?? {};
            token.$extensions = { ...ext, "app.tokencraft": { ...own, modes: { ...own.modes, ...modes } } };
          }
        } else walk(node as TokenGroup, bDark[k] as TokenGroup, ln as TokenGroup, dn as TokenGroup);
      }
    };
    walk(tree, baseDark, light, dark);
  }
  return tree;
}

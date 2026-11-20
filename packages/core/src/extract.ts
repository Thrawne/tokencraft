import { standInFor, type FontGeneric } from "./standin";
/**
 * Extraction: a starting system from something that already exists, a live website's CSS
 * or an image (a logo, a screenshot, a moodboard). Pure functions: the web app fetches the
 * site or reads the pixels, this turns them into a SystemConfig plus a plain account of what
 * was found, so the user can review it before anything is created.
 */

import { formatHex, oklch, parse } from "culori";
import { defaultConfig, STATE_NAMES, type StateName, type SystemConfig } from "./config";

/** Where a value came from: found on the site/image, or our default because nothing was. */
export type Origin = "found" | "default";

export interface Finding<T> {
  value: T;
  origin: Origin;
  /** Short human note, e.g. "--brand, used 41 times". */
  note?: string;
}

export interface Extraction {
  config: SystemConfig;
  accent: Finding<string>;
  neutralTint: Finding<number>;
  states: Record<StateName, Finding<string>>;
  headingFamily: Finding<string>;
  bodyFamily: Finding<string>;
  baseSize: Finding<number>;
  radius: Finding<SystemConfig["radius"]>;
  spacing: Finding<"4pt" | "8pt">;
  /** Other strong colours seen, most used first (for the review screen). */
  palette: string[];
}

interface Lch {
  l: number;
  c: number;
  h: number;
}

const lchOf = (color: string): Lch | null => {
  const p = parse(color);
  if (!p || (p.alpha !== undefined && p.alpha < 0.5)) return null;
  const o = oklch(p);
  return o ? { l: o.l, c: o.c ?? 0, h: o.h ?? 0 } : null;
};

const hueDist = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/* ───────────────────────────── colours ───────────────────────────── */

interface Weighted {
  hex: string;
  lch: Lch;
  weight: number;
  count: number;
  /** Custom property that named it, if any (e.g. "--brand"). */
  name?: string;
}

/** Hue windows (OKLCH degrees) for state colours. */
const STATE_HUES: Record<StateName, [min: number, max: number]> = {
  destructive: [10, 40],
  warning: [55, 95],
  info: [225, 270],
  success: [130, 170],
};

const STATE_WORDS: Record<StateName, RegExp> = {
  destructive: /error|danger|destructive|critical|negative/,
  warning: /warn|caution|attention/,
  info: /info|notice/,
  success: /success|positive|(^|-)valid\b|(^|-)ok\b/,
};

const ACCENT_WORDS = /primary|brand|accent|theme|main|cta|highlight/;

/** Merge near-identical colours so one brand colour written three ways counts once. */
function merge(colors: Weighted[]): Weighted[] {
  const out: Weighted[] = [];
  for (const c of [...colors].sort((a, b) => b.weight - a.weight)) {
    const twin = out.find((o) => Math.abs(o.lch.l - c.lch.l) < 0.04 && Math.abs(o.lch.c - c.lch.c) < 0.03 && (o.lch.c < 0.03 || hueDist(o.lch.h, c.lch.h) < 8));
    if (twin) {
      twin.weight += c.weight;
      twin.count += c.count;
      twin.name ??= c.name;
    } else out.push({ ...c });
  }
  return out.sort((a, b) => b.weight - a.weight);
}

/** Usable as a brand colour: clearly coloured, neither near-white nor near-black. */
const isChromatic = (x: Lch) => x.c >= 0.06 && x.l >= 0.3 && x.l <= 0.88;

function pickColors(colors: Weighted[], fallback = defaultConfig().color) {
  const merged = merge(colors);
  const chromatic = merged.filter((c) => isChromatic(c.lch));

  // Accent: the most-used colour, strongly preferring one a variable names as the brand.
  const accentPick = [...chromatic].sort((a, b) => score(b) - score(a))[0];
  function score(c: Weighted) {
    return c.weight * (c.name && ACCENT_WORDS.test(c.name) ? 4 : 1) * (0.6 + c.lch.c);
  }
  const accent: Finding<string> = accentPick
    ? { value: accentPick.hex, origin: "found", note: describe(accentPick) }
    : { value: fallback.accent, origin: "default", note: "No clear brand colour found" };

  // Neutrals: average chroma of the greys; tint 1 ≈ chroma 0.027 at mid-ramp (see generateNeutralRamp).
  // Weighted median, so one beige panel doesn't tint every grey.
  const greys = merged.filter((c) => c.lch.c < 0.035 && c.lch.l > 0.12 && c.lch.l < 0.985);
  const greyWeight = greys.reduce((s, g) => s + g.weight, 0);
  let acc = 0;
  const mid = [...greys].sort((a, b) => a.lch.c - b.lch.c).find((g) => (acc += g.weight) >= greyWeight / 2);
  // Our neutrals lean toward the accent's hue, so greys of another hue (cream beside a pink brand) count for less.
  const sameHue = mid && accentPick && mid.lch.c > 0.004 ? clamp(1 - hueDist(mid.lch.h, accentPick.lch.h) / 90, 0, 1) : 1;
  const median = (mid?.lch.c ?? 0) * sameHue;
  const neutralTint: Finding<number> =
    greyWeight > 0
      ? {
          value: Math.round(clamp(median / 0.027, 0, 1) * 20) / 20,
          origin: "found",
          note: `${greys.length} grey${greys.length === 1 ? "" : "s"}`,
        }
      : { value: fallback.neutralTint, origin: "default" };

  const states = {} as Record<StateName, Finding<string>>;
  for (const s of STATE_NAMES) {
    const [lo, hi] = STATE_HUES[s];
    // A name only counts if the colour also roughly fits ("--invalid-success" can't be red).
    const fits = (c: Weighted, slack: number) => hueDist(c.lch.h, (lo + hi) / 2) <= (hi - lo) / 2 + slack;
    const named = chromatic.find((c) => c.name && STATE_WORDS[s].test(c.name) && fits(c, 30));
    const byHue = chromatic.find((c) => c.lch.c >= 0.1 && fits(c, 0) && c !== accentPick);
    const pick = named ?? byHue;
    states[s] = pick ? { value: pick.hex, origin: "found", note: describe(pick) } : { value: fallback.states[s], origin: "default" };
  }

  const palette = chromatic.slice(0, 8).map((c) => c.hex);
  return { accent, neutralTint, states, palette };
}

function describe(c: Weighted) {
  const uses = `used ${c.count} time${c.count === 1 ? "" : "s"}`;
  return c.name ? `${c.name}, ${uses}` : uses;
}

/* ───────────────────────────── CSS ───────────────────────────── */

const COLOR_RE = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\([^()]*\)/gi;

const GENERIC_FONTS = new Set(
  [
    "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "ui-rounded",
    "-apple-system", "blinkmacsystemfont", "segoe ui", "roboto", "helvetica neue", "helvetica", "arial", "noto sans", "sans",
    "apple color emoji", "segoe ui emoji", "segoe ui symbol", "noto color emoji", "emoji", "math", "inherit", "initial", "unset",
    "var", "liberation sans", "times new roman", "times", "georgia", "courier new", "courier", "menlo", "monaco", "consolas",
    "sfmono-regular", "sf mono", "ubuntu", "cantarell", "fira sans", "droid sans", "oxygen", "oxygen sans", "oxygen-sans",
    // East Asian system fallbacks, often listed before the brand font.
    "hiragino sans", "hiragino kaku gothic pro", "hiragino kaku gothic pron", "meiryo", "yu gothic", "ms pgothic", "pingfang sc", "microsoft yahei", "malgun gothic",
  ].map((s) => s.toLowerCase()),
);

/** Icon and symbol fonts: never a heading or body face, however often they appear. */
const ICON_FONT = /icon|glyph|symbol|emoji|awesome|videojs|vjs|dashicons|fontello|icomoon|ionicons|feather|lucide|bootstrap-icons|material-design/i;
/** Rules styling icons (".vjs-play", "[class^=icon-]", ".fa-…"): their fonts aren't text fonts. */
const ICON_SELECTOR = /\bvjs-|icon|glyph|\.fa[-\s.]|\.fa$|symbol|\.mi\b|material-symbols/;

/** First real family in a font-family list ("Inter var", sans-serif → "Inter var"). */
function firstFamily(value: string): string | null {
  for (const raw of value.split(",")) {
    const name = raw.trim().replace(/^["']|["']$/g, "").replace(/\s*!important$/, "").trim();
    if (!name || name.startsWith("var(") || name.startsWith("__")) continue;
    if (GENERIC_FONTS.has(name.toLowerCase())) continue;
    // A family name starts with a letter and isn't a CSS keyword or a dimension.
    if (!/^[a-z][\w\s-]*$/i.test(name) || /^(normal|none|auto|bold|italic|source|default|revert|layer)$/i.test(name)) return null;
    return name;
  }
  return null;
}

/** Next.js-style hashed names ("__Inter_d65c78", "Inter Fallback") → the real family. */
function cleanFamily(name: string): string {
  return name
    .replace(/^__/, "")
    .replace(/_[0-9a-f]{4,}$/i, "")
    .replace(/_/g, " ")
    .replace(/\s+(fallback|variable|var)$/i, "")
    .trim();
}

const px = (v: string, base = 16): number | null => {
  const m = /^(-?[\d.]+)(px|rem|em)?$/.exec(v.trim());
  if (!m) return null;
  const n = parseFloat(m[1]!);
  return m[2] === "rem" || m[2] === "em" ? n * base : n;
};

function mode(values: number[]): number | undefined {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
}

export interface CssSource {
  /** All the site's CSS: linked stylesheets, <style> blocks and inline styles, joined. */
  css: string;
  /** Families the page loads from Google Fonts (from its <link> tags). */
  googleFamilies?: string[];
  /** <meta name="theme-color">, if any. */
  themeColor?: string;
}

export interface ExtractOptions {
  /** Is this a Google Font? Families that aren't are kept as local (self-hosted) fonts. */
  isGoogleFont?: (family: string) => boolean;
}

/** Read a site's CSS and infer a starting system from it. */
export function extractFromCss(src: CssSource, opts: ExtractOptions = {}): Extraction {
  const base = defaultConfig();
  const css = src.css.replace(/\/\*[\s\S]*?\*\//g, "");

  const colors: Weighted[] = [];
  const families = { heading: new Map<string, number>(), body: new Map<string, number>() };
  /** What each family's own stack falls back to, a hint for choosing its stand-in. */
  const generics = new Map<string, FontGeneric>();
  const radii: number[] = [];
  const gaps: number[] = [];
  const bodySizes: number[] = [];
  const bump = (m: Map<string, number>, k: string, w: number) => m.set(k, (m.get(k) ?? 0) + w);

  // Rules: "selector { declarations }". Innermost blocks only, which is what we want inside @media.
  const RULE = /([^{}]*)\{([^{}]*)\}/g;

  // Custom properties first, so `font-family: var(--brand-font)` and `color: var(--primary)` resolve.
  const defs = new Map<string, string>();
  for (const [, , body] of css.matchAll(RULE)) {
    for (const m of (body ?? "").matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) if (!defs.has(m[1]!)) defs.set(m[1]!, m[2]!.trim());
  }
  const resolve = (value: string, depth = 0): string =>
    depth > 6 || !value.includes("var(")
      ? value
      : resolve(
          value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (_, name: string, fb?: string) => defs.get(name) ?? fb ?? ""),
          depth + 1,
        );

  for (const [, selRaw, body] of css.matchAll(RULE)) {
    const sel = (selRaw ?? "").trim().toLowerCase();
    if (sel.startsWith("@font-face") || sel.includes("@keyframes") || /^(from|to|\d+%)/.test(sel)) continue;
    const isButton = /btn|button|cta|primary/.test(sel);
    const isHeading = /(^|[\s,>+~])h[1-3]\b|heading|title|display|hero/.test(sel);
    const isBody = /(^|[\s,])(html|body|:root|p)\b/.test(sel);

    for (const decl of (body ?? "").split(";")) {
      const i = decl.indexOf(":");
      if (i < 0) continue;
      const prop = decl.slice(0, i).trim().toLowerCase();
      const written = decl.slice(i + 1).trim();
      if (!written) continue;
      // `var(--x)` usages credit --x by name; definitions are counted where they're written.
      const refName = /^var\(\s*(--[\w-]+)/.exec(written)?.[1];
      const value = prop.startsWith("--") ? written : resolve(written);
      const varName = prop.startsWith("--") ? prop : refName;

      for (const m of value.matchAll(COLOR_RE)) {
        const lch = lchOf(m[0]);
        if (!lch) continue;
        let weight = 1;
        if (varName) weight += ACCENT_WORDS.test(varName) ? 6 : 0;
        if (isButton && /background/.test(prop)) weight += 5;
        if (/^a\b|link/.test(sel) && prop === "color") weight += 2;
        colors.push({ hex: formatHex(parse(m[0]))!, lch, weight, count: 1, name: varName });
      }

      const fontVar = prop.startsWith("--") && /font-?famil(y|ies)|(^|-)font(s)?-(sans|serif|display|heading|body|text|base|primary|regular|main|brand)$/.test(prop);
      if (prop === "font-family" || fontVar) {
        const fam = firstFamily(fontVar ? resolve(value) : value);
        if (fam) {
          const name = cleanFamily(fam);
          if (/mono|code/i.test(prop + (refName ?? "") + name)) continue;
          if (ICON_FONT.test(name) || ICON_SELECTOR.test(sel)) continue;
          if (!generics.has(name)) {
            const stack = fontVar ? resolve(value) : value;
            generics.set(name, /\bmonospace\b/.test(stack) ? "mono" : /(^|[\s,"'])serif\b/.test(stack) ? "serif" : "sans");
          }
          const hint = prop + (refName ?? "");
          const headingHint = /heading|display|title|(^|-)h[1-3](-|$)/.test(hint);
          if (isHeading || headingHint) bump(families.heading, name, 3);
          if (!headingHint) bump(families.body, name, isBody || /body|sans|base|text|regular/.test(hint) ? 3 : 1);
        }
      } else if (prop === "border-radius" || /^--.*radius/.test(prop)) {
        for (const part of value.split(/\s+/)) {
          const n = px(part);
          if (n !== null && n > 0 && n < 40) radii.push(Math.round(n));
        }
      } else if (/^(gap|row-gap|column-gap|padding|margin)(-|$)/.test(prop) || /^--.*(space|spacing|gap)/.test(prop)) {
        for (const part of value.split(/\s+/)) {
          const n = px(part);
          if (n !== null && n >= 4 && n <= 96 && Number.isInteger(n)) gaps.push(n);
        }
      } else if ((prop === "font-size" && isBody) || /^--.*font-?size.*(base|body|md|default|paragraph)/.test(prop)) {
        const n = px(value);
        if (n !== null && n >= 12 && n <= 22) bodySizes.push(Math.round(n));
      }
    }
  }

  if (src.themeColor) {
    const lch = lchOf(src.themeColor);
    if (lch) colors.push({ hex: formatHex(parse(src.themeColor))!, lch, weight: 8, count: 1, name: "theme-color" });
  }

  const picked = pickColors(colors, base.color);

  // Fonts: Google-loaded families get a boost (the site went out of its way to load them).
  for (const g of src.googleFamilies ?? []) {
    bump(families.body, g, 2);
    bump(families.heading, g, 1);
  }
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const bodyName = top(families.body);
  const headingName = top(families.heading) ?? bodyName;
  const bodyFamily: Finding<string> = bodyName ? { value: bodyName, origin: "found" } : { value: base.typography.bodyFamily, origin: "default" };
  const headingFamily: Finding<string> = headingName ? { value: headingName, origin: "found" } : { value: base.typography.headingFamily, origin: "default" };

  const size = mode(bodySizes);
  const baseSize: Finding<number> = size ? { value: size, origin: "found" } : { value: base.typography.baseSize, origin: "default" };

  // Radius: the most common small radius is the main one (cards, buttons, fields).
  const md = mode(radii.filter((r) => r >= 2 && r <= 24));
  const radius: Finding<SystemConfig["radius"]> =
    md !== undefined
      ? { value: { sm: Math.max(0, Math.round(md / 2)), md, lg: Math.round(md * 1.5) }, origin: "found", note: `${radii.length} radius value${radii.length === 1 ? "" : "s"}` }
      : { value: { ...base.radius }, origin: "default" };

  // Spacing: mostly multiples of 8 → 8pt, else 4pt.
  const on8 = gaps.filter((g) => g % 8 === 0).length;
  const on4 = gaps.filter((g) => g % 4 === 0).length;
  const spacing: Finding<"4pt" | "8pt"> =
    gaps.length >= 6 ? { value: on8 / gaps.length >= 0.75 ? "8pt" : "4pt", origin: "found", note: `${on4} of ${gaps.length} values on a 4px grid` } : { value: "4pt", origin: "default" };

  const config = build(base, { ...picked, headingFamily, bodyFamily, baseSize, radius, spacing }, opts, generics);
  return { config, ...picked, headingFamily, bodyFamily, baseSize, radius, spacing };
}

/* ───────────────────────────── images ───────────────────────────── */

/**
 * Read an image's pixels (RGBA, as from canvas getImageData; a small downscale is plenty)
 * and infer the colours. Everything else stays at our defaults.
 */
export function extractFromPixels(rgba: ArrayLike<number>): Extraction {
  const base = defaultConfig();
  // Bucket pixels coarsely (5 bits per channel), then weigh buckets like CSS colours.
  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3]! < 128) continue;
    const r = rgba[i]!, g = rgba[i + 1]!, b = rgba[i + 2]!;
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const bk = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
    bk.r += r;
    bk.g += g;
    bk.b += b;
    bk.n++;
    buckets.set(key, bk);
  }
  const colors: Weighted[] = [];
  for (const bk of buckets.values()) {
    const hex = formatHex({ mode: "rgb", r: bk.r / bk.n / 255, g: bk.g / bk.n / 255, b: bk.b / bk.n / 255 })!;
    const lch = lchOf(hex);
    if (lch) colors.push({ hex, lch, weight: bk.n, count: bk.n });
  }
  const picked = pickColors(colors, base.color);
  // Pixel counts aren't "uses"; say how much of the image it covers instead.
  const total = colors.reduce((s, c) => s + c.count, 0) || 1;
  const share = (hex: string) => {
    const m = merge(colors).find((c) => c.hex === hex);
    return m ? `${Math.max(1, Math.round((m.count / total) * 100))}% of the image` : undefined;
  };
  if (picked.accent.origin === "found") picked.accent.note = share(picked.accent.value);
  // Images rarely show state colours; edge pixels and shading only fake them. Keep ours.
  for (const s of STATE_NAMES) picked.states[s] = { value: base.color.states[s], origin: "default" };
  // Only colours that cover a real part of the image, not anti-aliasing.
  const merged = merge(colors);
  picked.palette = picked.palette.filter((hex) => (merged.find((c) => c.hex === hex)?.count ?? 0) / total >= 0.02);

  const keep = <T>(value: T): Finding<T> => ({ value, origin: "default" });
  const parts = {
    ...picked,
    headingFamily: keep(base.typography.headingFamily),
    bodyFamily: keep(base.typography.bodyFamily),
    baseSize: keep(base.typography.baseSize),
    radius: keep({ ...base.radius }),
    spacing: keep<"4pt" | "8pt">("4pt"),
  };
  return { config: build(base, parts), ...parts };
}

/* ───────────────────────────── assemble ───────────────────────────── */

function build(base: SystemConfig, f: Omit<Extraction, "config">, opts: ExtractOptions = {}, generics = new Map<string, FontGeneric>()): SystemConfig {
  const config = structuredClone(base);
  config.color.accent = f.accent.value;
  config.color.neutralTint = f.neutralTint.value;
  for (const s of STATE_NAMES) config.color.states[s] = f.states[s].value;
  config.typography.headingFamily = f.headingFamily.value;
  config.typography.bodyFamily = f.bodyFamily.value;
  config.typography.baseSize = f.baseSize.value;
  config.radius = f.radius.value;
  if (f.spacing.value === "8pt") config.spacing = { base: 8, max: 128, add: [], remove: [] };
  // Fonts that aren't on Google Fonts are the site's own: keep them local so we never fetch them.
  if (opts.isGoogleFont) {
    const local = [...new Set([f.headingFamily, f.bodyFamily].filter((x) => x.origin === "found" && !opts.isGoogleFont!(x.value)).map((x) => x.value))];
    config.typography.localFonts = local;
    // Something close from Google Fonts for everyone who doesn't have the brand font.
    if (local.length) config.typography.fontStandIns = Object.fromEntries(local.map((name) => [name, standInFor(name, generics.get(name))]));
  }
  return config;
}

/** Families a page loads from Google Fonts, read from its HTML (<link href="fonts.googleapis.com/css2?family=…">). */
export function googleFamiliesInHtml(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'\s>]+)/g)) {
    for (const part of m[1]!.replace(/&amp;/g, "&").split("&")) {
      if (!part.startsWith("family=")) continue;
      const name = decodeURIComponent(part.slice(7).split(":")[0]!.replace(/\+/g, " ")).split("|")[0]!.trim();
      if (name) out.add(name);
    }
  }
  return [...out];
}

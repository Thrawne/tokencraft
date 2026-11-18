/**
 * Import an existing system from a file. TokenCraft's own files carry the exact config and
 * come back unchanged. Anything else (W3C DTCG JSON, Tokens Studio, a shadcn theme, a CSS
 * file of custom properties) is turned into CSS variables and read by the same analysis as
 * the website import, so naming conventions like `color.brand.primary` or
 * `fontFamilies.heading` are understood.
 */

import { defaultConfig, STATE_NAMES, type StateName, type SystemConfig } from "./config";
import { extractFromCss, type Extraction, type ExtractOptions, type Finding } from "./extract";

export type ImportKind = "tokencraft" | "dtcg" | "tokens-studio" | "shadcn" | "css";

export interface ImportResult {
  kind: ImportKind;
  /** A name from the file if it has one, else from the file name. */
  name: string;
  extraction: Extraction;
  /** Tokens read, for the review screen ("142 tokens"). */
  tokenCount: number;
}

const KIND_LABEL: Record<ImportKind, string> = {
  tokencraft: "TokenCraft file",
  dtcg: "Design tokens (W3C DTCG)",
  "tokens-studio": "Tokens Studio",
  shadcn: "shadcn/ui theme",
  css: "CSS variables",
};
export const importKindLabel = (k: ImportKind) => KIND_LABEL[k];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const titleFromFile = (filename: string) =>
  filename
    .replace(/(\.shadcn|\.tokens|\.tokencraft)?\.(json|css)$/i, "")
    .replace(/[-_.]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim() || "Imported system";

/** fontFamilies → font-families, borderRadius → border-radius. */
const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/[\s_.]+/g, "-").toLowerCase();

/** An Extraction where every value is known exactly (TokenCraft's own files). */
function exact(config: SystemConfig, note: string): Extraction {
  const found = <T>(value: T): Finding<T> => ({ value, origin: "found", note });
  const states = Object.fromEntries(STATE_NAMES.map((s) => [s, found(config.color.states[s])])) as Record<StateName, Finding<string>>;
  return {
    config,
    accent: found(config.color.accent),
    neutralTint: found(config.color.neutralTint),
    states,
    headingFamily: found(config.typography.headingFamily),
    bodyFamily: found(config.typography.bodyFamily),
    baseSize: found(config.typography.baseSize),
    radius: found(config.radius),
    spacing: found<"4pt" | "8pt">(config.spacing.base === 8 ? "8pt" : "4pt"),
    palette: [],
  };
}

/** Fill sections an older file didn't have yet, like decodeShare does. */
function complete(c: SystemConfig): SystemConfig {
  const base = defaultConfig();
  return { ...base, ...c, color: { ...base.color, ...c.color }, typography: { ...base.typography, ...c.typography } };
}

function tokencraftConfig(json: Record<string, unknown>): { config: SystemConfig; name?: string } | null {
  // Our DTCG export: $extensions["app.tokencraft"].config.
  const ext = isObj(json.$extensions) ? json.$extensions["app.tokencraft"] : undefined;
  if (isObj(ext) && isObj(ext.config) && isObj(ext.config.color)) return { config: complete(ext.config as unknown as SystemConfig), name: typeof ext.name === "string" ? ext.name : undefined };
  // The Claude connector file (<id>.tokencraft.json): its `tokens` field is the DTCG export.
  if (json.format && typeof json.tokens === "string") {
    try {
      const inner = tokencraftConfig(JSON.parse(json.tokens) as Record<string, unknown>);
      if (inner) return { ...inner, name: typeof json.name === "string" ? json.name : inner.name };
    } catch {
      /* not ours */
    }
  }
  return null;
}

/* ── JSON token trees → CSS variables ─────────────────────────────── */

interface Flat {
  path: string[];
  type?: string;
  value: unknown;
}

/** Every token in a DTCG ($value) or Tokens Studio (value) tree, depth first. */
function flatten(node: unknown, path: string[] = [], out: Flat[] = [], inheritedType?: string): Flat[] {
  if (!isObj(node)) return out;
  const type = typeof node.$type === "string" ? node.$type : typeof node.type === "string" && !("value" in node) ? undefined : inheritedType;
  if ("$value" in node) {
    out.push({ path, type: (node.$type as string) ?? inheritedType, value: node.$value });
    return out;
  }
  if ("value" in node && ("type" in node || typeof node.value !== "object" || Array.isArray(node.value))) {
    out.push({ path, type: (node.type as string) ?? inheritedType, value: node.value });
    return out;
  }
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith("$")) continue;
    // Dark sets and modes would fight the light values; light is what a system starts from.
    if (/(^|[-_ ])dark($|[-_ ])/i.test(k)) continue;
    flatten(v, [...path, k], out, type);
  }
  return out;
}

const dim = (v: unknown): string | undefined => {
  if (typeof v === "number") return `${v}px`;
  if (typeof v === "string") return v;
  if (isObj(v) && typeof v.value === "number") return `${v.value}${typeof v.unit === "string" ? v.unit : "px"}`;
  return undefined;
};

const colour = (v: unknown): string | undefined => {
  if (typeof v === "string") return v;
  if (isObj(v) && typeof v.hex === "string") return v.hex;
  if (isObj(v) && Array.isArray(v.components) && v.components.length >= 3) {
    const [r, g, b] = (v.components as number[]).map((n) => Math.round(Math.max(0, Math.min(1, n)) * 255));
    return `rgb(${r} ${g} ${b})`;
  }
  return undefined;
};

const family = (v: unknown): string | undefined =>
  Array.isArray(v) ? v.map((f) => (/\s/.test(String(f)) && !/^["']/.test(String(f)) ? `"${f}"` : String(f))).join(", ") : typeof v === "string" ? v : undefined;

function treeToCss(tokens: Flat[]): string {
  // Aliases ("{color.brand.500}") point at full paths, or, in Tokens Studio, paths without the set name.
  const index = new Map<string, Flat>();
  for (const t of tokens) {
    index.set(t.path.join("."), t);
    if (t.path.length > 1 && !index.has(t.path.slice(1).join("."))) index.set(t.path.slice(1).join("."), t);
  }
  const resolve = (v: unknown, depth = 0): unknown => {
    if (depth > 8 || typeof v !== "string") return v;
    const whole = /^\{([^{}]+)\}$/.exec(v.trim());
    if (whole) return resolve(index.get(whole[1]!)?.value, depth + 1);
    return v.replace(/\{([^{}]+)\}/g, (m, p: string) => {
      const r = resolve(index.get(p)?.value, depth + 1);
      return typeof r === "string" || typeof r === "number" ? String(r) : m;
    });
  };

  const lines: string[] = [];
  const emit = (name: string, value: string | undefined) => value && !/\{/.test(value) && lines.push(`  --${name}: ${value};`);
  for (const t of tokens) {
    const name = kebab(t.path.join("-"));
    const v = resolve(t.value);
    const type = (t.type ?? "").toLowerCase();
    if (type === "color") emit(name, colour(v));
    else if (type === "fontfamily" || type === "fontfamilies") emit(name, family(v));
    else if (type === "dimension" || type === "spacing" || type === "borderradius" || type === "sizing" || type === "fontsize" || type === "fontsizes") emit(name, dim(v));
    else if (type === "typography" && isObj(v)) {
      emit(`${name}-font-family`, family(resolve(v.fontFamily)));
      emit(`${name}-font-size`, dim(resolve(v.fontSize)));
    } else if (!type) {
      // Untyped: guess from the value.
      const s = typeof v === "string" ? v : undefined;
      if (s && /^(#|rgb|hsl|oklch)/i.test(s)) emit(name, s);
      else if (/font-?famil/.test(name)) emit(name, family(v));
      else if (/radius|spacing|space|size/.test(name)) emit(name, dim(v));
    }
  }
  return `:root {\n${lines.join("\n")}\n}`;
}

/* ── entry point ──────────────────────────────────────────────────── */

/** Read a token file's text. Throws a readable error if it isn't one we understand. */
export function importTokenFile(text: string, filename: string, opts: ExtractOptions = {}): ImportResult {
  const fallbackName = titleFromFile(filename);
  const trimmed = text.trim();

  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    // CSS (or SCSS-ish custom properties): read as-is.
    if (!/--[\w-]+\s*:/.test(trimmed)) throw new Error("That file has no design tokens we can read. Try a .json token file or a CSS file of custom properties.");
    const extraction = extractFromCss({ css: trimmed }, opts);
    return { kind: "css", name: fallbackName, extraction, tokenCount: (trimmed.match(/--[\w-]+\s*:/g) ?? []).length };
  }

  let json: unknown;
  try {
    json = JSON.parse(trimmed);
  } catch {
    throw new Error("That JSON file couldn’t be read. It may be cut short or not valid JSON.");
  }
  if (!isObj(json)) throw new Error("That JSON file doesn’t contain design tokens.");

  const ours = tokencraftConfig(json);
  if (ours) return { kind: "tokencraft", name: ours.name ?? fallbackName, extraction: exact(ours.config, "Exact, from TokenCraft"), tokenCount: 0 };

  // shadcn registry theme: cssVars.light (+ theme for fonts).
  if (isObj(json.cssVars)) {
    const cv = json.cssVars as Record<string, Record<string, string> | undefined>;
    const vars = { ...(cv.theme ?? {}), ...(cv.light ?? {}) };
    const css = `:root {\n${Object.entries(vars)
      .map(([k, v]) => `  --${k}: ${v};`)
      .join("\n")}\n}`;
    return {
      kind: "shadcn",
      name: typeof json.title === "string" ? json.title : typeof json.name === "string" ? titleFromFile(json.name) : fallbackName,
      extraction: extractFromCss({ css }, opts),
      tokenCount: Object.keys(vars).length,
    };
  }

  const tokens = flatten(json);
  if (!tokens.length) throw new Error("No tokens found in that file. We read W3C design tokens ($value), Tokens Studio (value) and shadcn themes.");
  const studio = "$themes" in json || "$metadata" in json || !JSON.stringify(json).includes('"$value"');
  const extraction = extractFromCss({ css: treeToCss(tokens) }, opts);
  const described = typeof json.$description === "string" ? json.$description.split(/\s[—–-]\s/)[0]!.trim() : undefined;
  return { kind: studio ? "tokens-studio" : "dtcg", name: described || fallbackName, extraction, tokenCount: tokens.length };
}

/** Extensions the importer accepts, for file inputs. */
export const IMPORT_ACCEPT = ".json,.css,application/json,text/css";

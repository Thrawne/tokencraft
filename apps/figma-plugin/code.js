/*
 * TokenCraft for Figma — imports a TokenCraft design-tokens export (W3C DTCG JSON) as
 * variables and text styles.
 *
 * - Three collections per system: Primitives, Semantic, Components. Semantic and
 *   component tokens become real variable aliases of the primitives they point to.
 * - Text styles per typography token, bound to the font family / size / weight variables.
 * - Everything is tagged with the system's id (plugin data), so importing the same system
 *   again updates it in place: values change, new tokens appear, removed tokens go.
 */

const NS = "tokencraft";
const NOT_VARIABLES = ["typography", "shadow", "cubicBezier", "transition"];
const LAYERS = [
  ["primitive", "Primitives"],
  ["semantic", "Semantic"],
  ["component", "Components"],
];

/** Figma text style names, grouped into folders. Same map as core's FIGMA_STYLE_NAMES (tested). */
const FIGMA_STYLE_NAMES = {
  h1: "Heading/H1",
  h2: "Heading/H2",
  h3: "Heading/H3",
  h4: "Heading/H4",
  h5: "Heading/H5",
  h6: "Heading/H6",
  "body-lg": "Body/Large",
  "body-md": "Body/Medium",
  "body-sm": "Body/Small",
  "body-xs": "Body/Extra small",
  "body-md-bold": "Body/Medium Bold",
  "body-md-italic": "Body/Medium Italic",
};

/* ── Reading the file ─────────────────────────────────────────────── */

function isToken(node) {
  return node && typeof node === "object" && "$value" in node;
}

/** Flatten a DTCG tree into { path, type, value } with group $type inherited. */
function flatten(tree) {
  const out = [];
  const walk = (node, prefix, inherited) => {
    const groupType = node.$type || inherited;
    for (const key of Object.keys(node)) {
      if (key.startsWith("$")) continue;
      const child = node[key];
      if (!child || typeof child !== "object") continue;
      const path = prefix ? `${prefix}.${key}` : key;
      if (isToken(child)) {
        const modes = (child.$extensions && child.$extensions["app.tokencraft"] && child.$extensions["app.tokencraft"].modes) || {};
        out.push({ path, type: child.$type || groupType, value: child.$value, description: child.$description, dark: modes.dark, modes });
      }
      else walk(child, path, groupType);
    }
  };
  walk(tree, "", undefined);
  return out;
}

const isAlias = (v) => typeof v === "string" && /^\{[^{}]+\}$/.test(v);
const aliasPath = (v) => v.slice(1, -1);

/** Accept both value styles: plain strings ("#fff", "16px") and W3C 2025.10 objects. */
function toNumber(v) {
  if (typeof v === "number") return v;
  if (v && typeof v === "object" && typeof v.value === "number") return v.value;
  if (typeof v === "string") {
    const n = parseFloat(v);
    if (!Number.isNaN(n)) return n;
  }
  throw new Error(`Not a number: ${JSON.stringify(v)}`);
}

function toHex(v) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && typeof v.hex === "string") return v.hex;
  throw new Error(`Not a colour: ${JSON.stringify(v)}`);
}

function hexToRgba(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) : 1 };
}

const fontFamilyOf = (v) => (Array.isArray(v) ? v[0] : String(v).split(",")[0].replace(/["']/g, "").trim());

/* ── Mapping tokens to variables ─────────────────────────────────── */

function figmaType(type) {
  if (type === "color") return "COLOR";
  if (type === "fontFamily" || type === "string") return "STRING";
  return "FLOAT"; // dimension, number, fontWeight
}

/** "primitive.color.accent.500" → layer "primitive", Figma name "color/accent/500". */
function split(path) {
  const [layer, ...rest] = path.split(".");
  return { layer, name: rest.join("/") };
}

/** The CSS variable a developer would use, shown in Dev Mode. */
function cssVar(path) {
  return `var(--${path.replace(/^(primitive|semantic|component)\./, "").replace(/^typography\./, "text.").replace(/\./g, "-")})`;
}

function scopesFor(token) {
  const p = token.path;
  if (token.type === "color") return p.includes("foreground") || p.endsWith("-text") ? ["TEXT_FILL", "SHAPE_FILL", "STROKE_COLOR"] : ["ALL_FILLS", "STROKE_COLOR", "EFFECT_COLOR"];
  if (token.type === "fontFamily") return ["FONT_FAMILY"];
  if (token.type === "fontWeight") return ["FONT_WEIGHT"];
  if (p.includes(".radius") || p.includes("radius.")) return ["CORNER_RADIUS"];
  if (p.includes(".spacing.") || p.includes("padding") || p.includes(".gap")) return ["GAP", "WIDTH_HEIGHT"];
  if (p.includes("font.size")) return ["FONT_SIZE"];
  if (token.type === "string") return ["ALL_SCOPES"];
  return ["ALL_SCOPES"];
}

/* ── Fonts ───────────────────────────────────────────────────────── */

const WEIGHT_NAMES = {
  100: ["Thin", "Hairline"],
  200: ["ExtraLight", "Extra Light", "UltraLight"],
  300: ["Light"],
  400: ["Regular", "Normal", "Book"],
  500: ["Medium"],
  600: ["SemiBold", "Semi Bold", "Semibold", "DemiBold"],
  700: ["Bold"],
  800: ["ExtraBold", "Extra Bold", "UltraBold"],
  900: ["Black", "Heavy"],
};

function pickStyle(available, weight, italic) {
  const want = (WEIGHT_NAMES[weight] || ["Regular"]).map((w) => (italic ? (w === "Regular" ? "Italic" : `${w} Italic`) : w));
  for (const w of want) if (available.includes(w)) return w;
  if (italic && available.includes("Italic")) return "Italic";
  return available.includes("Regular") ? "Regular" : available[0];
}

/* ── Import ──────────────────────────────────────────────────────── */

async function importTokens(tree, fileName) {
  const meta = (tree.$extensions && tree.$extensions["app.tokencraft"]) || {};
  const systemName = meta.name || (tree.$description || "").split(" — ")[0] || (fileName || "Design system").replace(/\.tokens\.json$|\.json$/, "");
  const systemId = meta.systemId || `file:${systemName}`;
  const tokens = flatten(tree);
  if (!tokens.length) throw new Error("No tokens found. Export “Design tokens (JSON)” from TokenCraft and import that file.");

  const report = { system: systemName, created: 0, updated: 0, removed: 0, styles: { created: 0, updated: 0 }, effects: { created: 0, updated: 0 }, darkMode: false, notes: [], missingFonts: [], collections: [] };
  const byPath = new Map(tokens.map((t) => [t.path, t]));

  // 1. Collections, matched by system id + layer.
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  const collections = {};
  for (const [layer, label] of LAYERS) {
    if (!tokens.some((t) => split(t.path).layer === layer)) continue;
    let col = existing.find((c) => c.getPluginData(`${NS}.systemId`) === systemId && c.getPluginData(`${NS}.layer`) === layer);
    const name = `${systemName} · ${label}`;
    if (!col) {
      col = figma.variables.createVariableCollection(name);
      col.setPluginData(`${NS}.systemId`, systemId);
      col.setPluginData(`${NS}.layer`, layer);
      col.renameMode(col.modes[0].modeId, "Light");
      report.collections.push(`${name} (new)`);
    } else {
      if (col.name !== name) col.name = name;
      report.collections.push(`${name} (updated)`);
    }
    collections[layer] = col;
  }

  // 2. Variables, matched by token path inside each collection.
  const vars = new Map(); // path → Variable
  const keep = new Set();
  for (const layer of Object.keys(collections)) {
    const col = collections[layer];
    const current = new Map();
    for (const id of col.variableIds) {
      const v = await figma.variables.getVariableByIdAsync(id);
      if (v) current.set(v.getPluginData(`${NS}.path`), v);
    }
    for (const t of tokens) {
      const { layer: l, name } = split(t.path);
      // Typography and shadows aren't variables in Figma: they become text and effect styles.
      // Curves and transitions have no Figma equivalent; their durations still come in as numbers.
      if (l !== layer || NOT_VARIABLES.includes(t.type)) continue;
      const type = figmaType(t.type);
      let v = current.get(t.path);
      if (v && v.resolvedType !== type) {
        v.remove();
        v = undefined;
      }
      if (!v) {
        v = figma.variables.createVariable(name, col, type);
        v.setPluginData(`${NS}.path`, t.path);
        report.created++;
      } else {
        if (v.name !== name) v.name = name;
        report.updated++;
      }
      v.scopes = scopesFor(t);
      if (t.description) v.description = t.description;
      try {
        v.setVariableCodeSyntax("WEB", cssVar(t.path));
      } catch (e) {
        /* older Figma versions */
      }
      vars.set(t.path, v);
      keep.add(v.id);
    }
    // Tokens that no longer exist in the system: remove their variables.
    for (const [path, v] of current) {
      if (!keep.has(v.id) && path) {
        v.remove();
        report.removed++;
      }
    }
  }

  // 3. Values (second pass, so aliases can point at any variable).
  const resolveValue = (t, seen = new Set()) => {
    if (!isAlias(t.value)) return t.value;
    const target = byPath.get(aliasPath(t.value));
    if (!target || seen.has(target.path)) throw new Error(`Broken reference ${t.value} in ${t.path}`);
    seen.add(target.path);
    return resolveValue(target, seen);
  };
  const setValue = (t, v, modeId, value) => {
    if (isAlias(value) && vars.get(aliasPath(value))) {
      v.setValueForMode(modeId, figma.variables.createVariableAlias(vars.get(aliasPath(value))));
      return;
    }
    const raw = resolveValue({ ...t, value });
    if (v.resolvedType === "COLOR") v.setValueForMode(modeId, hexToRgba(toHex(raw)));
    else if (v.resolvedType === "STRING") v.setValueForMode(modeId, t.type === "fontFamily" ? fontFamilyOf(raw) : String(raw));
    else v.setValueForMode(modeId, toNumber(raw));
  };

  // Dark mode: a second mode on the Semantic collection. Tokens without a dark value keep
  // their light one; the Components collection follows through its aliases.
  let darkModeId = null;
  const semantic = collections.semantic;
  if (semantic && tokens.some((t) => t.dark)) {
    const found = semantic.modes.find((m) => m.name === "Dark");
    if (found) darkModeId = found.modeId;
    else {
      try {
        darkModeId = semantic.addMode("Dark");
      } catch (e) {
        report.notes.push("Dark mode needs more than one variable mode, which your Figma plan doesn't allow. Light values were imported.");
      }
    }
    report.darkMode = Boolean(darkModeId);
  }

  // Brands: one more mode per brand, on each collection where that brand differs. Semantic
  // also gets "<Brand> Dark" when the system has dark mode. A frame shows a brand when its
  // Primitives (and Semantic / Components) modes are set to it.
  const brands = Array.isArray(meta.brands) ? meta.brands : [];
  const brandModes = []; // { col, modeId, pick(t) }
  const findOrAddMode = (col, name) => {
    const found = col.modes.find((m) => m.name === name);
    if (found) return found.modeId;
    try {
      return col.addMode(name);
    } catch (e) {
      return null;
    }
  };
  report.brands = [];
  for (const b of brands) {
    let added = false;
    for (const [layer, col] of Object.entries(collections)) {
      const mine = tokens.filter((t) => split(t.path).layer === layer && vars.has(t.path));
      const light = mine.some((t) => t.modes[`brand:${b.slug}`] !== undefined);
      const dark = col === semantic && darkModeId && mine.some((t) => t.modes[`brand:${b.slug}:dark`] !== undefined || t.modes[`brand:${b.slug}`] !== undefined);
      if (!light && !dark) continue;
      const lightId = findOrAddMode(col, b.name);
      if (lightId) brandModes.push({ col, modeId: lightId, pick: (t) => (t.modes[`brand:${b.slug}`] !== undefined ? t.modes[`brand:${b.slug}`] : t.value) });
      const darkId = dark ? findOrAddMode(col, `${b.name} Dark`) : null;
      if (darkId) {
        brandModes.push({
          col,
          modeId: darkId,
          pick: (t) => (t.modes[`brand:${b.slug}:dark`] !== undefined ? t.modes[`brand:${b.slug}:dark`] : t.dark !== undefined ? t.dark : t.value),
        });
      }
      if (!lightId || (dark && !darkId)) {
        report.notes.push(`Brand “${b.name}” needs more variable modes than your Figma plan allows on ${col.name}. Some of its values weren’t imported.`);
      } else added = true;
    }
    if (added) report.brands.push(b.name);
  }
  if (report.brands.length) {
    report.notes.push(`Brands are variable modes. To show one, set a frame’s Primitives, Semantic and Components modes to it (and “<Brand> Dark” on Semantic for dark mode).`);
  }

  for (const t of tokens) {
    const v = vars.get(t.path);
    if (!v) continue;
    const col = collections[split(t.path).layer];
    setValue(t, v, col.modes[0].modeId, t.value);
    if (darkModeId && col === semantic) setValue(t, v, darkModeId, t.dark || t.value);
    for (const m of brandModes) if (m.col === col) setValue(t, v, m.modeId, m.pick(t));
  }

  // Shadows → effect styles: the four roles, plus every step under Shadow/Steps.
  const existingEffects = figma.getLocalEffectStylesAsync ? await figma.getLocalEffectStylesAsync() : [];
  for (const t of tokens) {
    if (t.type !== "shadow") continue;
    const { layer, name } = split(t.path);
    if (layer !== "primitive" && layer !== "semantic") continue;
    const label = name.split("/").pop();
    const title = layer === "semantic" ? `Shadow/${label[0].toUpperCase()}${label.slice(1)}` : `Shadow/Steps/${label.toUpperCase()}`;
    const layers = resolveValue(t);
    const effects = (Array.isArray(layers) ? layers : [layers]).map((l) => ({
      type: "DROP_SHADOW",
      color: hexToRgba(toHex(l.color)),
      offset: { x: toNumber(l.offsetX), y: toNumber(l.offsetY) },
      radius: toNumber(l.blur),
      spread: toNumber(l.spread),
      visible: true,
      blendMode: "NORMAL",
    }));
    let style = existingEffects.find((s) => s.getPluginData(`${NS}.systemId`) === systemId && s.getPluginData(`${NS}.path`) === t.path);
    if (!style) {
      style = figma.createEffectStyle();
      style.setPluginData(`${NS}.systemId`, systemId);
      style.setPluginData(`${NS}.path`, t.path);
      report.effects.created++;
    } else report.effects.updated++;
    style.name = `${systemName}/${title}`;
    style.effects = effects;
    style.description = `TokenCraft · var(--shadow-${label})`;
  }

  // 4. Text styles, bound to the font variables.
  const fonts = await figma.listAvailableFontsAsync();
  const stylesByFamily = new Map();
  for (const f of fonts) {
    const list = stylesByFamily.get(f.fontName.family) || [];
    list.push(f.fontName.style);
    stylesByFamily.set(f.fontName.family, list);
  }
  const existingStyles = await figma.getLocalTextStylesAsync();
  for (const t of tokens) {
    if (t.type !== "typography") continue;
    const val = t.value;
    const ref = (field) => (isAlias(val[field]) ? byPath.get(aliasPath(val[field])) : undefined);
    const resolve = (field) => (isAlias(val[field]) ? resolveValue(byPath.get(aliasPath(val[field]))) : val[field]);
    const family = fontFamilyOf(resolve("fontFamily"));
    const size = toNumber(resolve("fontSize"));
    const weight = toNumber(resolve("fontWeight"));
    const lh = toNumber(resolve("lineHeight"));
    const tracking = val.letterSpacing !== undefined ? toNumber(resolve("letterSpacing")) : 0;
    const italic = val.fontStyle === "italic";

    let useFamily = family;
    if (!stylesByFamily.has(family)) {
      if (!report.missingFonts.includes(family)) report.missingFonts.push(family);
      useFamily = stylesByFamily.has("Inter") ? "Inter" : fonts[0].fontName.family;
    }
    const fontName = { family: useFamily, style: pickStyle(stylesByFamily.get(useFamily), Math.round(weight / 100) * 100, italic) };
    await figma.loadFontAsync(fontName);

    const key = t.path.split(".").pop();
    const styleName = `${systemName}/${FIGMA_STYLE_NAMES[key] || key}`;
    let style = existingStyles.find((s) => s.getPluginData(`${NS}.systemId`) === systemId && s.getPluginData(`${NS}.path`) === t.path);
    if (!style) {
      style = figma.createTextStyle();
      style.setPluginData(`${NS}.systemId`, systemId);
      style.setPluginData(`${NS}.path`, t.path);
      report.styles.created++;
    } else report.styles.updated++;
    style.name = styleName;
    style.fontName = fontName;
    style.fontSize = size;
    style.lineHeight = { unit: "PIXELS", value: Math.round(size * lh * 100) / 100 };
    style.letterSpacing = { unit: "PIXELS", value: tracking };
    style.description = `TokenCraft · ${cssVar(t.path)}`;
    // Bind to variables so editing a variable restyles the text style (skipped on a font fallback).
    for (const [field, key] of [["fontSize", "fontSize"], ["fontFamily", "fontFamily"], ["fontWeight", "fontWeight"]]) {
      const target = ref(key);
      const variable = target && vars.get(target.path);
      if (!variable || (field === "fontFamily" && useFamily !== family)) continue;
      try {
        style.setBoundVariable(field, variable);
      } catch (e) {
        /* binding unsupported for this field in this Figma version */
      }
    }
  }

  return report;
}

/* ── Plugin shell ───────────────────────────────────────────────── */

if (typeof figma !== "undefined" && typeof __html__ !== "undefined") {
  figma.showUI(__html__, { width: 400, height: 540, themeColors: true });
  figma.ui.onmessage = async (msg) => {
    if (msg.type === "import") {
      try {
        const report = await importTokens(JSON.parse(msg.json), msg.fileName);
        figma.ui.postMessage({ type: "done", report });
        figma.notify(`TokenCraft: ${report.system} imported — ${report.created} new, ${report.updated} updated variables`);
      } catch (e) {
        figma.ui.postMessage({ type: "error", message: String((e && e.message) || e) });
      }
    }
    if (msg.type === "close") figma.closePlugin();
  };
}

// Exposed for tests (Node loads this file in a sandbox).
if (typeof module !== "undefined") module.exports = { importTokens, flatten, pickStyle, hexToRgba, cssVar, FIGMA_STYLE_NAMES };

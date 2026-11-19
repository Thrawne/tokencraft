// Runs code.js against a small in-memory stand-in for the Figma plugin API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Objects made inside the vm sandbox have its own prototypes, so compare them as plain data.
const eq = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);
const here = new URL("./", import.meta.url);
const source = readFileSync(new URL("../code.js", here), "utf8");
const fixture = JSON.parse(readFileSync(new URL("fixture.tokens.json", here), "utf8"));

let nextId = 1;
const withData = (obj) => {
  const data = {};
  obj.getPluginData = (k) => data[k] || "";
  obj.setPluginData = (k, v) => (data[k] = v);
  return obj;
};

function mockFigma(fonts = [["Inter", ["Regular", "Medium", "Semi Bold", "Bold", "Italic"]]]) {
  const collections = [];
  const variables = new Map();
  const styles = [];
  const effects = [];
  const loaded = [];
  const env = { modeLimit: 0 };
  const figma = {
    variables: {
      async getLocalVariableCollectionsAsync() { return collections.filter((c) => !c.removed); },
      async getVariableByIdAsync(id) { return variables.get(id) || null; },
      createVariableCollection(name) {
        const c = withData({ id: `C${nextId++}`, name, modes: [{ modeId: `M${nextId++}`, name: "Mode 1" }], variableIds: [] });
        c.renameMode = (id, n) => (c.modes.find((m) => m.modeId === id).name = n);
        c.addMode = (n) => {
          if (env.modeLimit && c.modes.length >= env.modeLimit) throw new Error("Limited to 1 mode");
          const id = `M${nextId++}`;
          c.modes.push({ modeId: id, name: n });
          return id;
        };
        collections.push(c);
        return c;
      },
      createVariable(name, col, resolvedType) {
        assert.equal(typeof col, "object", "collection must be passed as an object");
        const v = withData({ id: `V${nextId++}`, name, resolvedType, valuesByMode: {}, scopes: [], codeSyntax: {} });
        v.setValueForMode = (m, val) => (v.valuesByMode[m] = val);
        v.setVariableCodeSyntax = (p, s) => (v.codeSyntax[p] = s);
        v.remove = () => { variables.delete(v.id); col.variableIds = col.variableIds.filter((x) => x !== v.id); };
        variables.set(v.id, v);
        col.variableIds.push(v.id);
        return v;
      },
      createVariableAlias(v) { return { type: "VARIABLE_ALIAS", id: v.id }; },
    },
    async listAvailableFontsAsync() { return fonts.flatMap(([family, ss]) => ss.map((style) => ({ fontName: { family, style } }))); },
    async loadFontAsync(f) { loaded.push(`${f.family} ${f.style}`); },
    async getLocalTextStylesAsync() { return styles; },
    async getLocalEffectStylesAsync() { return effects; },
    createEffectStyle() {
      const e = withData({ id: `E${nextId++}`, effects: [] });
      effects.push(e);
      return e;
    },
    createTextStyle() {
      const s = withData({ id: `S${nextId++}`, bound: {} });
      s.setBoundVariable = (field, v) => (s.bound[field] = v.id);
      styles.push(s);
      return s;
    },
  };
  return Object.assign(env, { figma, collections, variables, styles, effects, loaded });
}

function load(figma) {
  const mod = { exports: {} };
  vm.runInNewContext(source, { figma, module: mod, console });
  return mod.exports;
}

const byName = (env, name) => [...env.variables.values()].find((v) => v.name === name);
const colOf = (env, label) => env.collections.find((c) => c.name.endsWith(label));

test("imports three collections with aliases, scopes and code syntax", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  const r = await importTokens(fixture);

  assert.equal(r.system, "Fixture System");
  eq(env.collections.map((c) => c.name), ["Fixture System · Primitives", "Fixture System · Semantic", "Fixture System · Components"]);
  assert.equal(env.collections[0].modes[0].name, "Light");
  assert.ok(r.created > 50, `created ${r.created}`);
  assert.equal(r.updated, 0);

  const prim = colOf(env, "Primitives");
  const accent = [...env.variables.values()].find((v) => v.getPluginData("tokencraft.path") === "primitive.color.accent.500");
  assert.equal(accent.name, "color/accent/500");
  assert.equal(accent.resolvedType, "COLOR");
  const rgba = accent.valuesByMode[prim.modes[0].modeId];
  for (const k of ["r", "g", "b", "a"]) assert.ok(rgba[k] >= 0 && rgba[k] <= 1);
  assert.equal(accent.codeSyntax.WEB, "var(--color-accent-500)");

  // Every semantic alias points at a real variable.
  const sem = colOf(env, "Semantic");
  const aliases = sem.variableIds.map((id) => env.variables.get(id).valuesByMode[sem.modes[0].modeId]).filter((v) => v && v.type === "VARIABLE_ALIAS");
  assert.ok(aliases.length > 5);
  for (const a of aliases) assert.ok(env.variables.has(a.id), `dangling alias ${a.id}`);

  const size = byName(env, "font/size/h1");
  assert.equal(size.resolvedType, "FLOAT");
  assert.equal(size.valuesByMode[prim.modes[0].modeId], 48);
  eq(size.scopes, ["FONT_SIZE"]);
  assert.equal(byName(env, "font/family/heading").valuesByMode[prim.modes[0].modeId], "Inter");
});

test("creates bound text styles for every typography token", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  const r = await importTokens(fixture);
  const typeCount = Object.keys(fixture.semantic.typography).filter((k) => !k.startsWith("$")).length;
  assert.equal(r.styles.created, typeCount);
  const h1 = env.styles.find((s) => s.name === "Fixture System/Heading/H1");
  assert.ok(h1);
  eq(h1.fontName, { family: "Inter", style: "Bold" });
  assert.equal(h1.fontSize, 48);
  assert.equal(h1.lineHeight.unit, "PIXELS");
  assert.equal(Math.round(h1.lineHeight.value), 56);
  assert.equal(h1.letterSpacing.value, -1.18);
  assert.equal(h1.bound.fontSize, byName(env, "font/size/h1").id);
  assert.ok(h1.bound.fontFamily && h1.bound.fontWeight);
  eq(r.missingFonts, []);
});

test("re-import updates in place, removes stale tokens, and keeps ids", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  await importTokens(fixture);
  const before = new Set(env.variables.keys());
  const styleIds = env.styles.map((s) => s.id);

  const next = structuredClone(fixture);
  next.$extensions["app.tokencraft"].name = "Renamed System";
  next.primitive.color.accent["500"].$value = "#ff0000";
  delete next.primitive.color.accent["900"];
  const r = await importTokens(next);

  assert.equal(env.collections.length, 3, "no duplicate collections");
  assert.ok(env.collections.every((c) => c.name.startsWith("Renamed System · ")));
  assert.equal(r.created, 0);
  assert.equal(r.removed, 1);
  assert.equal(env.variables.size, before.size - 1);
  for (const id of env.variables.keys()) assert.ok(before.has(id), "variables keep their ids");
  const accent = byName(env, "color/accent/500");
  eq(accent.valuesByMode[colOf(env, "Primitives").modes[0].modeId], { r: 1, g: 0, b: 0, a: 1 });
  eq(env.styles.map((s) => s.id), styleIds, "text styles reused");
  assert.equal(r.styles.updated, styleIds.length);
  assert.ok(env.styles.every((s) => s.name.startsWith("Renamed System/")));
  assert.ok(env.styles.some((s) => s.name === "Renamed System/Body/Medium Bold"));
});

test("a different system gets its own collections", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  await importTokens(fixture);
  const other = structuredClone(fixture);
  other.$extensions["app.tokencraft"].systemId = "another-id";
  await importTokens(other);
  assert.equal(env.collections.length, 6);
});

test("falls back to Inter when the font is not installed, without binding the family", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  const t = structuredClone(fixture);
  t.primitive.font.family.heading.$value = "Fraunces";
  const r = await importTokens(t);
  eq(r.missingFonts, ["Fraunces"]);
  const h1 = env.styles.find((s) => s.name.endsWith("/Heading/H1"));
  assert.equal(h1.fontName.family, "Inter");
  assert.equal(h1.bound.fontFamily, undefined);
});

test("rejects files with no tokens", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  await assert.rejects(importTokens({ hello: "world" }), /No tokens found/);
});

test("pickStyle maps weights to style names", () => {
  const { pickStyle } = load(mockFigma().figma);
  assert.equal(pickStyle(["Regular", "SemiBold", "Bold"], 600, false), "SemiBold");
  assert.equal(pickStyle(["Regular", "Semi Bold"], 600, false), "Semi Bold");
  assert.equal(pickStyle(["Regular", "Italic", "Bold Italic"], 700, true), "Bold Italic");
  assert.equal(pickStyle(["Regular"], 900, false), "Regular");
});

test("italic style uses an italic font and names match core", async () => {
  const env = mockFigma();
  const { importTokens, FIGMA_STYLE_NAMES } = load(env.figma);
  await importTokens(fixture);
  const it = env.styles.find((s) => s.name.endsWith("/Body/Medium Italic"));
  eq(it.fontName, { family: "Inter", style: "Italic" });
  const core = readFileSync(new URL("../../../packages/core/src/typography.ts", here), "utf8");
  for (const [k, v] of Object.entries(FIGMA_STYLE_NAMES)) assert.ok(core.includes(`${k.includes("-") ? `"${k}"` : k}: "${v}"`), `core missing ${k}`);
});

test("semantic colours get a Dark mode; components follow by alias", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  const r = await importTokens(fixture);
  assert.equal(r.darkMode, true);
  const sem = colOf(env, "Semantic");
  eq(sem.modes.map((m) => m.name), ["Light", "Dark"]);
  const bg = byName(env, "color/background");
  const [light, dark] = sem.modes.map((m) => bg.valuesByMode[m.modeId]);
  assert.equal(light.type, "VARIABLE_ALIAS");
  assert.equal(env.variables.get(dark.id).name, "color/neutral/900");
  assert.equal(env.variables.get(light.id).name, "color/white");
  // Accent keeps its light value in dark.
  const acc = byName(env, "color/accent");
  assert.equal(acc.valuesByMode[sem.modes[1].modeId].id, acc.valuesByMode[sem.modes[0].modeId].id);
  // Re-import reuses the Dark mode instead of adding another.
  await importTokens(fixture);
  assert.equal(sem.modes.length, 2);
});

test("a plan with one mode still imports, with a note", async () => {
  const env = mockFigma();
  env.modeLimit = 1;
  const { importTokens } = load(env.figma);
  const r = await importTokens(fixture);
  assert.equal(r.darkMode, false);
  assert.match(r.notes[0], /Dark mode needs more than one variable mode/);
});

test("shadows become effect styles, not variables", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  const r = await importTokens(fixture);
  assert.ok(![...env.variables.values()].some((v) => v.name.startsWith("shadow")));
  const names = env.effects.map((e) => e.name).sort();
  assert.ok(names.includes("Fixture System/Shadow/Card"));
  assert.ok(names.includes("Fixture System/Shadow/Steps/XL"));
  assert.equal(r.effects.created, 9);
  const md = env.effects.find((e) => e.name.endsWith("/Steps/MD"));
  assert.equal(md.effects.length, 2);
  assert.equal(md.effects[0].type, "DROP_SHADOW");
  assert.deepEqual(JSON.parse(JSON.stringify(md.effects[0].offset)), { x: 0, y: 4 });
  assert.equal(md.effects[0].radius, 8);
  assert.ok(md.effects[0].color.a > 0 && md.effects[0].color.a < 0.2);
  const again = await importTokens(fixture);
  assert.equal(again.effects.updated, 9);
  assert.equal(env.effects.length, 9);
});

test("brands become variable modes; curves and transitions are skipped", async () => {
  const env = mockFigma();
  const { importTokens } = load(env.figma);
  const tree = JSON.parse(JSON.stringify(fixture));
  tree.$extensions["app.tokencraft"].brands = [{ name: "Kids", slug: "kids" }];
  const firstRadius = Object.keys(tree.primitive.radius).find((k) => !k.startsWith("$") && tree.primitive.radius[k].$value);
  tree.primitive.radius[firstRadius].$extensions = { "app.tokencraft": { modes: { "brand:kids": "21px" } } };
  tree.primitive.easing = { $type: "cubicBezier", out: { $value: [0.23, 1, 0.32, 1] } };
  tree.primitive.duration = { $type: "duration", base: { $value: "200ms" } };
  tree.semantic.transition = { $type: "transition", enter: { $value: { duration: "{primitive.duration.base}", delay: "0ms", timingFunction: "{primitive.easing.out}" } } };

  const r = await importTokens(tree);
  eq(r.brands, ["Kids"]);
  const prim = colOf(env, "Primitives");
  eq(prim.modes.map((m) => m.name), ["Light", "Kids"]);
  const radius = byName(env, `radius/${firstRadius}`);
  assert.equal(radius.valuesByMode[prim.modes[1].modeId], 21);
  // Spacing has no brand value, so the Kids mode repeats the main value.
  const sp = [...env.variables.values()].find((v) => v.name.startsWith("spacing/"));
  assert.equal(sp.valuesByMode[prim.modes[1].modeId], sp.valuesByMode[prim.modes[0].modeId]);
  // Semantic didn't change for Kids, so it gets no Kids mode.
  assert.ok(!colOf(env, "Semantic").modes.some((m) => m.name.startsWith("Kids")));
  assert.ok(byName(env, "duration/base"));
  assert.ok(!byName(env, "easing/out"));
  assert.ok(!byName(env, "transition/enter"));
});

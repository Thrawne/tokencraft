import { describe, expect, it } from "vitest";
import {
  applyMode,
  buildTokens,
  contrastFor,
  createSystem,
  defaultConfig,
  fixAllContrast,
  resolveTree,
  toCSS,
  toCssVariables,
  toDTCG,
  toTailwind,
  toUsageGuide,
} from "../src";

describe("shadows", () => {
  it("builds five two-layer steps tinted with neutral-900, plus roles", () => {
    const r = resolveTree(buildTokens(defaultConfig()));
    const md = r.get("primitive.shadow.md")!.value as Array<{ color: { hex: string; alpha: number } }>;
    expect(md).toHaveLength(2);
    const ink = (r.get("primitive.color.neutral.900")!.value as { hex: string }).hex;
    expect(md[0]!.color.hex.slice(0, 7)).toBe(ink);
    expect(md[0]!.color.hex).toHaveLength(9);
    const vars = toCssVariables(r);
    expect(vars["--shadow-md"]).toMatch(/^0px 4px 8px -2px #[0-9a-f]{8}, 0px 2px 4px -2px #[0-9a-f]{8}$/);
    expect(vars["--shadow-card"]).toBe(vars["--shadow-sm"]);
    expect(vars["--card-shadow"]).toBe(vars["--shadow-sm"]);
    expect(vars["--modal-shadow"]).toBe(vars["--shadow-xl"]);
  });

  it("style scales strength; flat is none", () => {
    const alpha = (style: "subtle" | "bold" | "flat") => {
      const c = defaultConfig();
      c.shadow = { style };
      return toCssVariables(resolveTree(buildTokens(c)));
    };
    expect(alpha("flat")["--shadow-lg"]).toBe("none");
    const a = (s: string) => parseInt(s.match(/#[0-9a-f]{6}([0-9a-f]{2})/)![1]!, 16);
    expect(a(alpha("bold")["--shadow-lg"]!)).toBeGreaterThan(a(alpha("subtle")["--shadow-lg"]!));
  });

  it("exports to Tailwind and keeps layers in the JSON", () => {
    const sys = createSystem("Depth");
    expect(toTailwind(sys).content).toMatch(/--shadow-card: 0px/);
    const tree = JSON.parse(toDTCG(sys).content);
    expect(Array.isArray(tree.primitive.shadow.md.$value)).toBe(true);
    expect(tree.primitive.shadow.md.$value[0].offsetY).toBe("4px");
    expect(tree.semantic.shadow.card.$value).toBe("{primitive.shadow.sm}");
  });
});

describe("dark mode", () => {
  it("flips the semantic colours, keeps the brand, and the components follow", () => {
    const tree = buildTokens(defaultConfig());
    const light = toCssVariables(resolveTree(tree));
    const dark = toCssVariables(resolveTree(applyMode(tree, "dark")));
    expect(dark["--color-background"]).toBe(light["--color-neutral-900"]);
    expect(dark["--color-foreground"]).toBe(light["--color-neutral-50"]);
    expect(dark["--color-accent"]).toBe(light["--color-accent"]);
    expect(dark["--card-border"]).toBe(dark["--color-border"]);
    expect(dark["--link-color"]).toBe(light["--color-accent-300"]);
    expect(dark["--color-accent-500"]).toBe(light["--color-accent-500"]); // scales never change
  });

  it("passes AA on the default system in dark too", () => {
    expect(contrastFor(defaultConfig(), "dark").filter((c) => !c.passes)).toEqual([]);
  });

  it("exports a dark block in CSS and Tailwind, and dark values in the JSON", () => {
    const sys = createSystem("Dark");
    const css = toCSS(sys).content;
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toMatch(/\.dark, \[data-theme="dark"\] \{\n {2}--color-background: #/);
    expect(css).not.toMatch(/\.dark[^}]*--color-accent-500/);
    const tw = toTailwind(sys).content;
    expect(tw).toContain("@custom-variant dark");
    expect(tw).toMatch(/\.dark \{\n {2}--color-background: #/);
    const json = JSON.parse(toDTCG(sys).content);
    expect(json.semantic.color.background.$extensions["app.tokencraft"].modes.dark).toBe("{primitive.color.neutral.900}");
  });

  it("is described in the Claude guide", () => {
    const g = toUsageGuide(createSystem("Guide"));
    expect(g).toContain("## Dark mode");
    expect(g).toContain("## Shadows");
  });
});

describe("fix all contrast", () => {
  it("fixes every failing accent and state, and reports what changed", () => {
    const c = defaultConfig();
    c.color.accent = "#8b5cf6";
    c.color.states.info = "#a855f7";
    const { config, changes } = fixAllContrast(c);
    expect(changes.map((x) => x.role).sort()).toEqual(["accent", "info"]);
    const failing = contrastFor(config).filter((x) => !x.passes && (x.background === "accent" || x.background === "info"));
    expect(failing).toEqual([]);
  });
  it("does nothing when everything passes", () => {
    expect(fixAllContrast(defaultConfig()).changes).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import {
  addBrand,
  brandConfig,
  buildBrandedTokens,
  buildTokens,
  createSystem,
  defaultConfig,
  removeBrand,
  renameBrand,
  resolveTree,
  toClaudeFile,
  toCSS,
  toCssVariables,
  toDTCG,
  toShadcnRegistry,
  toTailwind,
  writeBrand,
  type SystemConfig,
  type Token,
} from "../src";

function withKids(): { config: SystemConfig; id: string } {
  const { config, id } = addBrand(defaultConfig(), "Kids");
  const kids = brandConfig(config, id);
  kids.color.accent = "#e11d48";
  kids.typography.headingFamily = "Fredoka";
  kids.radius = { sm: 8, md: 16, lg: 24 };
  return { config: writeBrand(config, id, kids), id };
}

describe("brands", () => {
  it("a new brand starts as a copy of the brand being viewed", () => {
    const base = defaultConfig();
    const { config, id } = addBrand(base, "Kids");
    expect(brandConfig(config, id).color.accent).toBe(base.color.accent);
    expect(config.brands).toHaveLength(1);
  });

  it("edits to a brand's own values stay with that brand; shared edits reach every brand", () => {
    const { config, id } = withKids();
    expect(config.color.accent).toBe("#4f46e5");
    expect(config.typography.headingFamily).toBe("Inter");
    expect(brandConfig(config, id).color.accent).toBe("#e11d48");

    const kids = brandConfig(config, id);
    kids.spacing.base = 8;
    const next = writeBrand(config, id, kids);
    expect(next.spacing.base).toBe(8);
    expect(brandConfig(next, id).spacing.base).toBe(8);
    expect(next.color.accent).toBe("#4f46e5");
  });

  it("editing the main brand keeps the other brands", () => {
    const { config, id } = withKids();
    const main = structuredClone(config);
    main.color.accent = "#0ea5e9";
    const next = writeBrand(config, null, main);
    expect(next.color.accent).toBe("#0ea5e9");
    expect(brandConfig(next, id).color.accent).toBe("#e11d48");
  });

  it("names stay unique by slug, and brands can be renamed and removed", () => {
    let { config, id } = withKids();
    const second = addBrand(config, "kids");
    expect(second.config.brands![1]!.name).toBe("kids 2");
    config = renameBrand(config, id, "Junior");
    expect(config.brands![0]!.name).toBe("Junior");
    expect(removeBrand(config, id).brands).toHaveLength(0);
  });

  it("CSS lists only what each brand changes, light and dark", () => {
    const { config } = withKids();
    const css = toCSS(createSystem("Acme", config)).content;
    const block = css.slice(css.indexOf('[data-brand="kids"] {'));
    const light = block.slice(0, block.indexOf("}"));
    expect(light).toContain("--color-accent:");
    expect(light).toContain("--radius-md: 16px;");
    expect(light).toContain("Fredoka");
    expect(light).not.toContain("--spacing-");
    expect(css).toContain('.dark [data-brand="kids"]');
  });

  it("a brand's dark block repeats any role its light block would otherwise override", () => {
    const { config, id } = withKids();
    const css = toCSS(createSystem("Acme", config)).content;
    const kids = toCssVariables(resolveTree(buildTokens(brandConfig(config, id))));
    // accent-subtle differs for the brand in light mode, and dark mode changes it too.
    expect(kids["--color-accent-subtle"]).toBeDefined();
    const darkBlock = css.slice(css.indexOf('.dark [data-brand="kids"]'));
    expect(darkBlock.slice(0, darkBlock.indexOf("}"))).toContain("--color-accent-subtle:");
  });

  it("Tailwind overrides the brand's theme variables", () => {
    const { config } = withKids();
    const tw = toTailwind(createSystem("Acme", config)).content;
    expect(tw).toContain('[data-brand="kids"] {');
    expect(tw).toMatch(/\[data-brand="kids"\] \{[^}]*--font-heading: "Fredoka"/);
  });

  it("DTCG records each brand's differing values as modes, and lists the brands", () => {
    const { config } = withKids();
    const tree = JSON.parse(toDTCG(createSystem("Acme", config)).content);
    expect(tree.$extensions["app.tokencraft"].brands).toEqual([{ name: "Kids", slug: "kids" }]);
    const md = tree.primitive.radius.md;
    expect(md.$value).toBe("8px");
    expect(md.$extensions["app.tokencraft"].modes["brand:kids"]).toBe("16px");
    expect(tree.primitive.spacing["4"].$extensions).toBeUndefined();
    // The branded tree still resolves.
    expect(() => resolveTree(buildBrandedTokens(config))).not.toThrow();
  });

  it("roles that alias the same step stay shared; the brand's scales carry the difference", () => {
    const { config } = withKids();
    const tree = buildBrandedTokens(config) as unknown as Record<string, Record<string, Record<string, Record<string, Token>>>>;
    const modesOf = (t: Token) => (t.$extensions?.["app.tokencraft"] as { modes?: Record<string, unknown> } | undefined)?.modes ?? {};
    const bg = tree.semantic!.color!.background as unknown as Token;
    expect(Object.keys(modesOf(bg))).toEqual(["dark"]);
    const ink = tree.primitive!.color!.neutral!["900"]!;
    expect(Object.keys(modesOf(ink))).toContain("brand:kids");
  });

  it("shadcn installs one brand at a time", () => {
    const { config, id } = withKids();
    const s = createSystem("Acme", config);
    expect(toShadcnRegistry(s).cssVars.theme["font-heading"]).toContain("Inter");
    const kids = toShadcnRegistry(s, id);
    expect(kids.name).toBe("acme-kids");
    expect(kids.cssVars.theme["font-heading"]).toContain("Fredoka");
    expect(kids.cssVars.light.radius).toBe("16px");
  });

  it("the Claude guide explains the brands", () => {
    const { config } = withKids();
    expect(toClaudeFile(createSystem("Acme", config)).guide).toContain('data-brand="kids"');
  });

  it("a system with no brands exports exactly as before", () => {
    const css = toCSS(createSystem("Acme", defaultConfig())).content;
    expect(css).not.toContain("data-brand");
  });
});

describe("motion", () => {
  it("builds durations, curves and transition roles", () => {
    const r = resolveTree(buildTokens(defaultConfig()));
    expect(r.get("primitive.duration.base")?.value).toEqual({ value: 200, unit: "ms" });
    expect(r.get("primitive.easing.out")?.value).toEqual([0.23, 1, 0.32, 1]);
    const vars = toCssVariables(r);
    expect(vars["--transition-enter"]).toBe("200ms cubic-bezier(0.23, 1, 0.32, 1) 0ms");
    expect(vars["--easing-in-out"]).toBe("cubic-bezier(0.77, 0, 0.175, 1)");
  });

  it("speed scales every duration", () => {
    const c = defaultConfig();
    c.motion = { speed: "snappy", easing: "gentle" };
    const vars = toCssVariables(resolveTree(buildTokens(c)));
    expect(vars["--duration-base"]).toBe("150ms");
    expect(vars["--easing-out"]).toBe("cubic-bezier(0, 0, 0.2, 1)");
  });

  it("CSS turns movement off for reduced motion but keeps feedback", () => {
    const css = toCSS(createSystem("Acme", defaultConfig())).content;
    const block = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(block).toContain("--transition-move: 0ms");
    expect(block.slice(0, block.indexOf("}"))).not.toContain("--transition-feedback");
  });

  it("strings-format JSON keeps curves whole and durations as text", () => {
    const tree = JSON.parse(toDTCG(createSystem("Acme", defaultConfig())).content);
    expect(tree.primitive.easing.out.$value).toEqual([0.23, 1, 0.32, 1]);
    expect(tree.primitive.duration.fast.$value).toBe("150ms");
    expect(tree.semantic.transition.enter.$value.duration).toBe("{primitive.duration.base}");
  });

  it("Tailwind gets ease-* and breakpoint-* theme variables", () => {
    const tw = toTailwind(createSystem("Acme", defaultConfig())).content;
    expect(tw).toContain("--ease-out: cubic-bezier(0.23, 1, 0.32, 1);");
    expect(tw).toContain("--breakpoint-md: 768px;");
  });
});

describe("breakpoints and fluid type", () => {
  it("emits breakpoints as dimension tokens", () => {
    const c = defaultConfig();
    c.breakpoints = { sm: 600, md: 800, lg: 1100, xl: 1400 };
    const vars = toCssVariables(resolveTree(buildTokens(c)));
    expect(vars["--breakpoint-lg"]).toBe("1100px");
  });

  it("is off by default: plain px sizes", () => {
    const vars = toCssVariables(resolveTree(buildTokens(defaultConfig())));
    expect(vars["--font-size-h1"]).toBe("48px");
    expect(vars["--text-h1-font-size"]).toBe("48px");
  });

  it("fluid headings clamp from the mobile scale up to the full size at xl; body text stays fixed", () => {
    const c = defaultConfig();
    c.typography.fluid = { enabled: true, mobileRatio: 1.2 };
    const vars = toCssVariables(resolveTree(buildTokens(c)));
    const h1 = vars["--font-size-h1"]!;
    const m = /^clamp\((\d+)px, (-?[\d.]+)rem \+ ([\d.]+)vw, 48px\)$/.exec(h1);
    expect(m).not.toBeNull();
    const [min, rem, vw] = [Number(m![1]), Number(m![2]), Number(m![3])];
    expect(min).toBeLessThan(48);
    // The middle term hits min at 360px and 48px at 1280px.
    expect(rem * 16 + (vw / 100) * 360).toBeCloseTo(min, 1);
    expect(rem * 16 + (vw / 100) * 1280).toBeCloseTo(48, 1);
    expect(vars["--text-h1-font-size"]).toBe(h1);
    expect(vars["--font-size-body-md"]).toBe("16px");
  });

  it("Tailwind fluid sizes keep a unitless line height", () => {
    const c = defaultConfig();
    c.typography.fluid = { enabled: true, mobileRatio: 1.2 };
    const tw = toTailwind(createSystem("Acme", c)).content;
    expect(tw).toMatch(/--text-h1: clamp\(/);
    expect(tw).toMatch(/--text-h1--line-height: [\d.]+;/);
    expect(tw).toMatch(/--text-body-md--line-height: \d+px;/);
  });
});

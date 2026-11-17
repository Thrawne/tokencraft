import { describe, expect, it } from "vitest";
import {
  buildTokens,
  concentricRadius,
  contrastReport,
  createSystem,
  defaultConfig,
  duplicateSystem,
  LOCK_KEYS,
  randomizeConfig,
  resolveTree,
  seededRandom,
  toCssVariables,
  slugify,
  type ColorValue,
  type DimensionValue,
} from "../src";

const resolved = (cfg = defaultConfig()) => resolveTree(buildTokens(cfg));
const dim = (r: ReturnType<typeof resolved>, p: string) => (r.get(p)?.value as DimensionValue).value;
const hex = (r: ReturnType<typeof resolved>, p: string) => (r.get(p)?.value as ColorValue).hex;

describe("buildTokens", () => {
  it("builds a tree that fully resolves", () => {
    const r = resolved();
    expect(r.size).toBeGreaterThan(100);
    expect(hex(r, "semantic.color.accent")).toBe("#4f46e5");
  });

  it("connects radius: changing md moves fields, cards and buttons", () => {
    const cfg = defaultConfig();
    cfg.radius.md = 10;
    const r = resolved(cfg);
    expect(dim(r, "semantic.radius.field")).toBe(10);
    expect(dim(r, "component.card.radius")).toBe(10);
    expect(dim(r, "component.button.radius")).toBe(10);
  });

  it("connects spacing: component padding follows the chosen sequence", () => {
    const cfg = defaultConfig();
    cfg.spacing = { base: 3, max: 96, add: [], remove: [] };
    const r = resolved(cfg);
    expect(dim(r, "component.button.padding-x") % 3).toBe(0);
    expect(dim(r, "component.card.padding") % 3).toBe(0);
  });

  it("applies per-step colour overrides", () => {
    const cfg = defaultConfig();
    cfg.color.overrides["accent.100"] = "#eeeeff";
    expect(hex(resolved(cfg), "semantic.color.accent-subtle")).toBe("#eeeeff");
  });

  it("typography styles resolve fonts and sizes through aliases", () => {
    const cfg = defaultConfig();
    cfg.typography.headingFamily = "Fraunces";
    const h1 = resolved(cfg).get("semantic.typography.h1")?.value as Record<string, unknown>;
    expect(h1.fontFamily).toEqual(["Fraunces", "sans-serif"]);
    expect(h1.fontSize).toEqual({ value: 48, unit: "px" });
  });

  it("includes link and emphasis styles when enabled", () => {
    const cfg = defaultConfig();
    cfg.typography.link.underline = "dotted";
    const r = resolved(cfg);
    expect(r.get("component.link.underline")?.value).toBe("dotted");
    expect(r.has("semantic.typography.body-md-italic")).toBe(true);
  });

  it("default palette passes its own contrast checks", () => {
    const failures = contrastReport(resolved()).filter((c) => !c.passes);
    expect(failures).toEqual([]);
  });
});

describe("randomize", () => {
  it("is deterministic for a seed", () => {
    const a = randomizeConfig(defaultConfig(), [], seededRandom(42));
    const b = randomizeConfig(defaultConfig(), [], seededRandom(42));
    expect(a).toEqual(b);
  });

  it("never changes locked parts", () => {
    const base = defaultConfig();
    const next = randomizeConfig(base, ["accent", "radius", "headingFont", "bodyFont"], seededRandom(7));
    expect(next.color.accent).toBe(base.color.accent);
    expect(next.radius).toEqual(base.radius);
    expect(next.typography.headingFamily).toBe(base.typography.headingFamily);
  });

  it("with everything locked, returns an equal config", () => {
    const base = defaultConfig();
    expect(randomizeConfig(base, LOCK_KEYS, seededRandom(1))).toEqual(base);
  });

  it("always produces a buildable system", () => {
    const rand = seededRandom(99);
    for (let i = 0; i < 50; i++) {
      expect(() => resolveTree(buildTokens(randomizeConfig(defaultConfig(), [], rand)))).not.toThrow();
    }
  });
});

describe("systems", () => {
  it("slugifies names", () => {
    expect(slugify("Acme Rebrand ’26!")).toBe("acme-rebrand-26");
  });

  it("duplicates with a new id", () => {
    const s = createSystem("Acme");
    const copy = duplicateSystem(s);
    expect(copy.id).not.toBe(s.id);
    expect(copy.config).toEqual(s.config);
  });
});

describe("semantic spacing", () => {
  it("every role exists for any sequence and lands on a real step", () => {
    for (const base of [3, 4, 5, 8]) {
      const cfg = defaultConfig();
      cfg.spacing = { base, max: 128, add: [], remove: [] };
      const r = resolved(cfg);
      for (const role of ["2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"]) {
        expect(dim(r, `semantic.spacing.${role}`) % (base >= 8 ? base / 2 : base)).toBe(0);
      }
    }
  });
});

describe("concentric radii", () => {
  it("outer = inner + padding", () => {
    expect(concentricRadius(20, 8)).toBe(12);
    expect(concentricRadius(8, 24)).toBe(0);
  });

  it("derives card and modal inner radius from radius and padding", () => {
    const cfg = defaultConfig();
    cfg.radius.md = 32;
    cfg.radius.lg = 40;
    const r = resolved(cfg);
    expect(dim(r, "component.card.inner-radius")).toBe(32 - dim(r, "component.card.padding"));
    expect(dim(r, "component.modal.inner-radius")).toBe(40 - dim(r, "component.modal.padding"));
  });
});

describe("radius scale", () => {
  it("always ends with full = 999px", () => {
    const r = resolved();
    expect(dim(r, "primitive.radius.full")).toBe(999);
    expect(dim(r, "semantic.radius.badge")).toBe(999);
  });
});

describe("spacing full step", () => {
  it("every sequence ends with full = 999px, and roles never snap to it", () => {
    for (const base of [3, 4, 8]) {
      const cfg = defaultConfig();
      cfg.spacing = { base, max: 128, add: [], remove: [] };
      const r = resolved(cfg);
      expect(dim(r, "primitive.spacing.full")).toBe(999);
      expect(dim(r, "semantic.spacing.4xl")).toBeLessThan(999);
    }
    expect(toCssVariables(resolved())["--spacing-full"]).toBe("999px");
  });
});

describe("removed colour steps", () => {
  it("drops removed steps from the tokens and falls roles back to the nearest step", () => {
    const cfg = defaultConfig();
    cfg.color.removed = ["accent.100", "neutral.900", "accent.900"];
    const r = resolved(cfg);
    expect(r.has("primitive.color.accent.100")).toBe(false);
    expect(r.has("primitive.color.accent.900")).toBe(false);
    expect(hex(r, "semantic.color.accent-subtle")).toBe(hex(r, "primitive.color.accent.50"));
    expect(hex(r, "semantic.color.foreground")).toBe(hex(r, "primitive.color.neutral.800"));
  });

  it("never removes the step that holds the user's own colour", () => {
    const cfg = defaultConfig();
    const anchorKey = `accent.${600}`; // #4f46e5 anchors at 600
    cfg.color.removed = [anchorKey];
    const r = resolved(cfg);
    expect(hex(r, "semantic.color.accent")).toBe("#4f46e5");
  });

  it("old saved systems without a removed list still build", () => {
    const cfg = defaultConfig();
    delete (cfg.color as { removed?: string[] }).removed;
    expect(() => resolved(cfg)).not.toThrow();
  });
});

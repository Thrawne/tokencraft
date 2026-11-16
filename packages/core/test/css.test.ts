import { describe, expect, it } from "vitest";
import { buildTokens, cssVarName, defaultConfig, randomizeConfig, resolveTree, seededRandom, toCssVariables, usedFontFamilies } from "../src";

describe("css variables", () => {
  it("names variables without layer prefixes", () => {
    expect(cssVarName("primitive.color.accent.500")).toBe("--color-accent-500");
    expect(cssVarName("semantic.radius.field")).toBe("--radius-field");
    expect(cssVarName("component.button.padding-x")).toBe("--button-padding-x");
    expect(cssVarName("semantic.typography.h1")).toBe("--text-h1");
  });

  it("emits values for the default system with no collisions", () => {
    const vars = toCssVariables(resolveTree(buildTokens(defaultConfig())));
    expect(vars["--color-accent"]).toBe("#4f46e5");
    expect(vars["--radius-field"]).toBe("8px");
    expect(vars["--text-h1-font-size"]).toBe("48px");
    expect(vars["--font-family-heading"]).toBe('"Inter", sans-serif');
  });

  it("never collides across random systems", () => {
    const rand = seededRandom(5);
    for (let i = 0; i < 30; i++) {
      expect(() => toCssVariables(resolveTree(buildTokens(randomizeConfig(defaultConfig(), [], rand))))).not.toThrow();
    }
  });

  it("lists used font families", () => {
    const cfg = defaultConfig();
    cfg.typography.headingFamily = "Fraunces";
    expect(usedFontFamilies(resolveTree(buildTokens(cfg))).sort()).toEqual(["Fraunces", "Inter"]);
  });
});

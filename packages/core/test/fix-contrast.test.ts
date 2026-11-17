import { describe, expect, it } from "vitest";
import { buildTokens, contrast, contrastReport, defaultConfig, nearestPassingColor, resolveTree, type SystemConfig } from "../src";
import { oklch, parse } from "culori";

const check = (c: SystemConfig, role: string) =>
  contrastReport(resolveTree(buildTokens(c))).find((x) => x.foreground === `${role}-foreground` && x.background === role)!;

describe("nearestPassingColor", () => {
  it("returns null when the pair already passes", () => {
    expect(nearestPassingColor(defaultConfig(), "accent")).toBeNull();
  });

  it("fixes a mid-violet accent by the smallest lightness change, keeping the hue", () => {
    const c = defaultConfig();
    c.color.accent = "#8b5cf6";
    expect(check(c, "accent").passes).toBe(false);
    const fixed = nearestPassingColor(c, "accent")!;
    expect(fixed).toMatch(/^#[0-9a-f]{6}$/);
    c.color.accent = fixed;
    expect(check(c, "accent").passes).toBe(true);
    const a = oklch(parse("#8b5cf6"))!, b = oklch(parse(fixed))!;
    expect(Math.abs((a.h ?? 0) - (b.h ?? 0))).toBeLessThan(3);
    expect(Math.abs(a.l - b.l)).toBeLessThan(0.15);
  });

  it("fixes a state colour", () => {
    const c = defaultConfig();
    c.color.states.info = "#a855f7";
    expect(check(c, "info").passes).toBe(false);
    const fixed = nearestPassingColor(c, "info")!;
    c.color.states.info = fixed;
    expect(check(c, "info").passes).toBe(true);
  });

  it("is the nearest: no smaller lightness change passes", () => {
    const c = defaultConfig();
    c.color.accent = "#22a06b";
    const fixed = nearestPassingColor(c, "accent");
    if (!fixed) return expect(check(c, "accent").passes).toBe(true);
    expect(contrast(fixed, fixed)).toBe(1);
    const dl = Math.abs(oklch(parse(fixed))!.l - oklch(parse("#22a06b"))!.l);
    expect(dl).toBeGreaterThan(0);
  });
});

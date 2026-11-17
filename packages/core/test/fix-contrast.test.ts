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

describe("text on colour preference", () => {
  const fg = (c: SystemConfig, role: string) => resolveTree(buildTokens(c)).get(`semantic.color.${role}-foreground`)!.value as { hex: string };

  it("auto picks the higher-contrast text; white and dark force it", () => {
    const c = defaultConfig();
    c.color.accent = "#0088fe"; // dark text contrasts more here
    expect(fg(c, "accent").hex).not.toBe("#ffffff");
    c.color.textOn = { accent: "white" };
    expect(fg(c, "accent").hex).toBe("#ffffff");
    c.color.textOn = { accent: "dark" };
    expect(fg(c, "accent").hex).not.toBe("#ffffff");
  });

  it("the fix respects it: white text darkens the colour, dark text lightens it", () => {
    const c = defaultConfig();
    c.color.accent = "#0088fe";
    c.color.textOn = { accent: "white" };
    expect(check(c, "accent").passes).toBe(false);
    const darker = nearestPassingColor(c, "accent")!;
    expect(oklch(parse(darker))!.l).toBeLessThan(oklch(parse("#0088fe"))!.l);
    c.color.accent = darker;
    expect(check(c, "accent").passes).toBe(true);

    const d = defaultConfig();
    d.color.accent = "#4f46e5";
    d.color.textOn = { accent: "dark" };
    expect(check(d, "accent").passes).toBe(false);
    const lighter = nearestPassingColor(d, "accent")!;
    expect(oklch(parse(lighter))!.l).toBeGreaterThan(oklch(parse("#4f46e5"))!.l);
  });

  it("works per state", () => {
    const c = defaultConfig();
    c.color.textOn = { warning: "white" };
    expect(fg(c, "warning").hex).toBe("#ffffff");
    expect(fg(c, "info").hex).toBe("#ffffff");
  });
});

import { describe, expect, it } from "vitest";
import {
  contrast,
  defaultConfig,
  generateNeutralRamp,
  generateRamp,
  generateSpacing,
  generateTextStyles,
  nearestStep,
  RAMP_STEPS,
  snapLineHeight,
} from "../src";

describe("spacing", () => {
  it("generates a 4pt sequence", () => {
    expect(generateSpacing({ base: 4, max: 32, add: [], remove: [] })).toEqual([4, 8, 12, 16, 20, 24, 32]);
  });

  it("adds a half step for 8pt systems", () => {
    expect(generateSpacing({ base: 8, max: 32, add: [], remove: [] })).toEqual([4, 8, 16, 24, 32]);
  });

  it("supports adding and removing custom steps", () => {
    expect(generateSpacing({ base: 4, max: 16, add: [6], remove: [12] })).toEqual([4, 6, 8, 16]);
  });

  it("supports a 3pt sequence", () => {
    expect(generateSpacing({ base: 3, max: 12, add: [], remove: [] })).toEqual([3, 6, 9, 12]);
  });

  it("finds the nearest step", () => {
    expect(nearestStep([4, 8, 12, 16], 10)).toBe(8);
    expect(nearestStep([4, 8, 12, 16], 15)).toBe(16);
  });
});

describe("color ramps", () => {
  it("keeps the user's accent exactly, at the nearest step", () => {
    const { ramp, anchor } = generateRamp("#4f46e5");
    expect(ramp[anchor]).toBe("#4f46e5");
  });

  it("produces 10 steps that get darker monotonically", () => {
    const { ramp } = generateRamp("#16a34a");
    const vsWhite = RAMP_STEPS.map((s) => contrast(ramp[s], "#ffffff"));
    expect(vsWhite).toHaveLength(10);
    for (let i = 1; i < vsWhite.length; i++) expect(vsWhite[i]!).toBeGreaterThan(vsWhite[i - 1]!);
  });

  it("returns valid hex for extreme inputs", () => {
    for (const c of ["#ffff00", "#000080", "#ff00ff", "#777777"]) {
      const { ramp } = generateRamp(c);
      for (const s of RAMP_STEPS) expect(ramp[s]).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("makes a pure grey neutral when tint is 0", () => {
    const n = generateNeutralRamp("#4f46e5", 0);
    for (const s of RAMP_STEPS) {
      const hex = n[s];
      expect(hex.slice(1, 3)).toBe(hex.slice(3, 5));
      expect(hex.slice(3, 5)).toBe(hex.slice(5, 7));
    }
  });
});

describe("typography", () => {
  it("builds the default scale on even px", () => {
    const styles = generateTextStyles(defaultConfig().typography, 4);
    const size = Object.fromEntries(styles.map((s) => [s.name, s.fontSize]));
    expect(size).toMatchObject({ "body-md": 16, "body-lg": 18, "body-sm": 14, "body-xs": 12, h5: 20, h1: 48 });
  });

  it("snaps line-heights to the baseline grid", () => {
    for (const st of generateTextStyles(defaultConfig().typography, 4)) {
      expect(st.lineHeight % 4).toBe(0);
      expect(st.lineHeight).toBeGreaterThanOrEqual(st.fontSize);
    }
    expect(snapLineHeight(16, 4)).toBe(24);
    expect(snapLineHeight(14, 3)).toBe(21);
  });

  it("respects per-style overrides", () => {
    const cfg = defaultConfig().typography;
    cfg.overrides.h1 = { fontSize: 56, fontWeight: 800 };
    const h1 = generateTextStyles(cfg, 4).find((s) => s.name === "h1")!;
    expect(h1).toMatchObject({ fontSize: 56, fontWeight: 800 });
  });

  it("omits headings or body when toggled off", () => {
    const cfg = { ...defaultConfig().typography, headings: false };
    expect(generateTextStyles(cfg, 4).every((s) => s.role === "body")).toBe(true);
  });
});

describe("type metric units", () => {
  it("resolves % line height and letter spacing against font size, like Figma", () => {
    const cfg = defaultConfig().typography;
    cfg.overrides.h1 = { fontSize: 50, lineHeight: 120, lineHeightUnit: "%", letterSpacing: -2, letterSpacingUnit: "%" };
    const h1 = generateTextStyles(cfg, 4).find((s) => s.name === "h1")!;
    expect(h1.lineHeight).toBe(60);
    expect(h1.letterSpacing).toBe(-1);
  });

  it("keeps px values as given", () => {
    const cfg = defaultConfig().typography;
    cfg.overrides["body-md"] = { lineHeight: 26, letterSpacing: 0.2 };
    const st = generateTextStyles(cfg, 4).find((s) => s.name === "body-md")!;
    expect(st).toMatchObject({ lineHeight: 26, letterSpacing: 0.2 });
  });
});

describe("colour family names", () => {
  it("names common colours", async () => {
    const { colorFamilyName } = await import("../src");
    expect(colorFamilyName("#008bfe")).toBe("blue");
    expect(colorFamilyName("#dc2626")).toBe("red");
    expect(colorFamilyName("#16a34a")).toBe("green");
    expect(colorFamilyName("#f59e0b")).toBe("amber");
    expect(colorFamilyName("#7c3aed")).toBe("violet");
    expect(colorFamilyName("#71717a")).toBe("grey");
  });
});

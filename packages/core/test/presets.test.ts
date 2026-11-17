import { describe, expect, it } from "vitest";
import { buildTokens, contrastReport, findPairing, resolveTree, STARTER_PRESETS, randomizeConfig, defaultConfig, toUsageGuide, createSystem, seededRandom } from "../src";

describe("starter presets", () => {
  it("each uses a vetted pairing and builds", () => {
    for (const p of STARTER_PRESETS) {
      expect(findPairing(p.config.typography.headingFamily, p.config.typography.bodyFamily), p.id).toBeTruthy();
      const resolved = resolveTree(buildTokens(p.config));
      expect(resolved.size).toBeGreaterThan(50);
      expect(contrastReport(resolved).length).toBeGreaterThan(0);
    }
  });
  it("have unique ids and give each its own copy", () => {
    expect(new Set(STARTER_PRESETS.map((p) => p.id)).size).toBe(STARTER_PRESETS.length);
    expect(STARTER_PRESETS[0]!.config).not.toBe(STARTER_PRESETS[1]!.config);
  });
});

describe("icons", () => {
  it("defaults to Lucide and appears in the Claude guide", () => {
    expect(defaultConfig().icons?.library).toBe("lucide");
    const sys = createSystem("Icons", STARTER_PRESETS.find((p) => p.id === "editorial")!.config);
    expect(toUsageGuide(sys)).toContain("**Phosphor**");
    expect(toUsageGuide(sys)).toContain("`ph:arrow-right`");
  });
  it("randomize respects the icons lock", () => {
    const base = defaultConfig();
    for (let seed = 1; seed < 20; seed++) expect(randomizeConfig(base, ["icons"], seededRandom(seed)).icons?.library).toBe("lucide");
    const libs = new Set(Array.from({ length: 40 }, (_, s) => randomizeConfig(base, [], seededRandom(s)).icons?.library));
    expect(libs.size).toBeGreaterThan(2);
  });
});

describe("local fonts in the guide", () => {
  it("tells Claude to self-host fonts that aren't on Google Fonts", () => {
    const c = defaultConfig();
    c.typography.headingFamily = "Satoshi";
    c.typography.localFonts = ["Satoshi"];
    const guide = toUsageGuide(createSystem("Local", c));
    expect(guide).toContain("Satoshi is not on Google Fonts: self-host it");
    expect(guide).toContain("The other loads from Google Fonts.");
  });
});

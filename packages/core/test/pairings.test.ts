import { describe, expect, it } from "vitest";
import {
  FONT_PAIRINGS,
  bodiesFor,
  defaultConfig,
  findPairing,
  pickPairing,
  randomizeConfig,
  seededRandom,
} from "../src";

describe("font pairings", () => {
  it("has no duplicate pairs", () => {
    const keys = FONT_PAIRINGS.map((p) => `${p.heading}|${p.body}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("the default system is itself a vetted pairing", () => {
    const t = defaultConfig().typography;
    expect(findPairing(t.headingFamily, t.bodyFamily)).toBeDefined();
  });

  it("randomize only ever produces vetted pairs when fonts are unlocked", () => {
    const rand = seededRandom(3);
    for (let i = 0; i < 200; i++) {
      const t = randomizeConfig(defaultConfig(), [], rand).typography;
      expect(findPairing(t.headingFamily, t.bodyFamily)).toBeDefined();
    }
  });

  it("heading locked: keeps it and picks a body vetted for it", () => {
    const rand = seededRandom(11);
    for (let i = 0; i < 50; i++) {
      const cfg = defaultConfig();
      cfg.typography.headingFamily = "Fraunces";
      const t = randomizeConfig(cfg, ["headingFont"], rand).typography;
      expect(t.headingFamily).toBe("Fraunces");
      expect(bodiesFor("Fraunces").map((p) => p.body)).toContain(t.bodyFamily);
    }
  });

  it("body locked: keeps it and picks a heading vetted for it", () => {
    const rand = seededRandom(5);
    for (let i = 0; i < 50; i++) {
      const cfg = defaultConfig();
      cfg.typography.bodyFamily = "Source Sans 3";
      const t = randomizeConfig(cfg, ["bodyFont"], rand).typography;
      expect(t.bodyFamily).toBe("Source Sans 3");
      expect(findPairing(t.headingFamily, t.bodyFamily)).toBeDefined();
    }
  });

  it("a locked font outside the list falls back safely", () => {
    const rand = seededRandom(9);
    expect(pickPairing(rand, { heading: "Comic Neue", body: "Inter" }, { heading: false, body: true }).body).toBe("Inter");
    const h = pickPairing(rand, { heading: "Comic Neue", body: "Comic Neue" }, { heading: false, body: true });
    expect(h).toEqual({ heading: "Comic Neue", body: "Comic Neue" });
    const b = pickPairing(rand, { heading: "Comic Neue", body: "Inter" }, { heading: true, body: false });
    expect(b.heading).toBe("Comic Neue");
    expect(FONT_PAIRINGS.some((p) => p.body === b.body)).toBe(true);
  });

  it("both locked: nothing changes", () => {
    const cfg = defaultConfig();
    cfg.typography.headingFamily = "Comic Neue";
    const t = randomizeConfig(cfg, ["headingFont", "bodyFont"], seededRandom(1)).typography;
    expect(t.headingFamily).toBe("Comic Neue");
  });
});

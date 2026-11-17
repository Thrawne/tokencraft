import { describe, expect, it } from "vitest";
import { createSystem, defaultConfig, toShadcnFile, toShadcnRegistry } from "../src";

const sys = createSystem("Acme Rebrand", (() => {
  const c = defaultConfig();
  c.color.accent = "#e11d48";
  c.typography.headingFamily = "Fraunces";
  c.typography.bodyFamily = "Inter";
  c.radius = { sm: 6, md: 12, lg: 18 };
  return c;
})());

describe("shadcn registry export", () => {
  const item = toShadcnRegistry(sys);

  it("is a registry:theme item with the schema and a slug name", () => {
    expect(item.type).toBe("registry:theme");
    expect(item.$schema).toBe("https://ui.shadcn.com/schema/registry-item.json");
    expect(item.name).toBe("acme-rebrand");
  });

  it("fills every variable shadcn components read, in light and dark", () => {
    const required = ["background", "foreground", "card", "card-foreground", "popover", "popover-foreground", "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground", "accent", "accent-foreground", "destructive", "border", "input", "ring", "chart-1", "chart-5", "sidebar", "sidebar-ring"];
    for (const k of required) {
      expect(item.cssVars.light[k], `light ${k}`).toMatch(/^#[0-9a-f]{6}$/);
      expect(item.cssVars.dark[k], `dark ${k}`).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("uses the accent as primary and flips the page colours in dark", () => {
    expect(item.cssVars.light.primary).toBe("#e11d48");
    expect(item.cssVars.light.background).not.toBe(item.cssVars.dark.background);
    expect(item.cssVars.light.foreground).not.toBe(item.cssVars.dark.foreground);
  });

  it("carries radius, fonts, extra states and shadows", () => {
    expect(item.cssVars.light.radius).toBe("12px");
    expect(item.cssVars.theme["font-heading"]).toContain('"Fraunces"');
    expect(item.cssVars.theme["font-sans"]).toContain('"Inter"');
    expect(item.cssVars.light.success).toMatch(/^#/);
    expect(item.cssVars.theme["color-success"]).toBe("var(--success)");
    expect(item.cssVars.theme["shadow-md"]).toBeTruthy();
  });

  it("falls back when a neutral step was removed", () => {
    const c = structuredClone(sys.config);
    c.color.removed = ["neutral.100", "neutral.800"];
    const x = toShadcnRegistry({ ...sys, config: c });
    expect(x.cssVars.light.secondary).toMatch(/^#/);
    expect(x.cssVars.dark.secondary).toMatch(/^#/);
  });

  it("writes a named JSON file", () => {
    const f = toShadcnFile(sys);
    expect(f.filename).toBe("acme-rebrand.shadcn.json");
    expect(JSON.parse(f.content).name).toBe("acme-rebrand");
  });
});

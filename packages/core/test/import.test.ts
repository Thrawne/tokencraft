import { describe, expect, it } from "vitest";
import { createSystem, defaultConfig, exportSystem, importTokenFile, toClaudeFile, toShadcnFile } from "../src";

const sys = createSystem("Acme Rebrand", (() => {
  const c = defaultConfig();
  c.color.accent = "#0d9488";
  c.color.neutralTint = 0.45;
  c.typography.headingFamily = "Fraunces";
  c.radius = { sm: 5, md: 10, lg: 15 };
  c.spacing = { base: 8, max: 128, add: [], remove: [] };
  return c;
})());

describe("importTokenFile", () => {
  it("round-trips TokenCraft's own DTCG export exactly", () => {
    const f = exportSystem(sys, "dtcg");
    const r = importTokenFile(f.content, f.filename);
    expect(r.kind).toBe("tokencraft");
    expect(r.name).toBe("Acme Rebrand");
    expect(r.extraction.config).toEqual(sys.config);
  });

  it("round-trips the Claude connector file", () => {
    const r = importTokenFile(JSON.stringify(toClaudeFile(sys)), `${sys.id}.tokencraft.json`);
    expect(r.kind).toBe("tokencraft");
    expect(r.extraction.config.color.accent).toBe("#0d9488");
  });

  it("reads a W3C DTCG file with aliases and object values", () => {
    const dtcg = {
      $description: "Northwind — brand tokens",
      color: {
        $type: "color",
        teal: { "500": { $value: { colorSpace: "srgb", components: [0.05, 0.58, 0.53], hex: "#0d9488" } } },
        grey: { "100": { $value: "#f1f2f4" }, "800": { $value: "#26282c" } },
        brand: { primary: { $value: "{color.teal.500}" } },
        feedback: { error: { $value: "#dc2626" }, success: { $value: "#16a34a" } },
      },
      font: { family: { heading: { $type: "fontFamily", $value: ["Playfair Display", "serif"] }, body: { $type: "fontFamily", $value: "Inter" } } },
      radius: { $type: "dimension", md: { $value: { value: 12, unit: "px" } } },
      spacing: { $type: "dimension", "2": { $value: "8px" }, "4": { $value: "16px" }, "6": { $value: "24px" }, "8": { $value: "32px" }, "12": { $value: "48px" }, "16": { $value: "64px" } },
    };
    const r = importTokenFile(JSON.stringify(dtcg), "northwind.tokens.json");
    expect(r.kind).toBe("dtcg");
    expect(r.name).toBe("Northwind");
    const x = r.extraction;
    expect(x.accent.value).toBe("#0d9488");
    expect(x.headingFamily.value).toBe("Playfair Display");
    expect(x.bodyFamily.value).toBe("Inter");
    expect(x.radius.value.md).toBe(12);
    expect(x.spacing.value).toBe("8pt");
    expect(x.states.destructive.value).toBe("#dc2626");
    expect(x.states.success.value).toBe("#16a34a");
  });

  it("reads Tokens Studio files, resolving set-less aliases and skipping dark sets", () => {
    const studio = {
      global: {
        colors: { purple: { "600": { value: "#7c3aed", type: "color" } }, black: { value: "#111111", type: "color" } },
        fontFamilies: { heading: { value: "Space Grotesk", type: "fontFamilies" }, body: { value: "DM Sans", type: "fontFamilies" } },
        borderRadius: { md: { value: "6", type: "borderRadius" } },
        fontSizes: { base: { value: "15", type: "fontSizes" } },
      },
      light: { primary: { value: "{colors.purple.600}", type: "color" } },
      dark: { primary: { value: "#ff00aa", type: "color" } },
      $themes: [],
    };
    const r = importTokenFile(JSON.stringify(studio), "my-brand.json");
    expect(r.kind).toBe("tokens-studio");
    expect(r.name).toBe("My Brand");
    expect(r.extraction.accent.value).toBe("#7c3aed");
    expect(r.extraction.palette).not.toContain("#ff00aa");
    expect(r.extraction.headingFamily.value).toBe("Space Grotesk");
    expect(r.extraction.bodyFamily.value).toBe("DM Sans");
    expect(r.extraction.radius.value.md).toBe(6);
    expect(r.extraction.baseSize.value).toBe(15);
  });

  it("reads a shadcn theme (ours or anyone's)", () => {
    const f = toShadcnFile(sys);
    const r = importTokenFile(f.content, f.filename);
    expect(r.kind).toBe("shadcn");
    expect(r.name).toBe("Acme Rebrand");
    expect(r.extraction.accent.value).toBe("#0d9488");
    expect(r.extraction.headingFamily.value).toBe("Fraunces");
  });

  it("reads a CSS file of custom properties", () => {
    const css = ":root { --brand: #e11d48; --font-family-sans: 'Manrope', sans-serif; --radius-md: 8px; }";
    const r = importTokenFile(css, "theme.css");
    expect(r.kind).toBe("css");
    expect(r.extraction.accent.value).toBe("#e11d48");
    expect(r.extraction.bodyFamily.value).toBe("Manrope");
  });

  it("explains files it can't read", () => {
    expect(() => importTokenFile("{ not json", "x.json")).toThrow(/couldn’t be read/);
    expect(() => importTokenFile("hello world", "notes.txt")).toThrow(/no design tokens/);
    expect(() => importTokenFile('{"a": 1}', "x.json")).toThrow(/No tokens found/);
  });
});

import { describe, expect, it } from "vitest";
import { createSystem, defaultConfig, resolveTree, toCSS, toDTCG, toTailwind, type TokenGroup } from "../src";

const sys = () => createSystem("Acme Rebrand", defaultConfig());

describe("exports", () => {
  it("uses fixed, slugged file names so re-exports replace the old file", () => {
    const s = sys();
    expect(toDTCG(s).filename).toBe("acme-rebrand.tokens.json");
    expect(toCSS(s).filename).toBe("acme-rebrand.css");
    expect(toTailwind(s).filename).toBe("acme-rebrand.tailwind.css");
  });

  it("file names follow the current name, even after a rename", () => {
    const s = { ...sys(), name: "Northwind" };
    expect(toCSS(s).filename).toBe("northwind.css");
  });

  it("DTCG is valid JSON that resolves, and carries the system id", () => {
    const s = sys();
    const tree = JSON.parse(toDTCG(s).content) as TokenGroup;
    expect((tree.$extensions as Record<string, { systemId: string }>)["app.tokencraft"]!.systemId).toBe(s.id);
    const r = resolveTree(tree);
    expect(r.get("semantic.color.accent")).toBeDefined();
  });

  it("CSS has a :root block, every variable once, and text-style classes", () => {
    const css = toCSS(sys()).content;
    expect(css).toContain(":root {");
    expect(css).toContain("--color-accent: #4f46e5;");
    expect(css).toContain("--radius-full: 999px;");
    expect(css).toContain(".text-h1 {");
    // Every variable once in :root (the dark-mode blocks then redefine some on purpose).
    const root = css.slice(css.indexOf(":root {"), css.indexOf("\n}\n", css.indexOf(":root {")));
    const names = [...root.matchAll(/^\s+(--[\w-]+):/gm)].map((m) => m[1]);
    expect(new Set(names).size).toBe(names.length);
  });

  it("Tailwind theme maps the base unit, roles, radius, fonts and text styles", () => {
    const s = sys();
    s.config.spacing.base = 3;
    const tw = toTailwind(s).content;
    expect(tw).toContain("@theme {");
    expect(tw).toContain("--spacing: 3px;");
    expect(tw).toContain("--color-accent: #4f46e5;");
    expect(tw).toContain("--color-accent-500:");
    expect(tw).toContain("--radius-md: 8px;");
    expect(tw).toContain('--font-heading: "Inter"');
    expect(tw).toMatch(/--text-h1: 48px;\n\s+--text-h1--line-height: \d+(\.\d+)?px;/);
    expect(tw).not.toContain("undefined");
  });

  it("defaults to plain string values that Figma plugins read", () => {
    const tree = JSON.parse(toDTCG(sys()).content);
    expect(tree.primitive.color.white.$value).toBe("#ffffff");
    expect(tree.primitive.spacing["4"].$value).toBe("4px");
    expect(tree.primitive.radius.full.$value).toBe("999px");
    expect(tree.primitive.font.family.heading.$value).toBe("Inter");
    expect(tree.semantic.color.accent.$value).toBe("{primitive.color.accent.600}");
    const h1 = tree.semantic.typography.h1.$value;
    expect(h1.fontSize).toBe("{primitive.font.size.h1}");
    expect(typeof h1.letterSpacing).toBe("string");
    // No object values left anywhere outside $extensions.
    const walk = (n: Record<string, unknown>, path = ""): string[] =>
      Object.entries(n).flatMap(([k, v]) =>
        k === "$extensions" ? [] : k === "$value" ? (typeof v === "object" && v !== null && !Array.isArray(v) && !("fontSize" in (v as object)) && !("timingFunction" in (v as object)) ? [path] : []) : typeof v === "object" && v !== null ? walk(v as Record<string, unknown>, `${path}.${k}`) : [],
      );
    expect(walk(tree)).toEqual([]);
  });

  it("can still write W3C 2025.10 object values", () => {
    const tree = JSON.parse(toDTCG(sys(), "objects").content);
    expect(tree.primitive.color.white.$value).toMatchObject({ colorSpace: "srgb", hex: "#ffffff" });
    expect(tree.primitive.spacing["4"].$value).toEqual({ value: 4, unit: "px" });
  });

  it("every token carries its own $type, in both value formats", () => {
    for (const fmt of ["strings", "objects"] as const) {
      const tree = JSON.parse(toDTCG(sys(), fmt).content);
      const missing: string[] = [];
      const walk = (n: Record<string, unknown>, path: string) => {
        for (const [k, v] of Object.entries(n)) {
          if (k.startsWith("$") || typeof v !== "object" || v === null) continue;
          const child = v as Record<string, unknown>;
          if ("$value" in child) {
            if (typeof child.$type !== "string") missing.push(`${path}.${k}`);
          } else walk(child, `${path}.${k}`);
        }
      };
      walk(tree, "");
      expect(missing).toEqual([]);
      expect(tree.primitive.color.white.$type).toBe("color");
      expect(tree.primitive.spacing["4"].$type).toBe("dimension");
      expect(tree.semantic.color.accent.$type).toBe("color");
    }
  });
});

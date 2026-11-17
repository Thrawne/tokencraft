import { describe, expect, it } from "vitest";
import { claudeFileName, createSystem, defaultConfig, toClaudeFile, toSkillFiles, toUsageGuide } from "../src";

const sys = () => createSystem("Acme Rebrand", defaultConfig());

describe("Claude output", () => {
  it("writes a usage guide with roles, type, spacing, radius and rules", () => {
    const g = toUsageGuide(sys());
    expect(g).toContain("# Acme Rebrand — design system");
    expect(g).toContain("| accent | `var(--color-accent)` | #4f46e5 |");
    expect(g).toContain("`.text-h1`");
    expect(g).toContain("| radius-md | 8px |");
    expect(g).toContain("concentric");
    expect(g).not.toContain("undefined");
  });

  it("packs one self-contained file per system, named by id", () => {
    const s = sys();
    const f = toClaudeFile(s);
    expect(f.format).toBe("tokencraft.claude/1");
    expect(f.id).toBe(s.id);
    expect(f.css).toContain(":root {");
    expect(JSON.parse(f.tokens).primitive).toBeDefined();
    expect(claudeFileName(s)).toBe(`${s.id}.tokencraft.json`);
  });

  it("builds a skill with valid frontmatter and bundled files", () => {
    const files = toSkillFiles(sys());
    expect(Object.keys(files).sort()).toEqual(["SKILL.md", "tailwind.css", "tokens.css", "tokens.json"]);
    expect(files["SKILL.md"]).toMatch(/^---\nname: acme-rebrand-design-system\ndescription: .+\n---\n/);
  });
});

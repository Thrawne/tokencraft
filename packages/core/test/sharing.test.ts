import { describe, expect, it } from "vitest";
import { createSystem, decodeShare, defaultConfig, encodeShare, toBrandGuidelines } from "../src";

describe("share links", () => {
  it("round-trips a system through the link code", async () => {
    const config = defaultConfig();
    config.color.accent = "#C34E74";
    config.shadow = { style: "bold" };
    const code = await encodeShare({ name: "Acme rebrand", config }, new Date("2026-11-17T10:00:00Z"));
    expect(code).toMatch(/^[\w-]+$/); // URL-safe, no padding
    expect(code.length).toBeLessThan(3000);
    const back = await decodeShare(code);
    expect(back.name).toBe("Acme rebrand");
    expect(back.config).toEqual(config);
    expect(back.sharedAt).toBe("2026-11-17T10:00:00.000Z");
  });

  it("explains a damaged link", async () => {
    const code = await encodeShare({ name: "X", config: defaultConfig() });
    await expect(decodeShare(code.slice(0, 20))).rejects.toThrow(/incomplete or damaged/);
    await expect(decodeShare("not-a-link")).rejects.toThrow();
  });
});

describe("brand guidelines", () => {
  const system = createSystem("Acme <rebrand>");
  const file = toBrandGuidelines(system);

  it("is one standalone, escaped HTML page", () => {
    expect(file.filename).toBe("acme-rebrand-brand-guidelines.html");
    expect(file.mime).toBe("text/html");
    expect(file.content).toMatch(/^<!doctype html>/);
    expect(file.content).toContain("Acme &lt;rebrand&gt;");
  });

  it("can't be broken out of by a system name", () => {
    const html = toBrandGuidelines(createSystem("</style><script>alert(1)</script>")).content;
    // The only </style> is ours, so the name stays CSS text; in the page body it's escaped.
    expect(html.match(/<\/style>/g)).toHaveLength(1);
    expect(html.split("</style>")[1]).not.toContain("<script>");
  });

  it("covers every topic, styled with the system's own tokens", () => {
    for (const id of ["colour", "type", "space", "shadows", "icons", "components"]) expect(file.content).toContain(`<section id="${id}">`);
    expect(file.content).toContain("--color-accent:");
    expect(file.content).toContain(".text-h1 {");
    expect(file.content).toContain("Heading/H1");
    expect(file.content).toContain("api.iconify.design/lucide/arrow-right.svg");
    expect(file.content).toContain('class="mode dark"');
    expect(file.content).toContain("@page");
  });

  it("doesn't load self-hosted fonts from Google", () => {
    const s = createSystem("Local");
    s.config.typography.headingFamily = "Söhne";
    s.config.typography.localFonts = ["Söhne"];
    const html = toBrandGuidelines(s).content;
    expect(html).not.toContain("family=S%C3%B6hne");
    expect(html).toContain("Self-hosted font");
    expect(html).toContain("family=Inter");
  });
});

import { describe, expect, it } from "vitest";
import { buildTokens, extractFromCss, extractFromPixels, googleFamiliesInHtml, resolveTree, usedFontFamilies } from "../src";

const SITE = `
:root { --brand-primary: #e11d48; --gray-100: #f4f4f5; --gray-800: #27272a; --radius: 10px; }
/* a comment with #00ff00 that must be ignored */
html, body { font-family: "Manrope", system-ui, sans-serif; font-size: 16px; color: #27272a; }
h1, h2, .hero-title { font-family: 'Fraunces', serif; }
.btn-primary { background-color: #e11d48; border-radius: 10px; padding: 8px 16px; }
.card { border-radius: 10px; padding: 24px; gap: 16px; margin: 32px; }
.alert-error { color: #dc2626; } .toast-success { background: #16a34a; }
a { color: #e11d48; }
@media (min-width: 800px) { .card { padding: 32px 48px; } }
code { font-family: "JetBrains Mono", monospace; }
`;

describe("extractFromCss", () => {
  const google = new Set(["Fraunces", "JetBrains Mono"]);
  const x = extractFromCss({ css: SITE, googleFamilies: ["Fraunces"] }, { isGoogleFont: (f) => google.has(f) });

  it("finds the brand colour, preferring the named variable", () => {
    expect(x.accent).toMatchObject({ value: "#e11d48", origin: "found" });
    expect(x.accent.note).toContain("--brand-primary");
  });
  it("ignores colours inside comments", () => {
    expect(x.palette).not.toContain("#00ff00");
  });
  it("finds state colours by name or hue, and falls back to defaults", () => {
    expect(x.states.destructive.value).toBe("#dc2626");
    expect(x.states.success.value).toBe("#16a34a");
    expect(x.states.warning.origin).toBe("default");
  });
  it("finds heading and body fonts, skipping system and mono fonts", () => {
    expect(x.headingFamily.value).toBe("Fraunces");
    expect(x.bodyFamily.value).toBe("Manrope");
  });
  it("keeps non-Google fonts local so they are never fetched", () => {
    expect(x.config.typography.localFonts).toEqual(["Manrope"]);
  });
  it("reads radius, spacing grid and base size", () => {
    expect(x.radius.value.md).toBe(10);
    expect(x.spacing.value).toBe("8pt");
    expect(x.baseSize.value).toBe(16);
    expect(x.config.spacing.base).toBe(8);
  });
  it("cleans Next.js hashed font names", () => {
    const y = extractFromCss({ css: "body{font-family:__Inter_d65c78, __Inter_Fallback_d65c78}" });
    expect(y.bodyFamily.value).toBe("Inter");
  });
  it("falls back to defaults on an empty stylesheet", () => {
    const y = extractFromCss({ css: "" });
    expect(y.accent.origin).toBe("default");
    expect(y.headingFamily.origin).toBe("default");
  });
  it("doesn't take a red named --invalid-… as the success colour", () => {
    const y = extractFromCss({ css: ":root{--input-invalid-text:#d7251c;--brand:#ff385c} .a{color:var(--input-invalid-text)}" });
    expect(y.states.success.origin).toBe("default");
  });
  it("resolves fonts and colours set through variables", () => {
    const y = extractFromCss({ css: ':root{--font-regular:"Inter Variable",system-ui;--color-brand-bg:#5e6ad2;--hds-font-tracking:-0.01em} body{font-family:var(--font-regular)} .b{background:var(--color-brand-bg)} .c{background:var(--color-brand-bg)}' });
    expect(y.bodyFamily.value).toBe("Inter");
    expect(y.accent.value).toBe("#5e6ad2");
    expect(y.accent.note).toContain("--color-brand-bg");
  });
  it("uses the theme-color meta tag", () => {
    const y = extractFromCss({ css: "body{color:#111}", themeColor: "#0d9488" });
    expect(y.accent.value).toBe("#0d9488");
  });
});

describe("extractFromPixels", () => {
  it("finds the logo colour on a white background", () => {
    const px: number[] = [];
    for (let i = 0; i < 900; i++) px.push(255, 255, 255, 255);
    for (let i = 0; i < 100; i++) px.push(37, 99, 235, 255);
    for (let i = 0; i < 50; i++) px.push(0, 0, 0, 0); // transparent: ignored
    const x = extractFromPixels(px);
    expect(x.accent.origin).toBe("found");
    expect(x.accent.value).toBe("#2563eb");
    expect(x.accent.note).toBe("10% of the image");
    expect(x.headingFamily.origin).toBe("default");
    expect(x.states.success.origin).toBe("default");
    expect(x.palette).toEqual(["#2563eb"]);
  });
});

describe("googleFamiliesInHtml", () => {
  it("reads families from Google Fonts links", () => {
    const html = `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&amp;family=Playfair+Display&display=swap" rel="stylesheet">`;
    expect(googleFamiliesInHtml(html)).toEqual(["Inter", "Playfair Display"]);
  });
});

describe("extractFromCss: fonts that aren't text fonts", () => {
  it("ignores icon fonts, even when they appear more often than the text font", () => {
    const css = `body { font-family: "Graphik", sans-serif; }
      .vjs-icon-play, .vjs-icon-pause, .vjs-big-play { font-family: VideoJS; }
      .vjs-a { font-family: VideoJS; } .vjs-b { font-family: VideoJS; } p { font-family: VideoJS; }
      .fa { font-family: "Font Awesome 6 Free"; }`;
    const x = extractFromCss({ css });
    expect(x.bodyFamily.value).toBe("Graphik");
  });
  it("treats a system font stack (Oxygen Sans and friends) as no font found", () => {
    const x = extractFromCss({ css: `body { font-family: -apple-system, system-ui, "Segoe UI", Roboto, Oxygen, "Oxygen Sans", Cantarell, sans-serif; }` });
    expect(x.bodyFamily.origin).toBe("default");
  });
  it("skips East Asian system fonts listed ahead of the brand font", () => {
    const x = extractFromCss({ css: `h1 { font-family: "Hiragino Sans", "Indeed Sans", sans-serif; } body { font-family: "Indeed Sans", sans-serif; }` });
    expect(x.headingFamily.value).toBe("Indeed Sans");
  });
});

const P = "primitive";

describe("stand-in fonts for brand fonts that aren't on Google Fonts", () => {
  const css = `body { font-family: "Nike Futura ND", "Helvetica Neue", sans-serif; } h1 { font-family: "Acme Text", Georgia, serif; }`;
  const x = extractFromCss({ css }, { isGoogleFont: () => false });
  it("picks a close Google Font, by name or by the site's own fallback", () => {
    expect(x.config.typography.fontStandIns).toEqual({ "Nike Futura ND": "Jost", "Acme Text": "Source Serif 4" });
  });
  it("puts the brand font first and the stand-in second in the font stack", () => {
    const r = resolveTree(buildTokens(x.config));
    expect(r.get(`${P}.font.family.body`)?.value).toEqual(["Nike Futura ND", "Jost", "sans-serif"]);
    expect(r.get(`${P}.font.family.heading`)?.value).toEqual(["Acme Text", "Source Serif 4", "serif"]);
  });
  it("loads the stand-ins from Google Fonts", () => {
    expect(usedFontFamilies(resolveTree(buildTokens(x.config)))).toEqual(expect.arrayContaining(["Jost", "Source Serif 4"]));
  });
  it("leaves Google fonts alone", () => {
    const y = extractFromCss({ css: `body { font-family: "Inter", sans-serif; }` }, { isGoogleFont: () => true });
    expect(y.config.typography.fontStandIns).toBeUndefined();
    expect(resolveTree(buildTokens(y.config)).get(`${P}.font.family.body`)?.value).toEqual(["Inter", "sans-serif"]);
  });
});

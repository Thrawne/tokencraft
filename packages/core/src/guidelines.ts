/**
 * Brand guidelines: one self-contained web page, styled with the system's own tokens,
 * that a client can read on screen or print to PDF (A4, one topic per page).
 * Only fonts (Google Fonts) and icons (Iconify) load from the web.
 */

import { applyMode, buildTokens } from "./build";
import { ROLE_USAGE } from "./claude";
import { contrast } from "./color";
import { RAMP_STEPS, STATE_NAMES, iconLibrary } from "./config";
import { contrastReport } from "./contrast";
import { cssVarName, toCssVariables } from "./css";
import { toCSS, type ExportFile } from "./export";
import { ICON_NAMES, iconUrl } from "./icons";
import { resolveTree, type ResolvedToken } from "./resolve";
import { SHADOW_ROLES, SHADOW_STEPS } from "./shadow";
import { slugify, type DesignSystem } from "./system";
import { figmaStyleName } from "./typography";
import type { ColorValue, DimensionValue } from "./types";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hexOf = (t?: ResolvedToken) => ((t?.value as ColorValue | undefined)?.hex ?? "").toLowerCase();
const pxOf = (t?: ResolvedToken) => (t?.value as DimensionValue | undefined)?.value ?? 0;
const v = (path: string) => `var(${cssVarName(path)})`;
/** Black or white, whichever reads better on a swatch. */
const ink = (bg: string) => (contrast(bg, "#ffffff") >= contrast(bg, "#111111") ? "#ffffff" : "#111111");
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");

interface TypeValue {
  fontFamily: string[] | string;
  fontSize: DimensionValue;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: DimensionValue;
  fontStyle?: string;
}

const PAGE_CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{background:var(--color-background);color:var(--color-foreground);font-family:var(--font-family-body);font-size:15px;line-height:1.5}
.page{max-width:1040px;margin:0 auto;padding:0 48px}
section{padding:72px 0;border-top:1px solid var(--color-border)}
.eyebrow{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--color-muted-foreground)}
.lead{color:var(--color-muted-foreground);max-width:640px;margin-top:8px}
.head{display:flex;flex-direction:column;gap:4px;margin-bottom:40px}
h3.sub{font:600 13px/20px var(--font-family-body);margin:40px 0 12px;color:var(--color-foreground)}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
.muted{color:var(--color-muted-foreground)}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:left;font-weight:500;color:var(--color-muted-foreground);padding:8px 12px 8px 0;border-bottom:1px solid var(--color-border)}
td{padding:10px 12px 10px 0;border-bottom:1px solid var(--color-border);vertical-align:middle}
tr{break-inside:avoid}
.dot{display:inline-block;width:20px;height:20px;border-radius:6px;vertical-align:middle;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}

.cover{position:relative;overflow:hidden;min-height:560px;display:flex;flex-direction:column;justify-content:flex-end;padding:56px 48px;background:var(--color-accent);color:var(--color-accent-foreground)}
.cover .blob{position:absolute;border-radius:50%}
.cover .inner{position:relative;max-width:1040px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:12px}
.cover .meta{display:flex;gap:24px;font-size:13px;opacity:.8}

.toc{display:grid;grid-template-columns:repeat(4,1fr);gap:8px 24px;padding:40px 0;font-size:14px}
.toc a{color:inherit;text-decoration:none}
.toc span{color:var(--color-muted-foreground);font-variant-numeric:tabular-nums;margin-right:8px}

.hero{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px}
.tile{border-radius:var(--radius-lg);padding:20px;min-height:180px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.tile b{font:600 32px/1.1 var(--font-family-heading)}
.ramp{display:grid;grid-template-columns:96px repeat(10,1fr);gap:4px;align-items:stretch;margin-bottom:4px;break-inside:avoid}
.ramp .name{font-size:13px;align-self:center}
.chip{border-radius:6px;padding:8px 6px;min-height:56px;display:flex;flex-direction:column;justify-content:space-between;font-size:10px;line-height:1.3}
.chip.gone{background:repeating-linear-gradient(135deg,transparent 0 6px,var(--color-border) 6px 7px)}

.families{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.family{border-radius:var(--radius-lg);background:var(--color-surface);padding:24px;display:flex;flex-direction:column;gap:16px}
.family .aa{font-size:96px;line-height:1}
.style{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:24px;align-items:baseline;padding:16px 0;border-bottom:1px solid var(--color-border);break-inside:avoid}
.style .sample{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.style .spec{font-size:12px;color:var(--color-muted-foreground);display:flex;flex-direction:column;gap:2px}

.space{display:grid;grid-template-columns:72px 56px 1fr;gap:12px;align-items:center;padding:6px 0;font-size:13px}
.space i{display:block;height:16px;border-radius:4px;background:var(--color-accent)}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.grid5{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}
.radius{aspect-ratio:1;background:var(--color-accent-subtle);border:2px solid var(--color-accent);border-right:0;border-bottom:0}
.shadow{aspect-ratio:4/3;border-radius:var(--radius-md);background:var(--color-background)}
.shadowbed{background:var(--color-surface);border-radius:var(--radius-lg);padding:32px}
.icons{display:grid;grid-template-columns:repeat(8,1fr);gap:8px}
.icons span{aspect-ratio:1;border-radius:var(--radius-md);background:var(--color-surface);display:flex;align-items:center;justify-content:center}
.icons img{width:28px;height:28px}

.modes{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mode{border-radius:var(--radius-lg);background:var(--color-background);color:var(--color-foreground);padding:24px;box-shadow:inset 0 0 0 1px var(--color-border);display:flex;flex-direction:column;gap:16px}
.card{background:var(--card-background, var(--color-background));border:1px solid var(--card-border);border-radius:var(--card-radius);padding:var(--card-padding);display:flex;flex-direction:column;gap:var(--card-gap);box-shadow:var(--card-shadow)}
.btn{display:inline-flex;align-items:center;gap:var(--button-gap);padding:var(--button-padding-y) var(--button-padding-x);border-radius:var(--button-radius);background:var(--button-background);color:var(--button-foreground);font:500 14px/20px var(--font-family-body);border:0}
.btn.secondary{background:transparent;color:var(--color-foreground);box-shadow:inset 0 0 0 1px var(--color-border)}
.field{padding:var(--input-padding-y) var(--input-padding-x);border-radius:var(--input-radius);border:1px solid var(--input-border);font-size:14px;color:var(--color-muted-foreground)}
.badge{display:inline-flex;padding:2px 8px;border-radius:var(--radius-full);font-size:12px;line-height:18px}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.pass{color:var(--color-success-text);background:var(--color-success-subtle)}
.fail{color:var(--color-destructive-text);background:var(--color-destructive-subtle)}
footer{padding:40px 0 64px;border-top:1px solid var(--color-border);font-size:12px;color:var(--color-muted-foreground);display:flex;justify-content:space-between;gap:24px}

@media (max-width:720px){
  .page{padding:0 20px}.cover{padding:40px 20px;min-height:420px}
  .hero,.families,.modes{grid-template-columns:1fr}.toc,.grid4{grid-template-columns:1fr 1fr}.grid5{grid-template-columns:repeat(3,1fr)}
  .icons{grid-template-columns:repeat(4,1fr)}.style{grid-template-columns:1fr}
  .ramp{grid-template-columns:repeat(5,1fr)}.ramp .name{grid-column:1/-1}
}
@page{size:A4;margin:14mm}
@media print{
  body{font-size:12px}.page{padding:0;max-width:none}
  .cover{min-height:auto;height:262mm;break-after:page;margin:-14mm -14mm 0;padding:20mm}
  section{break-before:page;border-top:0;padding:0}
  .toc{break-after:avoid}
  a{color:inherit;text-decoration:none}
}`;

/** The guidelines as a standalone HTML file. */
export function toBrandGuidelines(system: DesignSystem): Omit<ExportFile, "format"> {
  const { config } = system;
  const tree = buildTokens(config);
  const r = resolveTree(tree);
  const dark = resolveTree(applyMode(tree, "dark"));
  const darkVars = toCssVariables(dark);
  const t = config.typography;
  const local = t.localFonts ?? [];
  // The fonts themselves, plus the Google stand-ins for any that aren't on Google Fonts.
  const families = [...new Set([t.headingFamily, t.bodyFamily, ...[t.headingFamily, t.bodyFamily].filter((f) => local.includes(f)).map((f) => t.fontStandIns?.[f]).filter((f): f is string => !!f)])];
  const icons = iconLibrary(config);
  const date = new Date(system.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const fontLinks = families
    .filter((f) => !local.includes(f))
    // The weight range works for variable fonts; static ones (one or two weights) reject it,
    // so a plain request follows as the fallback. A failed stylesheet is simply ignored.
    .map((f) => {
      const name = encodeURIComponent(f).replace(/%20/g, "+");
      return `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${name}:ital,wght@0,100..900;1,100..900&amp;display=swap">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${name}&amp;display=swap">`;
    })
    .join("\n");

  const sections: Array<[id: string, label: string, html: string]> = [];
  const head = (eyebrow: string, h: string, lead: string) =>
    `<div class="head"><span class="eyebrow">${eyebrow}</span><h2 class="text-h2">${h}</h2><p class="lead text-body-md">${lead}</p></div>`;

  /* Colour */
  const scaleNames = ["accent", "neutral", ...STATE_NAMES];
  const ramps = scaleNames
    .map((name) => {
      const chips = RAMP_STEPS.map((step) => {
        const h = hexOf(r.get(`primitive.color.${name}.${step}`));
        if (!h) return `<div class="chip gone" title="Removed"><span class="muted">${step}</span></div>`;
        return `<div class="chip" style="background:${h};color:${ink(h)}"><span>${step}</span><span class="mono" style="font-size:10px">${h}</span></div>`;
      }).join("");
      return `<div class="ramp"><span class="name">${title(name)}</span>${chips}</div>`;
    })
    .join("");
  const roleRows = [...r.values()]
    .filter((tok) => tok.path.startsWith("semantic.color."))
    .map((tok) => {
      const role = tok.path.slice("semantic.color.".length);
      const lightHex = hexOf(tok);
      const darkHex = hexOf(dark.get(tok.path));
      return `<tr><td><span class="dot" style="background:${lightHex}"></span> <span class="dot" style="background:${darkHex}"></span></td><td>${role}</td><td class="mono">${lightHex}</td><td class="mono">${darkHex}</td><td class="muted">${ROLE_USAGE[role] ?? ""}</td><td class="mono muted">${cssVarName(tok.path)}</td></tr>`;
    })
    .join("");
  const pairs = contrastReport(r)
    .map((c) => {
      const fg = hexOf(r.get(`semantic.color.${c.foreground}`));
      const bg = hexOf(r.get(`semantic.color.${c.background}`));
      return `<tr><td><span style="display:inline-flex;padding:4px 10px;border-radius:6px;background:${bg};color:${fg};box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)">Aa</span></td><td>${c.foreground} on ${c.background}</td><td class="mono">${c.ratio.toFixed(2)}:1</td><td><span class="badge ${c.passes ? "pass" : "fail"}">${c.passes ? "Passes AA" : "Below AA"}</span></td></tr>`;
    })
    .join("");
  const accentHex = hexOf(r.get("semantic.color.accent"));
  sections.push([
    "colour",
    "Colour",
    `${head("01", "Colour", "One accent carries every action. A tinted neutral does the quiet work, and four state colours speak for status. Always build with the roles, not the raw steps.")}
    <div class="hero">
      <div class="tile" style="background:var(--color-accent);color:var(--color-accent-foreground)"><span>Accent</span><div><b>Aa</b><div class="mono" style="margin-top:8px">${accentHex}</div></div></div>
      <div class="tile" style="background:var(--color-foreground);color:var(--color-background)"><span>Foreground</span><span class="mono">${hexOf(r.get("semantic.color.foreground"))}</span></div>
      <div class="tile" style="background:var(--color-background);color:var(--color-foreground)"><span>Background</span><span class="mono">${hexOf(r.get("semantic.color.background"))}</span></div>
    </div>
    <h3 class="sub">Scales</h3>${ramps}
    <h3 class="sub">Roles</h3>
    <table><thead><tr><th>Light · Dark</th><th>Role</th><th>Light</th><th>Dark</th><th>Use for</th><th>Variable</th></tr></thead><tbody>${roleRows}</tbody></table>
    <h3 class="sub">Accessibility</h3>
    <p class="muted text-body-sm" style="margin-bottom:12px">Text pairs checked against WCAG AA (4.5:1). Status always pairs a word with its colour, never colour alone.</p>
    <table><tbody>${pairs}</tbody></table>`,
  ]);

  /* Typography */
  const familyCard = (role: string, family: string, varName: string) =>
    `<div class="family"><span class="eyebrow">${role}</span><span class="aa" style="font-family:var(${varName})">Aa</span><div><div class="text-h5" style="font-family:var(${varName})">${esc(family)}</div><div class="muted text-body-sm">${local.includes(family) ? "Self-hosted font (not on Google Fonts)" : "Google Fonts"}</div></div><div style="font-family:var(${varName});font-size:18px;line-height:1.5;word-break:break-all">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 &amp;@?!</div></div>`;
  const styleRows = [...r.values()]
    .filter((tok) => tok.type === "typography")
    .map((tok) => {
      const key = tok.path.split(".").pop()!;
      const val = tok.value as TypeValue;
      const size = val.fontSize.value;
      const line = Math.round(size * val.lineHeight * 10) / 10;
      const sample = key.startsWith("h") ? (["h1", "h2"].includes(key) ? "Calm by design" : "The quick brown fox jumps over the lazy dog") : "Good systems are boring on purpose; every surprise is a decision someone forgot to write down.";
      return `<div class="style"><div class="sample ${cssVarName(tok.path).slice(2)}">${sample}</div><div class="spec"><span style="color:var(--color-foreground)">${figmaStyleName(key)}</span><span>${size}/${line}px · ${val.fontWeight}${val.fontStyle === "italic" ? " italic" : ""} · ${val.letterSpacing.value}px</span><span class="mono">.${cssVarName(tok.path).slice(2)}</span></div></div>`;
    })
    .join("");
  sections.push([
    "type",
    "Typography",
    `${head("02", "Typography", `${esc(t.headingFamily)} for headings${t.headingFamily === t.bodyFamily ? " and body" : `, ${esc(t.bodyFamily)} for body`}. Sizes follow a ${t.scaleRatio} scale from a ${t.baseSize}px base, and line heights sit on the ${config.spacing.base}px grid.`)}
    <div class="families">${familyCard("Headings", t.headingFamily, "--font-family-heading")}${familyCard("Body", t.bodyFamily, "--font-family-body")}</div>
    <h3 class="sub">Text styles</h3>${styleRows}`,
  ]);

  /* Spacing & radius */
  const spaceRows = [...r.values()]
    .filter((tok) => tok.path.startsWith("semantic.spacing."))
    .map((tok) => `<div class="space"><span>${tok.path.split(".").pop()}</span><span class="mono muted">${pxOf(tok)}px</span><i style="width:${pxOf(tok)}px"></i></div>`)
    .join("");
  const radiusUse: Record<string, string> = { sm: "Chips, tooltips, checkboxes", md: "Fields, buttons, cards", lg: "Modals, large surfaces", full: "Pills, badges, avatars" };
  const radii = ["sm", "md", "lg", "full"]
    .map((k) => {
      const value = pxOf(r.get(`primitive.radius.${k}`));
      return `<div style="display:flex;flex-direction:column;gap:8px"><div class="radius" style="border-top-left-radius:${Math.min(value, 120)}px"></div><span>radius-${k} <span class="mono muted">${k === "full" ? "full" : `${value}px`}</span></span><span class="muted text-body-sm">${radiusUse[k]}</span></div>`;
    })
    .join("");
  sections.push([
    "space",
    "Spacing & radius",
    `${head("03", "Spacing &amp; radius", `Every gap is a step of the ${config.spacing.base}px base unit. Nested corners stay concentric: an inner radius is the outer radius minus the padding between them.`)}
    ${spaceRows}
    <h3 class="sub">Radius</h3><div class="grid4">${radii}</div>`,
  ]);

  /* Shadows */
  const steps = SHADOW_STEPS.map((s) => `<div style="display:flex;flex-direction:column;gap:8px"><div class="shadow" style="box-shadow:${v(`primitive.shadow.${s}`)}"></div><span class="mono muted">shadow-${s}</span></div>`).join("");
  const roles = Object.entries(SHADOW_ROLES)
    .map(([role, step]) => `<tr><td>${title(role)}</td><td class="mono">shadow-${step}</td><td class="mono muted">--shadow-${role}</td></tr>`)
    .join("");
  sections.push([
    "shadows",
    "Shadows",
    `${head("04", "Shadows", `A ${config.shadow?.style ?? "soft"} elevation scale, tinted with the darkest neutral so it belongs to the palette. Use the role, not the step.`)}
    <div class="shadowbed"><div class="grid5">${steps}</div></div>
    <h3 class="sub">Roles</h3><table><tbody>${roles}</tbody></table>`,
  ]);

  /* Icons */
  const fg = hexOf(r.get("semantic.color.foreground"));
  const iconCells = ICON_NAMES.filter((n) => !["circle", "slash", "minus", "chevron-left"].includes(n))
    .slice(0, 16)
    .map((n) => `<span title="${n}"><img src="${iconUrl(icons.id, n, fg)}" alt="${n}" loading="lazy"></span>`)
    .join("");
  sections.push([
    "icons",
    "Icons",
    `${head("05", "Icons", `<a href="${icons.url}" style="color:inherit">${icons.name}</a>, ${icons.license} licence. Use this one set everywhere and let icons take the text colour.`)}
    <div class="icons">${iconCells}</div>`,
  ]);

  /* Dark mode & components */
  const sample = (label: string) => `<div class="mode${label === "Dark" ? " dark" : ""}">
      <span class="eyebrow">${label}</span>
      <div class="card">
        <div class="row" style="justify-content:space-between"><span class="text-h5">Project update</span><span class="badge" style="background:var(--color-success-subtle);color:var(--color-success-text)">On track</span></div>
        <p class="text-body-sm" style="color:var(--color-muted-foreground)">Three tasks moved forward this week. Review the latest designs before Friday.</p>
        <div class="field">you@studio.com</div>
        <div class="row"><button class="btn">Approve</button><button class="btn secondary">Later</button></div>
      </div>
    </div>`;
  const changed = Object.keys(darkVars).filter((k) => k.startsWith("--color-") && darkVars[k] !== toCssVariables(r)[k]).length;
  sections.push([
    "components",
    "Components & dark mode",
    `${head("06", "Components &amp; dark mode", `Buttons, fields and cards are built only from the tokens above. Dark mode swaps ${changed} colour roles and nothing else, so anything built with roles works in both.`)}
    <div class="modes">${sample("Light")}${sample("Dark")}</div>
    <h3 class="sub">Component tokens</h3>
    <table><tbody>
      <tr><td>Button</td><td class="muted">padding ${pxOf(r.get("component.button.padding-y"))} × ${pxOf(r.get("component.button.padding-x"))}px · radius ${pxOf(r.get("component.button.radius"))}px</td><td class="mono muted">--button-*</td></tr>
      <tr><td>Input</td><td class="muted">padding ${pxOf(r.get("component.input.padding-y"))} × ${pxOf(r.get("component.input.padding-x"))}px · radius ${pxOf(r.get("component.input.radius"))}px</td><td class="mono muted">--input-*</td></tr>
      <tr><td>Card</td><td class="muted">padding ${pxOf(r.get("component.card.padding"))}px · radius ${pxOf(r.get("component.card.radius"))}px · inner radius ${pxOf(r.get("component.card.inner-radius"))}px</td><td class="mono muted">--card-*</td></tr>
      <tr><td>Modal</td><td class="muted">padding ${pxOf(r.get("component.modal.padding"))}px · radius ${pxOf(r.get("component.modal.radius"))}px</td><td class="mono muted">--modal-*</td></tr>
    </tbody></table>`,
  ]);

  const toc = sections.map(([id, label], i) => `<a href="#${id}"><span>${String(i + 1).padStart(2, "0")}</span>${label}</a>`).join("");
  const a = (step: number) => hexOf(r.get(`primitive.color.accent.${step}`)) || accentHex;
  const html = `<!doctype html>
<html lang="en" class="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(system.name)} · Brand guidelines</title>
<meta name="generator" content="TokenCraft">
${fontLinks}
<style>
${toCSS(system).content.replace(/<\//g, "<\\/")}
${PAGE_CSS}
</style>
</head>
<body>
<header class="cover">
  <span class="blob" style="width:520px;height:520px;right:-120px;top:-200px;background:${a(400)};opacity:.55"></span>
  <span class="blob" style="width:300px;height:300px;right:180px;bottom:-160px;background:${a(700)};opacity:.5"></span>
  <div class="inner">
    <span class="eyebrow" style="color:inherit;opacity:.8">Brand guidelines</span>
    <h1 class="text-h1" style="color:inherit;font-size:clamp(40px,7vw,72px);line-height:1.05">${esc(system.name)}</h1>
    <div class="meta"><span>Updated ${date}</span><span>Design system v${system.schemaVersion}</span></div>
  </div>
</header>
<main class="page">
  <nav class="toc" aria-label="Contents">${toc}</nav>
  ${sections.map(([id, , body]) => `<section id="${id}">${body}</section>`).join("\n  ")}
  <footer><span>${esc(system.name)} · Brand guidelines · ${date}</span><span>Made with TokenCraft</span></footer>
</main>
</body>
</html>
`;
  return { filename: `${slugify(system.name)}-brand-guidelines.html`, mime: "text/html", content: html };
}

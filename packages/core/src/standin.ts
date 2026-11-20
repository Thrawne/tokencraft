/**
 * Stand-in fonts: when a brand uses a font that isn't on Google Fonts (Nike Futura ND,
 * Amazon Ember…), we still show something close to it. The brand font stays first in the
 * font stack, so anyone who has it installed sees the real thing; everyone else sees the
 * stand-in instead of the browser's default.
 */

export type FontGeneric = "sans" | "serif" | "mono";

/** Known commercial families (and their look-alikes) → the closest Google Font. First match wins. */
const KNOWN: Array<[RegExp, string]> = [
  [/futura/i, "Jost"],
  [/avenir/i, "Nunito Sans"],
  [/gotham/i, "Montserrat"],
  [/proxima/i, "Montserrat"],
  [/brandon/i, "Josefin Sans"],
  [/gill sans/i, "Lato"],
  [/frutiger|myriad/i, "Source Sans 3"],
  [/circular|cereal|gt walsheim|walsheim|sohne|söhne/i, "DM Sans"],
  [/graphik|aktiv|neue haas|helvetica|akzidenz|sf pro|san francisco|-apple-system/i, "Inter"],
  [/univers|din\b|d-din|din next|din pro/i, "Barlow"],
  [/gt america|calibre|apercu|maison neue|founders grotesk/i, "Inter"],
  [/ember|segoe|open sans|frutiger/i, "Open Sans"],
  [/eina|euclid|sofia pro|gilroy|campton|tt commons|tt norms/i, "Plus Jakarta Sans"],
  [/garamond/i, "EB Garamond"],
  [/caslon/i, "Libre Caslon Text"],
  [/baskerville/i, "Libre Baskerville"],
  [/didot|bodoni/i, "Bodoni Moda"],
  [/tiempos|publico|lyon|charter|georgia/i, "Source Serif 4"],
  [/canela|ogg|gt sectra|editorial new|recoleta/i, "Fraunces"],
  [/times/i, "Tinos"],
  [/rockwell|clarendon|slab/i, "Roboto Slab"],
  [/condensed|compressed|narrow/i, "Roboto Condensed"],
  [/rounded/i, "Nunito"],
  [/mono|code|courier|consolas|menlo/i, "JetBrains Mono"],
];

/** Stand-ins that are serif or monospace faces, so the stack ends with the right generic. */
const SERIF = new Set(["EB Garamond", "Libre Caslon Text", "Libre Baskerville", "Bodoni Moda", "Source Serif 4", "Fraunces", "Tinos", "Roboto Slab"]);
const MONO = new Set(["JetBrains Mono"]);

/**
 * The closest Google Font to a family that isn't on Google Fonts. `generic` is what the
 * site's own stack fell back to (serif, sans-serif, monospace), used when the name says
 * nothing about the shape.
 */
export function standInFor(family: string, generic: FontGeneric = "sans"): string {
  for (const [re, google] of KNOWN) if (re.test(family)) return google;
  if (/serif/i.test(family) && !/sans/i.test(family)) return "Source Serif 4";
  if (generic === "serif") return "Source Serif 4";
  if (generic === "mono") return "JetBrains Mono";
  return "Inter";
}

/** The CSS generic to end a stack with, from the stand-in's shape. */
export function genericFor(standIn: string | undefined): "sans-serif" | "serif" | "monospace" {
  if (standIn && SERIF.has(standIn)) return "serif";
  if (standIn && MONO.has(standIn)) return "monospace";
  return "sans-serif";
}

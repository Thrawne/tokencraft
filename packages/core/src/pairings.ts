/**
 * Vetted heading/body font pairings (all Google Fonts). Randomize and the Type tab's
 * suggestions draw only from this list, so a bad pairing can't come out of them.
 *
 * Every pair follows docs/font-pairing.md:
 *  1. Clear contrast in classification (serif heading over sans body, or a display
 *     face over a quiet text face), OR one versatile family / superfamily for both.
 *  2. Similar x-heights, so mixed lines sit evenly.
 *  3. The body face is built for running text and has at least four weights.
 *  4. Never two display faces; never two near-identical faces (Inter + Roboto).
 */

export type PairingMood = "neutral" | "editorial" | "friendly" | "technical" | "elegant" | "bold";

export interface FontPairing {
  heading: string;
  body: string;
  mood: PairingMood;
  /** One line on why it works. */
  note: string;
}

export const FONT_PAIRINGS: readonly FontPairing[] = [
  // Neutral: product UI, one versatile family or two quiet sans faces
  { heading: "Inter", body: "Inter", mood: "neutral", note: "One workhorse family; hierarchy comes from weight and size." },
  { heading: "Geist", body: "Geist", mood: "neutral", note: "Crisp, modern grotesque that holds up at every size." },
  { heading: "Plus Jakarta Sans", body: "Plus Jakarta Sans", mood: "neutral", note: "Slightly warmer single family with open forms." },
  { heading: "DM Sans", body: "DM Sans", mood: "neutral", note: "Low-contrast geometric that stays readable small." },
  { heading: "IBM Plex Sans", body: "IBM Plex Sans", mood: "neutral", note: "Engineered grotesque with a distinct, sturdy voice." },
  { heading: "Figtree", body: "Figtree", mood: "neutral", note: "Clean geometric with friendly curves." },
  { heading: "Onest", body: "Onest", mood: "neutral", note: "Calm grotesque tuned for interfaces." },
  { heading: "Manrope", body: "Inter", mood: "neutral", note: "Manrope's wider display shapes over Inter's dense text." },
  { heading: "Instrument Sans", body: "Instrument Sans", mood: "neutral", note: "Compact, precise sans with a slight edge." },

  // Editorial: serif headings over sans body text
  { heading: "Fraunces", body: "Inter", mood: "editorial", note: "Soft, characterful serif against a neutral sans." },
  { heading: "Instrument Serif", body: "Geist", mood: "editorial", note: "Condensed display serif with a sharp modern sans." },
  { heading: "Instrument Serif", body: "Instrument Sans", mood: "editorial", note: "Sibling families designed to sit together." },
  { heading: "Playfair Display", body: "Source Sans 3", mood: "editorial", note: "High-contrast display serif over a humanist sans." },
  { heading: "DM Serif Display", body: "DM Sans", mood: "editorial", note: "Designed as a set; shared proportions." },
  { heading: "Newsreader", body: "Inter", mood: "editorial", note: "Newspaper serif with a clean UI sans." },
  { heading: "Lora", body: "Source Sans 3", mood: "editorial", note: "Calligraphic serif with a calm humanist body." },
  { heading: "Libre Baskerville", body: "Source Sans 3", mood: "editorial", note: "Bookish transitional serif, airy sans text." },
  { heading: "Merriweather", body: "Open Sans", mood: "editorial", note: "Sturdy screen serif over a friendly humanist sans." },
  { heading: "Source Serif 4", body: "Source Sans 3", mood: "editorial", note: "Superfamily: matched metrics, different textures." },
  { heading: "IBM Plex Serif", body: "IBM Plex Sans", mood: "editorial", note: "Superfamily with a technical, editorial tone." },
  { heading: "Montserrat", body: "Merriweather", mood: "editorial", note: "Reversed: geometric headings over a reading serif." },

  // Elegant: refined serifs
  { heading: "Cormorant Garamond", body: "Proza Libre", mood: "elegant", note: "Delicate Garamond display with a warm sans." },
  { heading: "Crimson Pro", body: "Work Sans", mood: "elegant", note: "Old-style serif with a clean grotesque." },
  { heading: "Spectral", body: "Karla", mood: "elegant", note: "Screen-first serif with a quirky grotesque." },
  { heading: "EB Garamond", body: "EB Garamond", mood: "elegant", note: "Classic book face; for reading-led products." },

  // Technical: grotesques and monos
  { heading: "Space Grotesk", body: "IBM Plex Sans", mood: "technical", note: "Quirky grotesque headings, engineered body." },
  { heading: "Space Grotesk", body: "Inter", mood: "technical", note: "Distinct headings over the most neutral body." },
  { heading: "JetBrains Mono", body: "Inter", mood: "technical", note: "Mono headings signal a developer product." },
  { heading: "Space Mono", body: "Work Sans", mood: "technical", note: "Retro mono display with a plain grotesque." },
  { heading: "Sora", body: "Inter", mood: "technical", note: "Wide geometric headings, compact text." },
  { heading: "Chakra Petch", body: "Inter", mood: "technical", note: "Squared techno display, neutral body." },
  { heading: "IBM Plex Mono", body: "IBM Plex Sans", mood: "technical", note: "Superfamily mono for a tooling feel." },

  // Friendly: rounded and geometric
  { heading: "Nunito", body: "Nunito", mood: "friendly", note: "Rounded terminals, soft and approachable." },
  { heading: "Poppins", body: "Inter", mood: "friendly", note: "Geometric headings, more economical body." },
  { heading: "Outfit", body: "Inter", mood: "friendly", note: "Clean geometric display, neutral text." },
  { heading: "Fredoka", body: "Nunito", mood: "friendly", note: "Playful rounded headings, matching rounded body." },
  { heading: "Rubik", body: "Karla", mood: "friendly", note: "Slightly rounded headings, lively grotesque body." },
  { heading: "Lexend", body: "Lexend", mood: "friendly", note: "Built for readability; wide and even." },

  // Bold: strong display faces over quiet text
  { heading: "Bricolage Grotesque", body: "Inter", mood: "bold", note: "Expressive grotesque headings, quiet body." },
  { heading: "Syne", body: "Inter", mood: "bold", note: "Wide, art-school display with a neutral body." },
  { heading: "Archivo Black", body: "Archivo", mood: "bold", note: "Heavy display cut of the body's own family." },
  { heading: "Bebas Neue", body: "Source Sans 3", mood: "bold", note: "All-caps condensed display, humanist text." },
  { heading: "Oswald", body: "Open Sans", mood: "bold", note: "Condensed gothic headings, open body." },
  { heading: "Unbounded", body: "Inter", mood: "bold", note: "Wide rounded display for loud headings." },
];

const norm = (f: string) => f.trim().toLowerCase();

/** The vetted pairing for this exact heading + body, if any. */
export function findPairing(heading: string, body: string): FontPairing | undefined {
  return FONT_PAIRINGS.find((p) => norm(p.heading) === norm(heading) && norm(p.body) === norm(body));
}

/** Vetted body faces for a heading font. */
export function bodiesFor(heading: string): FontPairing[] {
  return FONT_PAIRINGS.filter((p) => norm(p.heading) === norm(heading));
}

/** Vetted heading faces for a body font. */
export function headingsFor(body: string): FontPairing[] {
  return FONT_PAIRINGS.filter((p) => norm(p.body) === norm(body));
}

/** Body faces that appear in the list — all built for running text. */
export const VETTED_BODIES: readonly string[] = [...new Set(FONT_PAIRINGS.map((p) => p.body))];

/**
 * Pick fonts for Randomize, respecting what's locked:
 * - nothing locked: any vetted pair;
 * - heading locked: a body vetted for that heading, else a vetted body face;
 * - body locked: a heading vetted for that body, else keep a pair whose body matches in mood.
 */
export function pickPairing(
  rand: () => number,
  current: { heading: string; body: string },
  locked: { heading: boolean; body: boolean },
): { heading: string; body: string } {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!;
  if (locked.heading && locked.body) return current;
  if (locked.heading) {
    const options = bodiesFor(current.heading);
    return { heading: current.heading, body: options.length ? pick(options).body : pick(VETTED_BODIES) };
  }
  if (locked.body) {
    const options = headingsFor(current.body);
    // A body outside the list keeps its own family for headings: always a safe pair.
    return { heading: options.length ? pick(options).heading : current.body, body: current.body };
  }
  const p = pick(FONT_PAIRINGS);
  return { heading: p.heading, body: p.body };
}

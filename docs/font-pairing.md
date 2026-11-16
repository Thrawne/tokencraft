# Font pairing — rules and the vetted list

TokenCraft never pairs fonts at random. **Randomize** and the **Type tab's suggestions** draw only from the vetted list in `packages/core/src/pairings.ts` (44 pairs, all Google Fonts). Every pair was checked against Google's catalogue, and every body face has at least four weights.

## The rules a pair must meet

1. **Contrast, or one family.** The heading and body differ clearly in classification: a serif heading over a sans body, or a display face over a quiet text face. Otherwise, use one versatile family (or superfamily) for both, with hierarchy from weight and size.
2. **Similar x-heights.** Mixed lines sit evenly, and inline heading/body text doesn't jump.
3. **The body is a text face.** It is built for running text at 14–18px, with at least four weights (regular, medium, semibold, bold).
4. **Never two display faces.** One voice gets to shout.
5. **Never near-twins.** Two faces that look alike but differ in detail (Inter + Roboto, Montserrat + Poppins) read as a mistake. Pick one.
6. **Moods stay coherent.** Each pair has a single mood: neutral, editorial, friendly, technical, elegant or bold.

## How the locks use the list

| Locked | What Randomize does |
|---|---|
| Nothing | Picks any vetted pair |
| Heading font | Keeps the heading, picks a body vetted for it (or a vetted body face if the heading isn't in the list) |
| Body font | Keeps the body, picks a heading vetted for it (or reuses the body family for headings) |
| Both | Leaves the fonts alone |

## Adding a pair

Add it to `FONT_PAIRINGS` with a mood and a one-line note on why it works. Then run the core tests, which check for duplicates and that Randomize only produces vetted pairs. Also re-run the Google Fonts check, so a name that isn't on Google Fonts never ships.

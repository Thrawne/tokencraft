# TokenCraft app UI — style brief

Source: Figma "TokenCraft" file, section *"Use this design as a taste reference for how tokencraft would feel"* (node 11:3149). Values were measured from the "Review your brand profile" dialog. This covers **fundamentals only, not layout**. It styles TokenCraft's own interface (the builder), not the systems users create.

**Feel:** quiet, monochrome, near-white paper with one ink colour. Hierarchy comes from ink opacity and weight, not from colour. Hairline borders, soft layered shadows and tight tracking. The only colour is a soft pink/violet glow on the focal prompt.

## Type — Geist (variable)
Medium (500) is the default weight, even for body copy and controls. Regular (400) is used only for long descriptive sentences. Tracking is always slightly negative.

| Role | Size / line-height | Weight | Tracking | Ink |
|---|---|---|---|---|
| Page title | 28 / 36 | 500 | −0.032em (−0.9px) | ink |
| Lead / subtitle | 16 / 22 | 400 | −0.008em | ink 64% |
| Field label | 16 / 16 | 500 | −0.008em | ink |
| Body / control text | 14 / 20 | 500 | −0.008em | ink |
| Helper / chip text | 13 / 18 | 500 | −0.005em | ink 50% (helper), 64% (chip) |

## Colour — one ink and opacity steps
- `ink` **#171717** · `paper` **#fdfdfd** (surfaces and dialogs; never pure white)
- Ink opacities do all the work:

| Opacity | Use |
|---|---|
| 100% | text |
| 64% | secondary text |
| 50% | tertiary text / placeholders |
| 12% | input border |
| 10% | dashed "Add" border |
| 8% | hairline / dialog ring |
| 5% | section dividers |
| 3% | chip fill |
- Accent: none in the chrome. The focal input gets a blurred pink → violet glow. Data dots (blue / orange / green) are reserved for charts and status.

## Radius
| Element | Radius |
|---|---|
| Dialog / large surface | 20 |
| Button, text area | 12 |
| Text input | 10 |
| Chip / small button | 8 |

## Spacing (4pt grid)
- Content column max-width 720, side padding 16
- Section padding 40 vertical. Field rows: 16 vertical padding, 12 gap between label block and control, 4 gap between label and helper
- Control height 36, horizontal padding 12. Chips 27–30 high, padding 6/5, gap 6 between chips
- Footer bar: 16 padding, with a 5% divider on top

## Effects
- **Dialog:** `0 4px 6px -4px rgba(23,23,23,.10), 0 10px 15px -3px rgba(23,23,23,.08), 0 0 0 1px rgba(23,23,23,.08)`. The 1px ring stands in for a border.
- **Primary button** (ink fill, paper text): `0 0 0 1px #171717, 0 1px 3px rgba(23,23,23,.08)` plus an inner top highlight `inset 0 -1px 0 rgba(253,253,253,.12)`
- **Chips:** 0.5px hairline border at 8% with a 0.5px divider before the ✕
- **"Add" affordance:** 1px dashed border at 10%, text at 50%
- **Skeletons** (faux UI): ink at 3–5% fill, fully rounded bars, with a fade mask at the canvas bottom

## Applying it
In batch 3, these values become the builder chrome's own token set: `--tc-ink`, `--tc-paper`, `--tc-ink-64`… and `--tc-radius-dialog` etc. They live in `apps/web` and stay separate from the user-system tokens that drive the preview canvas.

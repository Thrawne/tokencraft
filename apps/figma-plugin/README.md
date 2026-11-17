# TokenCraft for Figma

Imports a TokenCraft system into the open Figma file as variables and text styles.

- **Collections:** `<System> · Primitives`, `· Semantic`, `· Components`. Semantic and component variables are aliases of the primitives, the same as in the export.
- **Text styles:** one per typography token, named `<System>/h1` etc., bound to the font family, size and weight variables.
- **Dev Mode:** each variable shows its CSS variable, e.g. `var(--color-accent-500)`.
- **Re-import:** importing the same system again (matched by its id, not its name) updates values in place, adds new tokens and removes deleted ones. Anything already using the variables or styles stays linked.

## Install (once)

1. Open the **Figma desktop app**. Development plugins don't run in the browser.
2. Go to **Plugins → Development → Import plugin from manifest…** and pick `apps/figma-plugin/manifest.json`.
3. Run it from **Plugins → Development → TokenCraft**.

## Use

1. In TokenCraft, open **Export → Design tokens (JSON)** and download the `.tokens.json` file.
2. In the plugin, drop the file or paste its contents, then choose **Import into this file**.

If a font isn't installed on your machine, the plugin uses Inter for those text styles and lists the missing families. Install them and import again.

## Test

```bash
npm test --workspace=apps/figma-plugin
```

The tests run `code.js` against an in-memory mock of the Figma API, using `test/fixture.tokens.json`, a real TokenCraft export.

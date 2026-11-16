import { cacheLife } from "next/cache";

export interface FontFamily {
  family: string;
  category: string;
  /** Available static weights, or [min, max] of the wght axis for variable fonts. */
  weights: number[];
  variable: boolean;
  italic: boolean;
}

interface RawFamily {
  family: string;
  category: string;
  fonts: Record<string, unknown>;
  axes: Array<{ tag: string; min: number; max: number }>;
  popularity: number;
}

/** Full Google Fonts catalogue, most popular first. Cached for a day. */
export async function getGoogleFonts(): Promise<FontFamily[]> {
  "use cache";
  cacheLife("days");
  const res = await fetch("https://fonts.google.com/metadata/fonts");
  if (!res.ok) throw new Error(`Google Fonts metadata: ${res.status}`);
  const text = (await res.text()).replace(/^\)\]\}'/, "");
  const data = JSON.parse(text) as { familyMetadataList: RawFamily[] };
  return data.familyMetadataList
    .sort((a, b) => a.popularity - b.popularity)
    .map((f) => {
      const wght = f.axes.find((a) => a.tag === "wght");
      const keys = Object.keys(f.fonts);
      return {
        family: f.family,
        category: f.category,
        variable: Boolean(wght),
        weights: wght
          ? [wght.min, wght.max]
          : [...new Set(keys.map((k) => parseInt(k, 10)))].sort((a, b) => a - b),
        italic: keys.some((k) => k.endsWith("i")),
      };
    });
}

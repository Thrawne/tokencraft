import { defaultConfig, RADIUS_PRESETS, SCALE_RATIOS, SPACING_PRESETS, type IconLibraryId, type SystemConfig } from "./config";

/**
 * Starter presets ("moods"): a coherent starting point for a new system. Fonts come only
 * from vetted pairings (pairings.ts), so every preset is a pair the Type tab recognises.
 */
export interface StarterPreset {
  id: string;
  name: string;
  /** One line on who it's for. */
  blurb: string;
  config: SystemConfig;
}

interface Recipe {
  id: string;
  name: string;
  blurb: string;
  accent: string;
  neutralTint: number;
  fonts: [heading: string, body: string];
  radius: SystemConfig["radius"];
  spacing: keyof typeof SPACING_PRESETS;
  scale: keyof typeof SCALE_RATIOS;
  icons: IconLibraryId;
}

const RECIPES: Recipe[] = [
  { id: "calm", name: "Calm SaaS", blurb: "Quiet product UI", accent: "#5b5bd6", neutralTint: 0.3, fonts: ["Inter", "Inter"], radius: { ...RADIUS_PRESETS.default }, spacing: "4pt", scale: "Major third", icons: "lucide" },
  { id: "editorial", name: "Editorial", blurb: "Blogs and long reads", accent: "#b4532a", neutralTint: 0.15, fonts: ["Fraunces", "Inter"], radius: { ...RADIUS_PRESETS.sharp }, spacing: "4pt", scale: "Perfect fourth", icons: "phosphor" },
  { id: "playful", name: "Playful", blurb: "Apps with a smile", accent: "#f0567a", neutralTint: 0.4, fonts: ["Fredoka", "Nunito"], radius: { sm: 10, md: 16, lg: 24 }, spacing: "8pt", scale: "Major third", icons: "mingcute" },
  { id: "developer", name: "Developer", blurb: "Docs and dev tools", accent: "#0f9f6e", neutralTint: 0.05, fonts: ["JetBrains Mono", "Inter"], radius: { sm: 2, md: 4, lg: 6 }, spacing: "4pt", scale: "Major second", icons: "tabler" },
  { id: "corporate", name: "Trustworthy", blurb: "Finance, health, B2B", accent: "#1d4ed8", neutralTint: 0.2, fonts: ["IBM Plex Sans", "IBM Plex Sans"], radius: { sm: 3, md: 6, lg: 8 }, spacing: "8pt", scale: "Minor third", icons: "heroicons" },
  { id: "luxe", name: "Luxe", blurb: "Fashion and hospitality", accent: "#8a6a3b", neutralTint: 0.1, fonts: ["Cormorant Garamond", "Proza Libre"], radius: { sm: 0, md: 2, lg: 4 }, spacing: "8pt", scale: "Perfect fifth", icons: "phosphor" },
  { id: "bold", name: "Bold startup", blurb: "Loud launch pages", accent: "#e8462e", neutralTint: 0.25, fonts: ["Bricolage Grotesque", "Inter"], radius: { ...RADIUS_PRESETS.round }, spacing: "4pt", scale: "Perfect fourth", icons: "solar" },
  { id: "fresh", name: "Fresh fintech", blurb: "Light money apps", accent: "#0d9488", neutralTint: 0.35, fonts: ["Plus Jakarta Sans", "Plus Jakarta Sans"], radius: { sm: 6, md: 10, lg: 16 }, spacing: "4pt", scale: "Minor third", icons: "material" },
];

function fromRecipe(r: Recipe): StarterPreset {
  const config = defaultConfig();
  config.color.accent = r.accent;
  config.color.neutralTint = r.neutralTint;
  config.typography.headingFamily = r.fonts[0];
  config.typography.bodyFamily = r.fonts[1];
  config.typography.scaleRatio = SCALE_RATIOS[r.scale];
  config.radius = r.radius;
  config.spacing = { ...SPACING_PRESETS[r.spacing], add: [], remove: [] };
  config.icons = { library: r.icons };
  return { id: r.id, name: r.name, blurb: r.blurb, config };
}

export const STARTER_PRESETS: readonly StarterPreset[] = RECIPES.map(fromRecipe);

export function findPreset(id: string): StarterPreset | undefined {
  return STARTER_PRESETS.find((p) => p.id === id);
}

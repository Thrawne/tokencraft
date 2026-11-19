import { formatHex, clampChroma } from "culori";
import {
  ICON_LIBRARIES,
  RADIUS_PRESETS,
  SCALE_RATIOS,
  SPACING_PRESETS,
  type SystemConfig,
} from "./config";
import { pickPairing } from "./pairings";

/** Parts of a system the user can lock before hitting Randomize. */
export const LOCK_KEYS = ["accent", "states", "neutral", "spacing", "radius", "headingFont", "bodyFont", "typeScale", "icons", "shadows", "motion"] as const;
export type LockKey = (typeof LOCK_KEYS)[number];

/** Deterministic PRNG so a seed reproduces the same system. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(rand: () => number, list: readonly T[]): T => list[Math.floor(rand() * list.length)]!;
const between = (rand: () => number, min: number, max: number) => min + rand() * (max - min);

function randomColor(rand: () => number, hue?: number): string {
  const h = hue ?? rand() * 360;
  return formatHex(clampChroma({ mode: "oklch", l: between(rand, 0.5, 0.66), c: between(rand, 0.12, 0.2), h }, "oklch"));
}

/** Return a new config with every unlocked part randomized. Locked parts are copied as-is. */
export function randomizeConfig(
  config: SystemConfig,
  locks: Iterable<LockKey> = [],
  rand: () => number = Math.random,
): SystemConfig {
  const locked = new Set(locks);
  const next: SystemConfig = structuredClone(config);

  if (!locked.has("accent")) {
    next.color.accent = randomColor(rand);
    // Per-step overrides belonged to the old accent.
    for (const key of Object.keys(next.color.overrides)) {
      if (key.startsWith("accent.")) delete next.color.overrides[key];
    }
  }
  if (!locked.has("neutral")) next.color.neutralTint = Math.round(rand() * 100) / 100;
  if (!locked.has("states")) {
    // Keep each state in its recognisable hue family so meaning survives.
    next.color.states = {
      destructive: randomColor(rand, between(rand, 15, 30)),
      warning: formatHex(clampChroma({ mode: "oklch", l: 0.78, c: 0.16, h: between(rand, 65, 85) }, "oklch")),
      info: randomColor(rand, between(rand, 230, 255)),
      success: randomColor(rand, between(rand, 140, 160)),
    };
  }
  if (!locked.has("spacing")) {
    const preset = pick(rand, Object.values(SPACING_PRESETS));
    next.spacing = { ...preset, add: [], remove: [] };
  }
  if (!locked.has("radius")) next.radius = { ...pick(rand, Object.values(RADIUS_PRESETS)) };
  // Fonts only ever come from vetted pairings (see pairings.ts / docs/font-pairing.md).
  const fonts = pickPairing(
    rand,
    { heading: next.typography.headingFamily, body: next.typography.bodyFamily },
    { heading: locked.has("headingFont"), body: locked.has("bodyFont") },
  );
  next.typography.headingFamily = fonts.heading;
  next.typography.bodyFamily = fonts.body;
  if (!locked.has("typeScale")) {
    next.typography.scaleRatio = pick(rand, Object.values(SCALE_RATIOS).slice(1, 6));
    next.typography.overrides = {};
  }
  // Randomize only reaches into vetted Google pairings, so local fonts no longer apply.
  next.typography.localFonts = (next.typography.localFonts ?? []).filter(
    (f) =>
      f === next.typography.headingFamily ||
      f === next.typography.bodyFamily ||
      (next.brands ?? []).some((b) => b.typography.headingFamily === f || b.typography.bodyFamily === f),
  );
  if (!locked.has("icons")) next.icons = { library: pick(rand, ICON_LIBRARIES).id };
  if (!locked.has("shadows")) next.shadow = { style: pick(rand, ["subtle", "soft", "bold"] as const) };
  if (!locked.has("motion")) next.motion = { speed: pick(rand, ["snappy", "default", "relaxed"] as const), easing: pick(rand, ["crisp", "gentle"] as const) };
  return next;
}

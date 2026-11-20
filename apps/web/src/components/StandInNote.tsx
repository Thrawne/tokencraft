"use client";

import type { TypographyConfig } from "@tokencraft/core";
import { standInOf, useFontAvailable } from "@/lib/font-check";

/**
 * Under a font that isn't on Google Fonts: say whether this computer has it, and if not,
 * which Google Font is standing in for it.
 */
export function StandInNote({ typography, family }: { typography: Pick<TypographyConfig, "localFonts" | "fontStandIns">; family: string }) {
  const standIn = standInOf(typography, family);
  const here = useFontAvailable(family);
  if (!standIn || here === null) return null;
  return (
    <p className="text-[12px] leading-4 text-g-500">
      {here ? (
        <>
          <span className="text-g-900">{family}</span> is installed on this computer, so you see the real font. Anyone without it sees{" "}
          <span className="text-g-900">{standIn}</span>, the closest Google Font.
        </>
      ) : (
        <>
          <span className="text-g-900">{family}</span> isn’t on Google Fonts or this computer, so it’s shown in <span className="text-g-900">{standIn}</span>, the closest
          match. Install it, or upload its files, to see the real thing.
        </>
      )}
    </p>
  );
}

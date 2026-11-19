"use client";

import { exportSystem, figmaStyleName, type DesignSystem, type DimensionValue } from "@tokencraft/core";
import { Check, Download } from "lucide-react";
import { download } from "@/lib/download";
import { QuestionFill } from "./icons";
import { Body, Bullet, ExportSection, secondaryButton } from "./export-ui";
import { useState, type CSSProperties } from "react";
import { useSystem } from "@/lib/use-system";

interface TypeValue {
  fontFamily: string[] | string;
  fontSize: DimensionValue;
  fontWeight: number;
  lineHeight: number;
  letterSpacing?: DimensionValue;
  fontStyle?: string;
}

const WEIGHT: Record<number, string> = { 100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black" };

/**
 * Figma export: one file the TokenCraft plugin turns into variables *and* text styles
 * (bound to the font variables), ready to apply. Lists exactly which styles you'll get.
 */
export function FigmaPanel({ system }: { system: DesignSystem }) {
  const { resolved } = useSystem();
  const [done, setDone] = useState(false);
  const file = exportSystem(system, "dtcg", "strings");

  const styles = [...resolved.values()]
    .filter((t) => t.path.startsWith("semantic.typography.") && t.type === "typography")
    .map((t) => {
      const v = t.value as TypeValue;
      const family = Array.isArray(v.fontFamily) ? v.fontFamily[0]! : String(v.fontFamily).split(",")[0]!;
      const size = v.fontSize.value;
      const key = t.path.split(".").pop()!;
      return {
        key,
        name: figmaStyleName(key),
        family,
        size,
        line: Math.round(size * v.lineHeight * 10) / 10,
        weight: `${WEIGHT[Math.round(v.fontWeight / 100) * 100] ?? v.fontWeight}${v.fontStyle === "italic" ? " Italic" : ""}`,
        css: {
          fontFamily: `"${family}", var(--font-sans)`,
          fontWeight: v.fontWeight,
          fontStyle: v.fontStyle ?? "normal",
          fontSize: Math.min(size, 28),
          lineHeight: 1.2,
          letterSpacing: v.letterSpacing ? `${(v.letterSpacing.value / size) * Math.min(size, 28)}px` : undefined,
        } as CSSProperties,
      };
    });
  const variables = [...resolved.values()].filter((t) => !["typography", "shadow", "cubicBezier", "transition"].includes(t.type ?? "")).length;
  const brands = (system.config.brands ?? []).map((b) => b.name);
  const brandNote = brands.length ? ` Each brand (${brands.join(", ")}) becomes a mode beside them.` : "";
  const shadows = [...resolved.values()].filter((t) => t.type === "shadow" && !t.path.startsWith("component.")).length;

  return (
    <>
      <ExportSection
        title="Variables, text and shadow styles, ready to use"
        description={`The TokenCraft plugin creates ${variables} variables in three collections (Semantic gets Light and Dark modes), ${styles.length} text styles and ${shadows} shadow styles you can apply straight away. Text styles are bound to the font variables, and importing again updates everything in place.${brandNote}`}
        tight
      >
        {/* The text styles exactly as they'll appear in Figma's style picker. */}
        <div className="mt-1 flex flex-col rounded-[12px] bg-g-50 p-1">
        <span className="px-3 pb-1 pt-2 text-help text-g-500">Text styles in Figma · {system.name}/…</span>
        {styles.map((s) => (
          <div key={s.key} className="flex items-center justify-between gap-4 rounded-[8px] px-3 py-2 odd:bg-raised/60">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-ink" style={s.css}>
                {s.name.split("/").pop()}
              </span>
              <span className="truncate font-mono text-[11px] leading-4 text-g-500">{s.name}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap text-right text-help tabular-nums text-g-500">
              {s.family} {s.weight}
              <span className="text-g-300"> · </span>
              {s.size}/{s.line}
            </span>
          </div>
        ))}
      </div>
      </ExportSection>

      <div className="flex flex-col gap-6 py-4">
        <Bullet>
          <Body>Download the file ({file.filename}).</Body>
          <div className="pt-1">
            <button onClick={() => (download(file.filename, file.mime, file.content), setDone(true))} className={secondaryButton}>
              {done ? <Check size={16} className="text-pass" /> : <Download size={16} />} {done ? "Downloaded" : "Download file"}
            </button>
          </div>
        </Bullet>
        <Bullet>
          <Body>In the Figma desktop app, run Plugins → Development → TokenCraft, drop the file in and choose Import into this file.</Body>
        </Bullet>
        <Bullet>
          <Body>Apply any style from the text style picker. Fonts not installed on your computer fall back to Inter, and the plugin tells you which ones to install.</Body>
        </Bullet>
      </div>

      <aside className="mb-4 flex gap-3 rounded-[12px] bg-info-bg p-3">
        <QuestionFill size={16} className="mt-0.5 shrink-0 text-info-icon" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 text-[14px] leading-5 tracking-[-0.01em]">
          <h4 className="font-semibold tracking-[-0.03em] text-info-strong">First time? Add the plugin to Figma</h4>
          <p className="text-info">In the Figma desktop app: Plugins → Development → Import plugin from manifest…, then pick the file below. You only do this once.</p>
          <code className="w-fit rounded-[4px] bg-info-chip px-1 py-0.5 font-mono text-[13px] text-info">tokencraft/apps/figma-plugin/manifest.json</code>
          <p className="pt-2 text-info">Other plugins (Design Tokens Manager, Tokens Studio) can read the same file, but they create variables only, not text styles.</p>
        </div>
      </aside>
    </>
  );
}

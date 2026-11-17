"use client";

import { exportSystem, figmaStyleName, type DesignSystem, type DimensionValue } from "@tokencraft/core";
import { Check, Download } from "lucide-react";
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

function download(filename: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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
  const variables = [...resolved.values()].filter((t) => t.type !== "typography" && t.type !== "shadow").length;
  const shadows = [...resolved.values()].filter((t) => t.type === "shadow" && !t.path.startsWith("component.")).length;

  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto">
      <div className="flex flex-col gap-5 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-ui text-ink">Variables, text and shadow styles, ready to use</h3>
            <p className="text-help text-ink/64">
              The TokenCraft plugin creates {variables} variables in three collections (Semantic gets Light and Dark modes), {styles.length} text styles and{" "}
              {shadows} shadow styles you can apply straight away. Text styles are bound to the font variables, and importing again updates everything in place.
            </p>
          </div>
          <button
            onClick={() => (download(file.filename, file.mime, file.content), setDone(true))}
            className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-control bg-ink px-2.5 text-ui text-paper shadow-primary"
          >
            {done ? <Check size={14} /> : <Download size={14} />} {done ? "Downloaded" : "Download file"}
          </button>
        </div>

        {/* The text styles exactly as they'll appear in Figma's style picker. */}
        <div className="flex flex-col rounded-control bg-ink/[0.03] p-1">
          <span className="px-3 pb-1 pt-2 text-help text-ink/50">Text styles in Figma · {system.name}/…</span>
          {styles.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-4 rounded-[8px] px-3 py-2 odd:bg-paper/60">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-ink" style={s.css}>
                  {s.name.split("/").pop()}
                </span>
                <span className="truncate font-mono text-[11px] leading-4 text-ink/50">{s.name}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-right text-help tabular-nums text-ink/50">
                {s.family} {s.weight}
                <span className="text-ink/30"> · </span>
                {s.size}/{s.line}
              </span>
            </div>
          ))}
        </div>

        <ol className="flex flex-col gap-3 text-help text-ink/64">
          <li className="flex gap-3">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[12px] text-ink">1</span>
            <span>
              <span className="text-ink">Download the file</span> above ({file.filename}).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[12px] text-ink">2</span>
            <span>
              In the Figma desktop app, run <span className="text-ink">Plugins → Development → TokenCraft</span>, drop the file in and choose{" "}
              <span className="text-ink">Import into this file</span>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[12px] text-ink">3</span>
            <span>
              Apply any style from the text style picker. Fonts not installed on your computer fall back to Inter, and the plugin tells you which ones to install.
            </span>
          </li>
        </ol>

        <details className="rounded-control bg-ink/[0.03] px-3 py-2 text-help text-ink/64">
          <summary className="cursor-pointer text-ink">First time? Add the plugin to Figma</summary>
          <p className="mt-2">
            In the Figma desktop app: <span className="text-ink">Plugins → Development → Import plugin from manifest…</span>, then pick{" "}
            <code className="rounded-[4px] bg-ink/[0.06] px-1 font-mono">tokencraft/apps/figma-plugin/manifest.json</code>. You only do this once.
          </p>
          <p className="mt-2">Other plugins (Design Tokens Manager, Tokens Studio) can read the same file, but they create variables only, not text styles.</p>
        </details>
      </div>
    </div>
  );
}

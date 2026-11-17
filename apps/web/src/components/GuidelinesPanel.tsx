"use client";

import { toBrandGuidelines, type DesignSystem } from "@tokencraft/core";
import { Download, Printer } from "lucide-react";
import { useMemo, useRef } from "react";
import { download } from "@/lib/download";
import { HtmlPreview, type HtmlPreviewHandle } from "./HtmlPreview";

/** Export → Brand guidelines: a client-ready page of the whole system, as HTML or PDF. */
export function GuidelinesPanel({ system }: { system: DesignSystem }) {
  const file = useMemo(() => toBrandGuidelines(system), [system]);
  const preview = useRef<HtmlPreviewHandle>(null);
  const local = system.config.typography.localFonts ?? [];
  const usedLocal = [...new Set([system.config.typography.headingFamily, system.config.typography.bodyFamily])].filter((f) => local.includes(f));

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <div className="flex items-start justify-between gap-4 px-4 py-3">
        <p className="text-help text-ink/64">
          Colour, type, spacing, shadows, icons and components on one page, in the system’s own fonts and colours. Send the PDF, or host the HTML file anywhere.
          {usedLocal.length > 0 && ` ${usedLocal.join(" and ")} came from your computer, so they show only where installed.`}
        </p>
        <span className="flex shrink-0 gap-2">
          <button onClick={() => download(file.filename, file.mime, file.content)} className="tc-press flex h-8 items-center gap-1.5 rounded-control px-2.5 text-ui shadow-ring hover:bg-ink/[0.03]">
            <Download size={14} /> HTML
          </button>
          <button onClick={() => preview.current?.print()} title="Opens the print dialog: choose Save as PDF" className="tc-press flex h-8 items-center gap-1.5 rounded-control bg-ink px-2.5 text-ui text-paper shadow-primary">
            <Printer size={14} /> Save as PDF
          </button>
        </span>
      </div>
      <div className="mx-4 mb-4 flex min-h-0 flex-1 overflow-hidden rounded-control shadow-ring">
        <HtmlPreview ref={preview} html={file.content} title={`${system.name} brand guidelines preview`} />
      </div>
    </div>
  );
}

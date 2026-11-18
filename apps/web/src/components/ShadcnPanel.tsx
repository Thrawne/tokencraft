"use client";

import { encodeShare, toShadcnFile, toShadcnRegistry, type DesignSystem } from "@tokencraft/core";
import { Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { download } from "@/lib/download";
import { Body, CopyRow, ExportSection, Mono, primaryButton } from "./export-ui";

const SHOWN = ["background", "foreground", "primary", "primary-foreground", "secondary", "muted", "muted-foreground", "accent", "accent-foreground", "destructive", "border", "input", "ring", "success", "warning", "info"];

const isLocal = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

/**
 * Export → shadcn/ui: one command installs the system into a shadcn project's globals.css
 * (light and dark), so every shadcn component uses it. Or download the registry file.
 */
export function ShadcnPanel({ system }: { system: DesignSystem }) {
  const item = useMemo(() => toShadcnRegistry(system), [system]);
  const file = useMemo(() => toShadcnFile(system), [system]);
  const [url, setUrl] = useState<string | null>(null);
  const [local, setLocal] = useState(false);

  useEffect(() => {
    let live = true;
    encodeShare(system).then((code) => {
      if (!live) return;
      setUrl(`${window.location.origin}/r/${code}.json`);
      setLocal(isLocal());
    });
    return () => {
      live = false;
    };
  }, [system]);

  const command = url ? `npx shadcn@latest add ${url}` : null;
  const fileCommand = `npx shadcn@latest add ./${file.filename}`;

  return (
    <>
      <ExportSection
        title="Your system as a shadcn/ui theme"
        description={
          <>
            For developers using shadcn/ui. One command writes your colours into the project’s light and dark themes, with your radius, fonts and shadows, so every shadcn
            component picks them up. Success, warning and info come along as <Mono>bg-success</Mono>, <Mono>text-warning</Mono> and so on.
          </>
        }
      >
        <div className="flex flex-col gap-2">
          <Body>Run in the project folder</Body>
          <div className="py-2">
            <CopyRow value={command} placeholder="Making the command…" />
          </div>
          {local && (
            <Body>
              This link points at TokenCraft on this computer, so run it here. It works anywhere once TokenCraft is hosted. Like a share link, it’s a snapshot: copy it again after
              changes.
            </Body>
          )}
        </div>
      </ExportSection>

      {/* Box 12, button 10 inside 2px of its own padding: close enough to concentric at this size. */}
      <div className="my-4 flex items-start justify-between gap-3 rounded-[12px] bg-g-25 p-3">
        <Body className="min-w-0 flex-1">
          Or download {file.filename}, put it in the project and run <Mono>{fileCommand}</Mono>
        </Body>
        <button onClick={() => download(file.filename, file.mime, file.content)} className={primaryButton}>
          <Download size={16} /> Download
        </button>
      </div>

      {/* What each shadcn variable gets, light and dark. */}
      <div className="mt-6 flex flex-col rounded-[12px] bg-g-50 p-1">
        <div className="grid grid-cols-[minmax(0,1fr)_88px_88px] gap-3 px-3 pb-1 pt-2 text-help text-g-500">
          <span>shadcn variable</span>
          <span>Light</span>
          <span>Dark</span>
        </div>
        {SHOWN.map((k) => (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_88px_88px] items-center gap-3 rounded-[8px] px-3 py-1.5 odd:bg-raised/60">
            <span className="truncate font-mono text-[12px] text-g-900">--{k}</span>
            {(["light", "dark"] as const).map((m) => (
              <span key={m} className="flex items-center gap-2">
                <span className="block size-4 shrink-0 rounded-[4px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ background: item.cssVars[m][k] }} />
                <span className="font-mono text-[11px] uppercase text-g-500">{item.cssVars[m][k]?.slice(1)}</span>
              </span>
            ))}
          </div>
        ))}
        <div className="grid grid-cols-[minmax(0,1fr)_88px_88px] gap-3 px-3 py-1.5 text-help text-g-500">
          <span>
            <span className="font-mono text-[12px] text-g-900">--radius</span> and fonts
          </span>
          <span className="col-span-2 truncate">
            {item.cssVars.light.radius} · {system.config.typography.headingFamily} / {system.config.typography.bodyFamily}
          </span>
        </div>
      </div>

      <Body className="py-6">
        Fonts aren’t installed for you: load {[...new Set([system.config.typography.headingFamily, system.config.typography.bodyFamily])].join(" and ")} with next/font or a
        stylesheet. Headings can use the <Mono>font-heading</Mono> class.
      </Body>
    </>
  );
}

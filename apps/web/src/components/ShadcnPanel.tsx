"use client";

import { encodeShare, toShadcnFile, toShadcnRegistry, type DesignSystem } from "@tokencraft/core";
import { Check, Copy, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { download } from "@/lib/download";

const SHOWN = ["background", "foreground", "primary", "primary-foreground", "secondary", "muted", "muted-foreground", "accent", "accent-foreground", "destructive", "border", "input", "ring", "success", "warning", "info"];

function CopyButton({ text, label = "Copy" }: { text: string | null; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      disabled={!text}
      onClick={async () => {
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          setDone(false);
        }
      }}
      className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 text-ui shadow-ring hover:bg-ink/[0.03] disabled:opacity-40"
    >
      {done ? <Check size={14} className="text-pass" /> : <Copy size={14} />} {done ? "Copied" : label}
    </button>
  );
}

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
    <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto">
      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-1">
          <h3 className="text-ui text-ink">Your system as a shadcn/ui theme</h3>
          <p className="text-help text-ink/64">
            For developers using shadcn/ui. One command writes your colours into the project’s light and dark themes, with your radius, fonts and shadows, so every
            shadcn component picks them up. Success, warning and info come along as <code className="font-mono text-[12px]">bg-success</code>,{" "}
            <code className="font-mono text-[12px]">text-warning</code> and so on.
          </p>
        </div>

        {/* Command bar 12, copy button 8 inside 4px padding: concentric. */}
        <div className="flex flex-col gap-2">
          <span className="text-help text-ink/50">Run in the project folder</span>
          <div className="flex items-center gap-2 rounded-[12px] bg-ink/[0.03] p-1 pl-3 shadow-ring">
            <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink/80" title={command ?? undefined}>
              {command ?? "Making the command…"}
            </code>
            <CopyButton text={command} />
          </div>
          {local && (
            <p className="text-help text-ink/50">
              This link points at TokenCraft on this computer, so run it here. It works anywhere once TokenCraft is hosted. Like a share link, it’s a snapshot: copy it again
              after changes.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[12px] bg-ink/[0.03] py-2 pl-3 pr-2">
          <span className="min-w-0 text-help text-ink/64">
            Or download <span className="font-mono text-[12px] text-ink/80">{file.filename}</span>, put it in the project and run{" "}
            <code className="font-mono text-[12px] text-ink/80">{fileCommand}</code>
          </span>
          <button
            onClick={() => download(file.filename, file.mime, file.content)}
            className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-ink px-2.5 text-ui text-paper shadow-primary"
          >
            <Download size={14} /> Download
          </button>
        </div>

        {/* What each shadcn variable gets, light and dark. */}
        <div className="flex flex-col rounded-control bg-ink/[0.03] p-1">
          <div className="grid grid-cols-[minmax(0,1fr)_88px_88px] gap-3 px-3 pb-1 pt-2 text-help text-ink/50">
            <span>shadcn variable</span>
            <span>Light</span>
            <span>Dark</span>
          </div>
          {SHOWN.map((k) => (
            <div key={k} className="grid grid-cols-[minmax(0,1fr)_88px_88px] items-center gap-3 rounded-[8px] px-3 py-1.5 odd:bg-paper/60">
              <span className="truncate font-mono text-[12px] text-ink/80">--{k}</span>
              {(["light", "dark"] as const).map((m) => (
                <span key={m} className="flex items-center gap-2">
                  <span className="block size-4 shrink-0 rounded-[4px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ background: item.cssVars[m][k] }} />
                  <span className="font-mono text-[11px] uppercase text-ink/50">{item.cssVars[m][k]?.slice(1)}</span>
                </span>
              ))}
            </div>
          ))}
          <div className="grid grid-cols-[minmax(0,1fr)_88px_88px] gap-3 px-3 py-1.5 text-help text-ink/50">
            <span>
              <span className="font-mono text-[12px] text-ink/80">--radius</span> and fonts
            </span>
            <span className="col-span-2 truncate">
              {item.cssVars.light.radius} · {system.config.typography.headingFamily} / {system.config.typography.bodyFamily}
            </span>
          </div>
        </div>

        <p className="text-help text-ink/50">
          Fonts aren’t installed for you: load {[...new Set([system.config.typography.headingFamily, system.config.typography.bodyFamily])].join(" and ")} with next/font or a
          stylesheet. Headings can use the <code className="font-mono text-[12px]">font-heading</code> class.
        </p>
      </div>
    </div>
  );
}

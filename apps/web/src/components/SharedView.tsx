"use client";

import { decodeShare, toBrandGuidelines, type DesignSystem } from "@tokencraft/core";
import { Copy, Printer } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchLiveShare } from "@/lib/account";
import { startSystem } from "@/lib/new-system";
import { useBuilder } from "@/lib/store";
import { useGoogleFonts, useSystem } from "@/lib/use-system";
import { Canvas } from "./Canvas";
import { HtmlPreview, type HtmlPreviewHandle } from "./HtmlPreview";
import { LogoMark } from "./icons";

type Tab = "preview" | "guidelines";

/** The page behind a share link: the system on the canvas, or as brand guidelines. Read-only. */
function Viewer({ sharedAt, live }: { sharedAt: string; live: boolean }) {
  const system = useBuilder((s) => s.system)!;
  const { fonts } = useSystem();
  useGoogleFonts(fonts);
  const [tab, setTab] = useState<Tab>("preview");
  const [copying, setCopying] = useState(false);
  const guidelines = useMemo(() => toBrandGuidelines(system).content, [system]);
  const preview = useRef<HtmlPreviewHandle>(null);
  const date = new Date(sharedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  const makeCopy = async () => {
    setCopying(true);
    await startSystem(system.name, system.config);
  };

  return (
    <div className="flex h-full flex-col bg-raised">
      <header className="flex h-[67px] shrink-0 items-center justify-between gap-4 border-b border-g-50 px-8">
        <div className="flex min-w-0 items-center gap-3">
          <a href="#" aria-label="TokenCraft" title="TokenCraft" className="tc-press flex rounded-[6px]">
            <LogoMark size={22} />
          </a>
          <span className="truncate text-[14px] tracking-[-0.01em] text-ink">{system.name}</span>
          <span className="hidden whitespace-nowrap rounded-full bg-g-50 px-2 py-0.5 text-[12px] text-g-600 sm:inline">{live ? `View only · updated ${date}` : `View only · shared ${date}`}</span>
        </div>
        <div role="tablist" aria-label="Shared view" className="flex rounded-[12px] bg-g-50 p-1">
          {(
            [
              ["preview", "Preview"],
              ["guidelines", "Guidelines"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`tc-press h-7 rounded-[8px] px-3 text-[14px] tracking-[-0.01em] ${tab === id ? "bg-raised text-ink shadow-btn" : "text-g-500 hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="flex shrink-0 items-center gap-2">
          {tab === "guidelines" && (
            <button onClick={() => preview.current?.print()} title="Opens the print dialog: choose Save as PDF" className="tc-press flex h-8 items-center gap-[5px] whitespace-nowrap rounded-[10px] border border-g-150 px-2.5 text-[14px] tracking-[-0.01em] text-ink hover:bg-g-25">
              <Printer size={16} /> Save as PDF
            </button>
          )}
          <button
            onClick={makeCopy}
            disabled={copying}
            title="Adds a copy to your systems in this browser, ready to edit"
            className="tc-press flex h-8 items-center gap-2 whitespace-nowrap rounded-[12px] bg-ink px-3 text-[14px] tracking-[-0.008em] text-paper disabled:opacity-60"
          >
            <Copy size={16} /> Make a copy
          </button>
        </span>
      </header>
      <main className="flex min-h-0 flex-1 flex-col px-3 pb-2.5">
        {tab === "preview" ? (
          <Canvas />
        ) : (
          <div className="mt-3 flex min-h-0 flex-1 overflow-hidden rounded-[12px] border border-g-100">
            <HtmlPreview ref={preview} html={guidelines} title={`${system.name} brand guidelines`} fit={false} />
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * Opens a shared system read-only: a snapshot packed into the link (`code`), or a live link
 * (`liveId`) that always shows the latest saved version. A plain message if it won't open.
 */
export function SharedView({ code, liveId }: { code?: string; liveId?: string }) {
  const [state, setState] = useState<{ sharedAt: string } | { error: string } | null>(null);
  const open = useBuilder((s) => s.system);

  useEffect(() => {
    let live = true;
    const load = liveId
      ? fetchLiveShare(liveId).then((s) => ({ name: s.name, config: s.config, sharedAt: s.updatedAt }))
      : decodeShare(code!);
    load.then(
      (shared) => {
        if (!live) return;
        const system: DesignSystem = {
          id: "shared",
          name: shared.name,
          slug: shared.name,
          schemaVersion: 1,
          createdAt: shared.sharedAt,
          updatedAt: shared.sharedAt,
          config: shared.config,
        };
        useBuilder.getState().open(system, { readOnly: true });
        setState({ sharedAt: shared.sharedAt });
      },
      (err: Error) => live && setState({ error: err.message }),
    );
    return () => {
      live = false;
      useBuilder.getState().close();
    };
  }, [code, liveId]);

  if (state && "error" in state) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-ui">{state.error}</p>
        <a href="#" className="tc-press flex h-9 items-center rounded-control px-3 text-ui shadow-ring">
          Go to TokenCraft
        </a>
      </div>
    );
  }
  if (!state || !open) return null;
  return <Viewer sharedAt={state.sharedAt} live={!!liveId} />;
}

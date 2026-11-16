"use client";

import { useBuilder, type Section } from "@/lib/store";
import { useGoogleFonts, useSystem } from "@/lib/use-system";
import { ColorPanel } from "./panels/ColorPanel";
import { RadiusPanel } from "./panels/RadiusPanel";
import { SpacingPanel } from "./panels/SpacingPanel";
import { TypePanel } from "./panels/TypePanel";
import { Canvas } from "./Canvas";

const SECTIONS: Array<{ id: Section; label: string }> = [
  { id: "color", label: "Colour" },
  { id: "spacing", label: "Spacing" },
  { id: "radius", label: "Radius" },
  { id: "type", label: "Type" },
];

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect x="2" y="2" width="18" height="7" rx="2" fill="currentColor" />
      <rect x="2" y="12" width="11" height="8" rx="2" fill="currentColor" />
      <rect x="15" y="12" width="5" height="8" rx="2" fill="currentColor" opacity=".35" />
    </svg>
  );
}

function PanelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="2.5" width="12" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function Builder() {
  const { section, setSection, panelOpen, togglePanel } = useBuilder();
  const { fonts } = useSystem();
  useGoogleFonts(fonts);

  return (
    <div className="flex h-full flex-col">
      {/* Full-screen chrome: header and sidebar sit flat on the paper; only the canvas is framed. */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={togglePanel}
            aria-label={panelOpen ? "Hide controls" : "Show controls"}
            aria-pressed={panelOpen}
            className="flex size-8 items-center justify-center rounded-chip text-ink/64 hover:bg-ink/[0.05] hover:text-ink"
          >
            <PanelIcon />
          </button>
          <Logo />
          <span className="text-ui">TokenCraft</span>
          <span className="text-ui text-ink/30">/</span>
          <span className="text-ui text-ink/64">Untitled system</span>
        </div>
        <span className="text-help text-ink/50">Not saved yet · saving arrives in batch 5</span>
      </header>

      <div className="flex min-h-0 flex-1">
        {panelOpen && (
          <aside aria-label="Design system controls" className="flex w-[372px] shrink-0 flex-col">
            <nav className="flex shrink-0 items-center gap-1 px-6 pb-2">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSection(s.id)}
                  aria-current={section === s.id ? "page" : undefined}
                  className={`h-8 rounded-chip px-2.5 text-ui ${section === s.id ? "bg-ink/[0.05] text-ink" : "text-ink/50 hover:text-ink"}`}
                >
                  {s.label}
                </button>
              ))}
            </nav>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
              {section === "color" && <ColorPanel />}
              {section === "spacing" && <SpacingPanel />}
              {section === "radius" && <RadiusPanel />}
              {section === "type" && <TypePanel />}
            </div>
          </aside>
        )}

        <main className={`min-w-0 flex-1 pb-[var(--canvas-gutter)] pr-[var(--canvas-gutter)] ${panelOpen ? "" : "pl-[var(--canvas-gutter)]"}`}>
          <Canvas />
        </main>
      </div>
    </div>
  );
}

"use client";

import { slugify, toSkillFiles, type DesignSystem } from "@tokencraft/core";
import { strToU8, zipSync } from "fflate";
import { Download, FolderOpen, Unplug } from "lucide-react";
import { useState } from "react";
import { Body, Bullet, CopyRow, ExportSection, Mono, primaryButton, secondaryButton } from "./export-ui";
import { connectFolder, disconnectFolder, mirrorAll, reconnectFolder, useClaudeFolder } from "@/lib/claude-folder";

/** Where the connector lives. Set NEXT_PUBLIC_TOKENCRAFT_MCP_PATH in .env.local for a real path. */
const MCP_PATH = process.env.NEXT_PUBLIC_TOKENCRAFT_MCP_PATH || "/path/to/tokencraft/packages/mcp/index.mjs";

function downloadSkill(system: DesignSystem) {
  const dir = `${slugify(system.name)}-design-system`;
  const files = toSkillFiles(system);
  const zipped = zipSync(Object.fromEntries(Object.entries(files).map(([name, content]) => [`${dir}/${name}`, strToU8(content)])));
  const url = URL.createObjectURL(new Blob([zipped as BlobPart], { type: "application/zip" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${dir}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export → Claude: connect the folder once, register the connector once, or grab a Skill. */
export function ClaudePanel({ system }: { system: DesignSystem }) {
  const { state, name, lastWrite } = useClaudeFolder();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const folder = name ?? "TokenCraft";
  const command = `claude mcp add tokencraft -- node "${MCP_PATH}" --dir "~/${folder}"`;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setNote(null);
    try {
      await fn();
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError") setNote("Couldn’t open that folder. Try another one, or use the Skill below.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ExportSection title="Create a connector" description="Connect once and Claude can list and load every system you make here, always the latest save. Follow the steps below.">
        <Bullet title="Keep a folder in sync">
          {state === "unsupported" && <Body className="!text-warn">Folder sync needs Chrome or Edge. In this browser, use the Skill download below.</Body>}
          {(state === "none" || state === "error") && (
            <>
              <Body>
                Create a folder named <Mono>TokenCraft</Mono> in your home folder and choose it. Every save writes one file per system into it, replacing the last version.
              </Body>
              <div className="pt-2">
                <button disabled={busy} onClick={() => run(connectFolder)} className={`${primaryButton} !rounded-[12px] !px-3`}>
                  <FolderOpen size={16} /> Choose folder…
                </button>
              </div>
            </>
          )}
          {state === "needs-permission" && (
            <>
              <Body>The browser needs your OK again to write to “{folder}”.</Body>
              <div className="pt-2">
                <button disabled={busy} onClick={() => run(reconnectFolder)} className={secondaryButton}>
                  <FolderOpen size={16} /> Allow access to “{folder}”
                </button>
              </div>
            </>
          )}
          {state === "connected" && (
            <div className="flex items-center justify-between gap-3 rounded-[10px] bg-g-25 py-1.5 pl-3 pr-1.5">
              <span className="flex min-w-0 items-center gap-2 text-[14px] text-g-500">
                <span className="size-2 shrink-0 rounded-full bg-pass" />
                <span className="truncate">
                  Syncing to <Mono>{folder}</Mono>
                  {lastWrite && <span className="text-g-400"> · last write {new Date(lastWrite).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
                </span>
              </span>
              <span className="flex shrink-0 gap-1">
                <button onClick={() => run(async () => setNote(`Wrote ${await mirrorAll()} system(s).`))} className="tc-press h-7 rounded-[6px] px-2 text-[13px] text-g-600 hover:bg-raised hover:text-g-900">
                  Sync all now
                </button>
                <button onClick={() => run(disconnectFolder)} className="tc-press flex h-7 items-center gap-1 rounded-[6px] px-2 text-[13px] text-g-600 hover:bg-raised hover:text-g-900">
                  <Unplug size={13} /> Disconnect
                </button>
              </span>
            </div>
          )}
          {note && <Body className="!text-[13px]">{note}</Body>}
        </Bullet>

        <Bullet title="Add the connector to Claude Code (once)">
          <Body>Run this in a terminal. It points Claude at the folder above.</Body>
          <div className="py-2">
            <CopyRow value={command} />
          </div>
          <Body>
            Then ask Claude, e.g. “Build the settings page with the {system.name} design system.” To pin a project to a system, add a <Mono>.tokencraft</Mono> file containing{" "}
            <Mono>system: {system.name}</Mono>.
          </Body>
        </Bullet>
      </ExportSection>

      <ExportSection
        title="Download as a Skill"
        description="A portable copy of just this system: SKILL.md (the usage guide) plus tokens.css, tailwind.css and tokens.json. Upload it in Claude’s Skills settings. It won’t update when you edit."
      >
        <Bullet title="Download the Skill">
          <Body>One .zip, ready to upload as it is. Download it again after you make changes.</Body>
          <div className="pt-2">
            <button onClick={() => downloadSkill(system)} className={secondaryButton}>
              <Download size={16} /> Download {slugify(system.name)}-design-system
            </button>
          </div>
        </Bullet>
      </ExportSection>
    </>
  );
}

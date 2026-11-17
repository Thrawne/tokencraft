"use client";

import { slugify, toSkillFiles, type DesignSystem } from "@tokencraft/core";
import { strToU8, zipSync } from "fflate";
import { Check, Copy, Download, FolderOpen, Unplug } from "lucide-react";
import { useState } from "react";
import { connectFolder, disconnectFolder, mirrorAll, reconnectFolder, useClaudeFolder } from "@/lib/claude-folder";

/** Where the connector lives. Set NEXT_PUBLIC_TOKENCRAFT_MCP_PATH in .env.local for a real path. */
const MCP_PATH = process.env.NEXT_PUBLIC_TOKENCRAFT_MCP_PATH || "/path/to/tokencraft/packages/mcp/index.mjs";

function CopyRow({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-stretch overflow-hidden rounded-[10px] border border-g-100 bg-g-25">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-3 py-2.5 font-mono text-[12px] leading-[18px] text-g-900">{value}</code>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          } catch {
            /* clipboard blocked */
          }
        }}
        className="tc-press flex shrink-0 items-center gap-1.5 border-l border-g-100 px-3 text-[13px] text-g-600 hover:bg-white hover:text-g-900"
      >
        {copied ? <Check size={14} className="text-pass" /> : <Copy size={14} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-g-50 text-[12px] tabular-nums text-g-600">{n}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-0.5">
        <h3 className="text-[14px] font-semibold tracking-[-0.02em] text-g-900">{title}</h3>
        {children}
      </div>
    </section>
  );
}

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
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
      <p className="text-[14px] leading-5 tracking-[-0.01em] text-g-600">
        Connect once and Claude can list and load <em>every</em> system you make here, always the latest save. No skill per project.
      </p>

      <Step n={1} title="Keep a folder in sync">
        {state === "unsupported" && (
          <p className="text-[13px] text-warn">Folder sync needs Chrome or Edge. In this browser, use the Skill download in step 3.</p>
        )}
        {(state === "none" || state === "error") && (
          <>
            <p className="text-[13px] leading-5 text-g-500">
              Create a folder named <span className="font-mono text-g-900">TokenCraft</span> in your home folder and choose it. Every save writes one file per system into it, replacing the last version.
            </p>
            <button
              disabled={busy}
              onClick={() => run(connectFolder)}
              className="tc-press flex h-8 w-fit items-center gap-2 rounded-[12px] bg-[#171717] px-3 text-[14px] text-[#fdfdfd] disabled:opacity-60"
            >
              <FolderOpen size={16} /> Choose folder…
            </button>
          </>
        )}
        {state === "needs-permission" && (
          <>
            <p className="text-[13px] text-g-500">The browser needs your OK again to write to “{folder}”.</p>
            <button disabled={busy} onClick={() => run(reconnectFolder)} className="tc-press flex h-8 w-fit items-center gap-2 rounded-[10px] border border-g-150 bg-field px-3 text-[14px] text-g-900">
              <FolderOpen size={16} /> Allow access to “{folder}”
            </button>
          </>
        )}
        {state === "connected" && (
          <div className="flex items-center justify-between gap-3 rounded-[10px] bg-g-25 px-3 py-2.5">
            <span className="flex items-center gap-2 text-[13px] text-g-600">
              <span className="size-2 rounded-full bg-pass" />
              Syncing to <span className="font-mono text-g-900">{folder}</span>
              {lastWrite && <span className="text-g-400">· last write {new Date(lastWrite).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
            </span>
            <span className="flex gap-1">
              <button onClick={() => run(async () => setNote(`Wrote ${await mirrorAll()} system(s).`))} className="tc-press h-7 rounded-[8px] px-2 text-[12px] text-g-600 hover:bg-white hover:text-g-900">
                Sync all now
              </button>
              <button onClick={() => run(disconnectFolder)} className="tc-press flex h-7 items-center gap-1 rounded-[8px] px-2 text-[12px] text-g-600 hover:bg-white hover:text-g-900">
                <Unplug size={13} /> Disconnect
              </button>
            </span>
          </div>
        )}
        {note && <p className="text-[12px] text-g-500">{note}</p>}
      </Step>

      <Step n={2} title="Add the connector to Claude Code (once)">
        <p className="text-[13px] leading-5 text-g-500">Run this in a terminal. It points Claude at the folder above.</p>
        <CopyRow value={command} />
        <p className="text-[13px] leading-5 text-g-500">
          Then ask Claude, e.g. <span className="text-g-900">“Build the settings page with the {system.name} design system.”</span> To pin a project to a system, add a{" "}
          <span className="font-mono text-g-900">.tokencraft</span> file containing <span className="font-mono text-g-900">system: {system.name}</span>.
        </p>
      </Step>

      <Step n={3} title="Or download a Skill">
        <p className="text-[13px] leading-5 text-g-500">
          A portable copy of just this system: SKILL.md (the usage guide) plus tokens.css, tailwind.css and tokens.json. Upload it in Claude’s Skills settings. It won’t update when you edit.
        </p>
        <button onClick={() => downloadSkill(system)} className="tc-press flex h-8 w-fit items-center gap-2 rounded-[10px] border border-g-150 bg-field px-3 text-[14px] text-g-900 hover:bg-g-25">
          <Download size={16} /> Download {slugify(system.name)}-design-system.zip
        </button>
      </Step>
    </div>
  );
}

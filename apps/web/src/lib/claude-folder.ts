"use client";

/**
 * The Claude folder: TokenCraft mirrors every system into a folder the user picks
 * (File System Access API, Chrome/Edge), one `<id>.tokencraft.json` per system,
 * overwritten in place on each save. The TokenCraft MCP server reads that folder.
 */

import { claudeFileName, toClaudeFile, type DesignSystem } from "@tokencraft/core";
import { create } from "zustand";
import { deleteSetting, getSetting, listSystems, setSetting } from "./db";

export type FolderState = "unsupported" | "none" | "needs-permission" | "connected" | "error";

type DirHandle = FileSystemDirectoryHandle & {
  queryPermission(o: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission(o: { mode: "readwrite" }): Promise<PermissionState>;
};

interface FolderStore {
  state: FolderState;
  name: string | null;
  lastWrite: string | null;
  set: (p: Partial<FolderStore>) => void;
}

export const useClaudeFolder = create<FolderStore>((set) => ({
  state: "none",
  name: null,
  lastWrite: null,
  set: (p) => set(p),
}));

const KEY = "claude-folder";
let handle: DirHandle | null = null;

export function folderSupported(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

/** Restore the saved folder on load (permission may need a click to re-grant). */
export async function restoreFolder(): Promise<void> {
  const { set } = useClaudeFolder.getState();
  if (!folderSupported()) return set({ state: "unsupported" });
  try {
    handle = (await getSetting<DirHandle>(KEY)) ?? null;
    if (!handle) return set({ state: "none", name: null });
    const perm = await handle.queryPermission({ mode: "readwrite" });
    set({ name: handle.name, state: perm === "granted" ? "connected" : "needs-permission" });
  } catch {
    set({ state: "error" });
  }
}

/** Pick a folder (needs a click), then write every saved system into it. */
export async function connectFolder(): Promise<void> {
  const { set } = useClaudeFolder.getState();
  const picker = (window as unknown as { showDirectoryPicker: (o: object) => Promise<DirHandle> }).showDirectoryPicker;
  handle = await picker({ id: "tokencraft-claude", mode: "readwrite", startIn: "documents" });
  await setSetting(KEY, handle);
  set({ name: handle.name, state: "connected" });
  await mirrorAll();
}

/** Re-grant access to the remembered folder after a browser restart (needs a click). */
export async function reconnectFolder(): Promise<void> {
  if (!handle) return;
  const perm = await handle.requestPermission({ mode: "readwrite" });
  useClaudeFolder.getState().set({ state: perm === "granted" ? "connected" : "needs-permission" });
  if (perm === "granted") await mirrorAll();
}

export async function disconnectFolder(): Promise<void> {
  handle = null;
  await deleteSetting(KEY);
  useClaudeFolder.getState().set({ state: "none", name: null, lastWrite: null });
}

/** Point the mirror at a given directory handle (used to test with the browser's private OPFS folder). */
export function setFolderHandleForTesting(h: FileSystemDirectoryHandle) {
  handle = h as DirHandle;
  useClaudeFolder.getState().set({ state: "connected", name: h.name || "test" });
}

if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as Record<string, unknown>).__tokencraftFolder = { setFolderHandleForTesting, mirrorAll };
}

/** Write one system's Claude file, overwriting the previous version. No-op if not connected. */
export async function mirrorSystem(system: DesignSystem): Promise<void> {
  const { state, set } = useClaudeFolder.getState();
  if (!handle || state !== "connected") return;
  try {
    const file = await handle.getFileHandle(claudeFileName(system), { create: true });
    const w = await file.createWritable();
    await w.write(JSON.stringify(toClaudeFile(system), null, 2));
    await w.close();
    set({ lastWrite: new Date().toISOString() });
  } catch {
    set({ state: "needs-permission" });
  }
}

export async function unmirrorSystem(id: string): Promise<void> {
  if (!handle || useClaudeFolder.getState().state !== "connected") return;
  try {
    await handle.removeEntry(claudeFileName({ id }));
  } catch {
    /* already gone */
  }
}

export async function mirrorAll(): Promise<number> {
  const systems = await listSystems();
  for (const s of systems) await mirrorSystem(s);
  return systems.length;
}

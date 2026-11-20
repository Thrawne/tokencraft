"use client";

import type { DesignSystem } from "@tokencraft/core";
import Dexie, { type Table } from "dexie";

export interface LocalFontFile {
  file: string;
  /** CSS font-weight: "700", or "100 900" for a variable font. */
  weight: string;
  style: "normal" | "italic";
  data: Blob;
}
export interface LocalFont {
  family: string;
  files: LocalFontFile[];
  addedAt: string;
}

/**
 * Sync bookkeeping per system: which account it belongs to (once uploaded), and, for
 * systems deleted here, when, so the account hears about the delete on the next sync.
 */
export interface SyncRecord {
  id: string;
  owner?: string;
  deletedAt?: string;
}

/**
 * Local-first storage: every design system lives in this browser's IndexedDB. When signed
 * in, lib/sync.ts mirrors these to the account; signed out, nothing leaves the device.
 */
class TokenCraftDB extends Dexie {
  systems!: Table<DesignSystem, string>;
  /** Small key–value store, e.g. the Claude folder handle (handles are storable in IndexedDB). */
  settings!: Table<{ key: string; value: unknown }, string>;
  /** Font files the user uploaded, keyed by family. They never leave this browser. */
  fonts!: Table<LocalFont, string>;
  sync!: Table<SyncRecord, string>;
  constructor() {
    super("tokencraft");
    this.version(1).stores({ systems: "id, updatedAt, name" });
    this.version(2).stores({ systems: "id, updatedAt, name", settings: "key" });
    this.version(3).stores({ systems: "id, updatedAt, name", settings: "key", fonts: "family" });
    this.version(4).stores({ systems: "id, updatedAt, name", settings: "key", fonts: "family", sync: "id" });
  }
}

let instance: TokenCraftDB | null = null;
function db(): TokenCraftDB {
  instance ??= new TokenCraftDB();
  return instance;
}

export async function listSystems(): Promise<DesignSystem[]> {
  return db().systems.orderBy("updatedAt").reverse().toArray();
}

export async function getSystem(id: string): Promise<DesignSystem | undefined> {
  return db().systems.get(id);
}

type Change = { type: "put"; system: DesignSystem } | { type: "delete"; id: string } | { type: "pulled" };
const listeners = new Set<(c: Change) => void>();

/** Hear about every local save and delete (sync uses it), and about systems sync brought in. */
export function onLocalChange(fn: (c: Change) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const emit = (c: Change) => listeners.forEach((fn) => fn(c));

/** Insert or overwrite by id — the same id always means the same system. */
export async function putSystem(system: DesignSystem): Promise<void> {
  await db().systems.put(system);
  emit({ type: "put", system });
}

export async function deleteSystem(id: string): Promise<void> {
  await db().transaction("rw", db().systems, db().sync, async () => {
    await db().systems.delete(id);
    const rec = await db().sync.get(id);
    // Only systems the account has seen need a tombstone.
    if (rec?.owner) await db().sync.put({ ...rec, deletedAt: new Date().toISOString() });
    else if (rec) await db().sync.delete(id);
  });
  emit({ type: "delete", id });
}

/** Sync's own writes: no change event, so a download isn't sent straight back up. */
export const syncStore = {
  list: () => db().systems.toArray(),
  get: (id: string) => db().systems.get(id),
  records: () => db().sync.toArray(),
  async put(system: DesignSystem, owner: string) {
    await db().transaction("rw", db().systems, db().sync, async () => {
      await db().systems.put(system);
      await db().sync.put({ id: system.id, owner });
    });
  },
  async remove(id: string) {
    await db().transaction("rw", db().systems, db().sync, async () => {
      await db().systems.delete(id);
      await db().sync.delete(id);
    });
  },
  setRecord: (rec: SyncRecord) => db().sync.put(rec),
  dropRecord: (id: string) => db().sync.delete(id),
  /** Signing out: the account's systems leave this browser; ones never uploaded stay. */
  async forget(owner: string) {
    await db().transaction("rw", db().systems, db().sync, async () => {
      const mine = (await db().sync.toArray()).filter((r) => r.owner === owner).map((r) => r.id);
      await db().systems.bulkDelete(mine);
      await db().sync.bulkDelete(mine);
    });
  },
  changed: () => emit({ type: "pulled" }),
};

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db().settings.get(key))?.value as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db().settings.put({ key, value });
}

export async function deleteSetting(key: string): Promise<void> {
  await db().settings.delete(key);
}

export async function listFonts(): Promise<LocalFont[]> {
  return db().fonts.orderBy("family").toArray();
}

export async function putFont(font: LocalFont): Promise<void> {
  await db().fonts.put(font);
}

export async function getFont(family: string): Promise<LocalFont | undefined> {
  return db().fonts.get(family);
}

export async function deleteFont(family: string): Promise<void> {
  await db().fonts.delete(family);
}

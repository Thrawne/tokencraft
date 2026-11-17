"use client";

import type { DesignSystem } from "@tokencraft/core";
import Dexie, { type Table } from "dexie";

/**
 * Local-first storage: every design system lives in this browser's IndexedDB.
 * Accounts and cloud sync arrive in P2; until then nothing leaves the device.
 */
class TokenCraftDB extends Dexie {
  systems!: Table<DesignSystem, string>;
  /** Small key–value store, e.g. the Claude folder handle (handles are storable in IndexedDB). */
  settings!: Table<{ key: string; value: unknown }, string>;
  constructor() {
    super("tokencraft");
    this.version(1).stores({ systems: "id, updatedAt, name" });
    this.version(2).stores({ systems: "id, updatedAt, name", settings: "key" });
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

/** Insert or overwrite by id — the same id always means the same system. */
export async function putSystem(system: DesignSystem): Promise<void> {
  await db().systems.put(system);
}

export async function deleteSystem(id: string): Promise<void> {
  await db().systems.delete(id);
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db().settings.get(key))?.value as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db().settings.put({ key, value });
}

export async function deleteSetting(key: string): Promise<void> {
  await db().settings.delete(key);
}

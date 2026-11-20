"use client";

import { planSync, type DesignSystem } from "@tokencraft/core";
import { create } from "zustand";
import { onLocalChange, syncStore } from "./db";
import { useBuilder } from "./store";
import { supabase } from "./supabase";

export interface AccountUser {
  id: string;
  email: string | null;
  name: string | null;
  avatar: string | null;
}

export type SyncState = "idle" | "syncing" | "synced" | "offline";

interface AccountState {
  /** False until the saved session (or a sign-in link) has been read. */
  ready: boolean;
  user: AccountUser | null;
  sync: SyncState;
  lastSynced: string | null;
  /** A sign-in that came back with an error, e.g. an expired email link. */
  authError: string | null;
  /** Sign-in options switched on in Supabase. Until known, all are assumed on. */
  providers: { email: boolean; google: boolean; github: boolean };
}

export const useAccount = create<AccountState>(() => ({ ready: false, user: null, sync: "idle", lastSynced: null, authError: null, providers: { email: true, google: true, github: true } }));

/** Ask Supabase which sign-in options are on, so the dialog never offers one that fails. */
async function loadProviders() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    const ext = ((await res.json()) as { external?: Record<string, boolean> }).external ?? {};
    set({ providers: { email: !!ext.email, google: !!ext.google, github: !!ext.github } });
  } catch {
    /* offline: keep showing everything; a failed attempt explains itself */
  }
}

const set = useAccount.setState;
const userId = () => useAccount.getState().user?.id ?? null;

// ——— Signing in and out ———

/** Where sign-in links and Google/GitHub send people back to: this page, minus any old ?code=. */
const returnTo = () => {
  // From the guided setup, land on the systems page: a returning user's systems sync there.
  const hash = window.location.hash === "#/new" ? "" : window.location.hash;
  return `${window.location.origin}${window.location.pathname}${hash}`;
};

export async function signInWithEmail(email: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: returnTo() } });
  if (error) throw new Error(readable(error.message));
}

export async function signInWith(provider: "google" | "github"): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: returnTo() } });
  if (error) throw new Error(readable(error.message));
}

/** Signing out takes the account's systems out of this browser (they stay in the account). */
export async function signOut(): Promise<void> {
  const sb = supabase();
  const id = userId();
  if (!sb || !id) return;
  await flushPushes();
  await syncStore.forget(id);
  await sb.auth.signOut();
  useBuilder.getState().close();
  window.location.hash = "";
  syncStore.changed();
}

function readable(message: string): string {
  if (/failed to fetch|network|load failed/i.test(message)) return "Couldn’t reach the sign-in service. Check your connection and try again.";
  if (/rate limit/i.test(message)) return "Too many sign-in emails just now. Wait a minute and try again.";
  if (/invalid.*email/i.test(message)) return "That email address doesn’t look right.";
  if (/provider is not enabled/i.test(message)) return "That sign-in option isn’t switched on yet.";
  return message;
}

function toUser(u: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): AccountUser {
  const meta = u.user_metadata ?? {};
  const str = (k: string) => (typeof meta[k] === "string" ? (meta[k] as string) : null);
  return { id: u.id, email: u.email ?? null, name: str("full_name") ?? str("name") ?? str("user_name"), avatar: str("avatar_url") };
}

let started = false;

/** Reads the saved session (or redeems a sign-in link), then keeps systems in sync while signed in. */
export function startAccount(): void {
  const sb = supabase();
  if (started) return;
  started = true;
  if (!sb) {
    set({ ready: true });
    return;
  }
  void loadProviders();

  // A failed link comes back as ?error_description=… (or in the fragment for some providers).
  const params = new URLSearchParams(window.location.search);
  const failed = params.get("error_description");
  if (failed) set({ authError: failed.replace(/\+/g, " ") });

  sb.auth.onAuthStateChange((event, session) => {
    const next = session?.user ? toUser(session.user) : null;
    const changed = next?.id !== userId();
    set({ user: next, ready: true });
    if (changed && next) void syncNow();
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") cleanUrl();
  });

  onLocalChange((c) => {
    if (!userId()) return;
    if (c.type === "put") queuePush(c.system);
    if (c.type === "delete") void pushDelete(c.id);
  });

  // Catch up when coming back to the tab or back online, and every minute while open.
  const maybeSync = () => document.visibilityState === "visible" && userId() && void syncNow();
  window.addEventListener("focus", maybeSync);
  window.addEventListener("online", maybeSync);
  document.addEventListener("visibilitychange", maybeSync);
  setInterval(maybeSync, 60_000);
}

/** Drop ?code= / ?error… from the address once handled, keeping the #/route. */
function cleanUrl() {
  const url = new URL(window.location.href);
  if (!url.search) return;
  for (const k of ["code", "error", "error_code", "error_description"]) url.searchParams.delete(k);
  window.history.replaceState(null, "", url.pathname + url.search + url.hash);
}

// ——— Sync ———

interface RemoteRow {
  id: string;
  data: DesignSystem | null;
  updated_at: string;
  deleted_at: string | null;
}

let running: Promise<void> | null = null;
let again = false;

/** Full two-way sync: newest edit wins; deletes travel both ways. Safe to call any time. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      do {
        again = false;
        await syncOnce();
      } while (again);
    } finally {
      running = null;
    }
  })();
  return running;
}

async function syncOnce(): Promise<void> {
  const sb = supabase();
  const me = userId();
  if (!sb || !me) return;
  set({ sync: "syncing" });
  try {
    await flushPushes();
    const { data: rows, error } = await sb.from("systems").select("id, updated_at, deleted_at");
    if (error) throw error;
    const remote = (rows ?? []) as Omit<RemoteRow, "data">[];
    const records = await syncStore.records();
    const otherOwner = new Set(records.filter((r) => r.owner && r.owner !== me).map((r) => r.id));
    const local = (await syncStore.list()).filter((s) => !otherOwner.has(s.id));
    const tombstones = records.filter((r) => r.deletedAt && r.owner === me).map((r) => ({ id: r.id, deletedAt: r.deletedAt! }));

    const plan = planSync(
      local.map((s) => ({ id: s.id, updatedAt: s.updatedAt })),
      remote.map((r) => ({ id: r.id, updatedAt: r.updated_at, deletedAt: r.deleted_at })),
      tombstones,
    );

    if (plan.download.length) {
      const { data, error: e } = await sb.from("systems").select("id, data, updated_at, deleted_at").in("id", plan.download);
      if (e) throw e;
      for (const row of (data ?? []) as RemoteRow[]) if (row.data) await takeRemote(row.data, me);
    }
    const byId = new Map(local.map((s) => [s.id, s]));
    for (const id of plan.upload) {
      const s = byId.get(id);
      if (s && !(await upload(s, me))) again = true; // the account had something newer: fetch it next round
    }
    for (const id of plan.removeLocal) await dropLocal(id);
    for (const t of tombstones) {
      if (plan.removeRemote.includes(t.id)) {
        const { error: e } = await sb.rpc("delete_system", { p_id: t.id, p_deleted_at: t.deletedAt });
        if (e) throw e;
      }
      if (!plan.download.includes(t.id)) await syncStore.dropRecord(t.id);
    }

    if (plan.download.length || plan.removeLocal.length) syncStore.changed();
    set({ sync: "synced", lastSynced: new Date().toISOString() });
  } catch {
    set({ sync: "offline" });
  }
}

/** A newer copy from the account. If it's open in the builder, show the new version in place. */
async function takeRemote(system: DesignSystem, me: string) {
  await syncStore.put(system, me);
  const b = useBuilder.getState();
  if (b.system?.id === system.id && !b.readOnly && b.saveState === "saved" && system.updatedAt > b.system.updatedAt) b.open(system);
}

async function dropLocal(id: string) {
  await syncStore.remove(id);
  if (useBuilder.getState().system?.id === id) {
    useBuilder.getState().close();
    window.location.hash = "";
  }
}

/** Returns false if the account already holds a newer copy. */
async function upload(system: DesignSystem, me: string): Promise<boolean> {
  const sb = supabase()!;
  const { data, error } = await sb.rpc("save_system", { p_id: system.id, p_data: system, p_updated_at: system.updatedAt });
  if (error) throw error;
  await syncStore.setRecord({ id: system.id, owner: me });
  return data !== null;
}

// Edits are pushed a second after they're saved here, newest copy per system only.
const queue = new Map<string, DesignSystem>();
let pushTimer: ReturnType<typeof setTimeout> | null = null;

function queuePush(system: DesignSystem) {
  queue.set(system.id, system);
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void flushPushes(), 1000);
}

async function flushPushes(): Promise<void> {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  const me = userId();
  if (!me || !queue.size) return;
  const records = new Map((await syncStore.records()).map((r) => [r.id, r]));
  const batch = [...queue.values()];
  queue.clear();
  try {
    set({ sync: "syncing" });
    let stale = false;
    for (const s of batch) {
      const owner = records.get(s.id)?.owner;
      if (owner && owner !== me) continue; // another account's system, left behind in this browser
      if (!(await upload(s, me))) stale = true;
    }
    set({ sync: "synced", lastSynced: new Date().toISOString() });
    if (stale) void syncNow();
  } catch {
    // Offline or refused: the next full sync compares and catches up.
    set({ sync: "offline" });
  }
}

async function pushDelete(id: string) {
  const sb = supabase();
  const rec = (await syncStore.records()).find((r) => r.id === id);
  if (!sb || !rec?.deletedAt || rec.owner !== userId()) return;
  queue.delete(id);
  const { error } = await sb.rpc("delete_system", { p_id: id, p_deleted_at: rec.deletedAt });
  if (error) set({ sync: "offline" });
  else await syncStore.dropRecord(id);
}

// ——— Live share links ———

const SHARE_ID = /^[A-Za-z0-9]{10}$/;
export const isLiveShareId = (id: string) => SHARE_ID.test(id);

function newShareId(): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

/** The live link for a system, if it has one. */
export async function getLiveShare(systemId: string): Promise<string | null> {
  const sb = supabase();
  if (!sb || !userId()) return null;
  const { data } = await sb.from("shares").select("id").eq("system_id", systemId).limit(1).maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

/** Makes a live link. The system is uploaded first, since the link reads it from the account. */
export async function createLiveShare(system: DesignSystem): Promise<string> {
  const sb = supabase();
  const me = userId();
  if (!sb || !me) throw new Error("Sign in to make a live link.");
  queue.delete(system.id);
  await upload(system, me);
  const id = newShareId();
  const { error } = await sb.from("shares").insert({ id, system_id: system.id });
  if (error) throw new Error("Couldn’t make the link. Check your connection and try again.");
  return id;
}

export async function removeLiveShare(id: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.from("shares").delete().eq("id", id);
  if (error) throw new Error("Couldn’t turn the link off. Try again.");
}

export interface LiveShared {
  name: string;
  config: DesignSystem["config"];
  updatedAt: string;
}

/** What a viewer of a live link sees. Works signed out. */
export async function fetchLiveShare(id: string): Promise<LiveShared> {
  const sb = supabase();
  if (!sb) throw new Error("Live links need TokenCraft online.");
  const { data, error } = await sb.rpc("get_shared_system", { p_id: id });
  if (error) throw new Error("Couldn’t load this link. Check your connection and try again.");
  if (!data) throw new Error("This link was turned off, or the system was deleted.");
  return data as LiveShared;
}

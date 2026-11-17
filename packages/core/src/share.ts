/**
 * Share links without a server: the whole system (name + config) is compressed into the
 * URL fragment. Fragments are never sent to a server, so opening a link uploads nothing,
 * and the link is a snapshot: later edits don't change it.
 */

import { defaultConfig, type SystemConfig } from "./config";
import type { DesignSystem } from "./system";

export const SHARE_VERSION = 1;

export interface SharedSystem {
  name: string;
  config: SystemConfig;
  /** ISO date the link was made. */
  sharedAt: string;
}

interface Payload {
  v: typeof SHARE_VERSION;
  n: string;
  c: SystemConfig;
  t: string;
}

const toBase64Url = (bytes: Uint8Array) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (s: string) => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Compressed, URL-safe text holding the system. Goes after `#/view/`. */
export async function encodeShare(system: Pick<DesignSystem, "name" | "config">, now = new Date()): Promise<string> {
  const payload: Payload = { v: SHARE_VERSION, n: system.name, c: system.config, t: now.toISOString() };
  const json = new TextEncoder().encode(JSON.stringify(payload));
  return toBase64Url(await pipe(json, new CompressionStream("deflate-raw")));
}

/** Reads a share code back. Throws a readable error if the link is cut short or not ours. */
export async function decodeShare(code: string): Promise<SharedSystem> {
  let payload: Payload;
  try {
    const json = await pipe(fromBase64Url(code), new DecompressionStream("deflate-raw"));
    payload = JSON.parse(new TextDecoder().decode(json)) as Payload;
  } catch {
    throw new Error("This link is incomplete or damaged. Ask for it to be sent again.");
  }
  if (payload?.v !== SHARE_VERSION || typeof payload.n !== "string" || typeof payload.c !== "object" || !payload.c?.color || !payload.c?.typography) {
    throw new Error("This link isn’t a TokenCraft system, or was made by a newer version.");
  }
  // Fill anything an older link didn't have yet (optional sections added later).
  const base = defaultConfig();
  const config: SystemConfig = { ...base, ...payload.c, typography: { ...base.typography, ...payload.c.typography } };
  return { name: payload.n, config, sharedAt: payload.t };
}

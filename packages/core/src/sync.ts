/**
 * Cloud sync, decided without any I/O: given what this browser has and what the account
 * has, which systems to download, upload or remove here. Newest edit wins, by updatedAt.
 */

export interface LocalEntry {
  id: string;
  updatedAt: string;
}

export interface RemoteEntry {
  id: string;
  updatedAt: string;
  /** Set when the system was deleted in another browser. */
  deletedAt?: string | null;
}

export interface Tombstone {
  id: string;
  deletedAt: string;
}

export interface SyncPlan {
  /** Remote copy is newer (or missing here): save it in this browser. */
  download: string[];
  /** This browser's copy is newer (or the account doesn't have it): send it up. */
  upload: string[];
  /** Deleted in another browser: remove here too. */
  removeLocal: string[];
  /** Deleted here while offline: mark deleted in the account. */
  removeRemote: string[];
}

const t = (iso: string) => new Date(iso).getTime();

/**
 * @param local      systems saved in this browser
 * @param remote     the account's systems, tombstones included
 * @param tombstones systems deleted in this browser that the account hasn't heard about yet
 */
export function planSync(local: LocalEntry[], remote: RemoteEntry[], tombstones: Tombstone[] = []): SyncPlan {
  const plan: SyncPlan = { download: [], upload: [], removeLocal: [], removeRemote: [] };
  const here = new Map(local.map((s) => [s.id, s]));
  const there = new Map(remote.map((s) => [s.id, s]));
  const gone = new Map(tombstones.map((d) => [d.id, d.deletedAt]));

  for (const r of remote) {
    const l = here.get(r.id);
    if (r.deletedAt) {
      // Deleted elsewhere. An edit here made after that delete brings it back.
      if (l && t(l.updatedAt) > t(r.deletedAt)) plan.upload.push(r.id);
      else if (l) plan.removeLocal.push(r.id);
      continue;
    }
    const deletedHere = gone.get(r.id);
    if (deletedHere && !l) {
      // Deleted here; an edit elsewhere made after that delete wins.
      if (t(r.updatedAt) > t(deletedHere)) plan.download.push(r.id);
      else plan.removeRemote.push(r.id);
      continue;
    }
    if (!l) plan.download.push(r.id);
    else if (t(r.updatedAt) > t(l.updatedAt)) plan.download.push(r.id);
    else if (t(l.updatedAt) > t(r.updatedAt)) plan.upload.push(r.id);
  }

  for (const l of local) if (!there.has(l.id)) plan.upload.push(l.id);
  return plan;
}

import { defaultConfig, type SystemConfig } from "./config";

/** A saved design system. `id` is stable for its whole life, so exports overwrite in place. */
export interface DesignSystem {
  id: string;
  name: string;
  /** Slug used by the Claude connector and file names: "Acme Rebrand" → "acme-rebrand". */
  slug: string;
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
  config: SystemConfig;
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "untitled"
  );
}

export function createSystem(name: string, config: SystemConfig = defaultConfig()): DesignSystem {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    slug: slugify(name),
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    config: structuredClone(config),
  };
}

/** "Save as new copy": a new id, so its exports never overwrite the original's. */
export function duplicateSystem(system: DesignSystem, name = `${system.name} copy`): DesignSystem {
  return createSystem(name, system.config);
}

export function updateSystem(system: DesignSystem, config: SystemConfig): DesignSystem {
  return { ...system, config: structuredClone(config), updatedAt: new Date().toISOString() };
}

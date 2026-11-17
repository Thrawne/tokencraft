"use client";

import { createSystem, type DesignSystem, type SystemConfig } from "@tokencraft/core";
import { mirrorSystem } from "./claude-folder";
import { putSystem } from "./db";

/** Save a brand-new system (and mirror it to the Claude folder), then open it. */
export async function startSystem(name: string, config?: SystemConfig): Promise<DesignSystem> {
  const sys = createSystem(name, config);
  await putSystem(sys);
  void mirrorSystem(sys);
  window.location.hash = `#/s/${sys.id}`;
  return sys;
}

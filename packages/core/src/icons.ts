/**
 * The icons TokenCraft draws (templates, brand guidelines), named once and mapped to each
 * library's Iconify name. Every name was checked against the Iconify API.
 */

import { ICON_LIBRARIES, type IconLibraryId } from "./config";

export const ICON_NAMES = [
  "arrow-right", "chart", "check", "layers", "zap", "briefcase", "user", "message", "sidebar", "plus", "rocket",
  "handshake", "scan", "chevron-down", "chevron-left", "chevron-right", "calendar", "copy", "minus", "send", "star",
  "circle", "slash",
] as const;
export type IconName = (typeof ICON_NAMES)[number];

/** Iconify names per library, in ICON_NAMES order. */
export const ICON_SET_NAMES: Record<IconLibraryId, string[]> = {
  lucide: ["arrow-right", "chart-column", "check", "layers", "zap", "briefcase", "circle-user-round", "message-square", "panel-left", "plus", "rocket", "handshake", "scan-search", "chevron-down", "chevron-left", "chevron-right", "calendar", "copy", "minus", "send", "star", "circle", "circle-slash"],
  phosphor: ["arrow-right", "chart-bar", "check", "stack", "lightning", "briefcase", "user-circle", "chat-circle", "sidebar-simple", "plus", "rocket", "handshake", "scan", "caret-down", "caret-left", "caret-right", "calendar-blank", "copy", "minus", "paper-plane-tilt", "star", "circle", "prohibit"],
  tabler: ["arrow-right", "chart-bar", "check", "stack-2", "bolt", "briefcase", "user-circle", "message", "layout-sidebar", "plus", "rocket", "heart-handshake", "scan", "chevron-down", "chevron-left", "chevron-right", "calendar", "copy", "minus", "send", "star", "circle", "ban"],
  heroicons: ["arrow-right", "chart-bar", "check", "square-3-stack-3d", "bolt", "briefcase", "user-circle", "chat-bubble-left", "view-columns", "plus", "rocket-launch", "hand-raised", "viewfinder-circle", "chevron-down", "chevron-left", "chevron-right", "calendar", "document-duplicate", "minus", "paper-airplane", "star", "stop-circle", "no-symbol"],
  mingcute: ["arrow-right-line", "chart-bar-line", "check-line", "layers-line", "flash-line", "briefcase-line", "user-3-line", "message-1-line", "layout-left-line", "add-line", "rocket-line", "hand-heart-line", "scan-line", "down-line", "left-line", "right-line", "calendar-line", "copy-2-line", "minimize-line", "send-plane-line", "star-line", "round-line", "forbid-circle-line"],
  material: ["arrow-forward-rounded", "bar-chart-rounded", "check-rounded", "layers-outline-rounded", "bolt-outline-rounded", "work-outline-rounded", "account-circle-outline", "chat-bubble-outline-rounded", "side-navigation-rounded", "add-rounded", "rocket-launch-outline-rounded", "handshake-outline-rounded", "document-scanner-outline-rounded", "keyboard-arrow-down-rounded", "chevron-left-rounded", "chevron-right-rounded", "calendar-today-outline-rounded", "content-copy-outline-rounded", "remove-rounded", "send-outline-rounded", "star-outline-rounded", "circle-outline", "block-rounded"],
  solar: ["arrow-right-linear", "chart-square-linear", "check-read-linear", "layers-linear", "bolt-linear", "case-linear", "user-circle-linear", "chat-round-linear", "sidebar-minimalistic-linear", "add-circle-linear", "rocket-linear", "hand-shake-linear", "scanner-linear", "alt-arrow-down-linear", "alt-arrow-left-linear", "alt-arrow-right-linear", "calendar-linear", "copy-linear", "minus-circle-linear", "plain-linear", "star-linear", "record-linear", "forbidden-circle-linear"],
};

/** The library's Iconify name for one of our icons. */
export function iconifyName(library: IconLibraryId, name: IconName): string {
  return ICON_SET_NAMES[library][ICON_NAMES.indexOf(name)]!;
}

/** An SVG URL for one icon (Iconify API). `color` is any CSS colour, applied to currentColor. */
export function iconUrl(library: IconLibraryId, name: IconName, color?: string): string {
  const prefix = ICON_LIBRARIES.find((l) => l.id === library)!.prefix;
  return `https://api.iconify.design/${prefix}/${iconifyName(library, name)}.svg${color ? `?color=${encodeURIComponent(color)}` : ""}`;
}

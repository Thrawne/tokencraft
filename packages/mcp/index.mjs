#!/usr/bin/env node
/**
 * TokenCraft connector — an MCP server that lets Claude list and load your design systems.
 *
 * TokenCraft (in Chrome or Edge) mirrors every system into a folder you pick, one
 * `<id>.tokencraft.json` file per system, overwritten in place on every save. This server
 * reads that folder on each request, so Claude always sees the latest version. Read-only.
 *
 *   claude mcp add tokencraft -- node /path/to/tokencraft/packages/mcp/index.mjs --dir ~/TokenCraft
 *
 * Folder: --dir <path>, else $TOKENCRAFT_DIR, else ~/TokenCraft.
 */

import { realpathSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const FORMAT = "tokencraft.claude/1";

export function folderFrom(argv = process.argv.slice(2), env = process.env) {
  const i = argv.indexOf("--dir");
  const raw = (i >= 0 && argv[i + 1]) || env.TOKENCRAFT_DIR || join(homedir(), "TokenCraft");
  return resolve(raw.replace(/^~(?=$|\/)/, homedir()));
}

/** Every valid system file in the folder, newest first. Bad or foreign files are skipped. */
export async function loadSystems(dir) {
  let names;
  try {
    names = await readdir(dir);
  } catch (err) {
    if (err.code === "ENOENT") return { systems: [], error: `Folder not found: ${dir}. In TokenCraft, open Export → Claude and connect this folder.` };
    throw err;
  }
  const systems = [];
  for (const name of names.filter((n) => n.endsWith(".tokencraft.json"))) {
    try {
      const data = JSON.parse(await readFile(join(dir, name), "utf8"));
      if (data?.format === FORMAT && typeof data.id === "string" && typeof data.name === "string") systems.push(data);
    } catch {
      /* skip unreadable files */
    }
  }
  systems.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return { systems };
}

const norm = (s) => String(s).trim().toLowerCase();

/** Match by id, slug or name (exact, then partial). */
export function findSystem(systems, query) {
  const q = norm(query);
  const exact = systems.filter((s) => norm(s.id) === q || norm(s.slug) === q || norm(s.name) === q);
  if (exact.length) return { match: exact[0], candidates: exact };
  const partial = systems.filter((s) => norm(s.name).includes(q) || norm(s.slug).includes(q));
  return { match: partial.length === 1 ? partial[0] : undefined, candidates: partial };
}

const text = (t) => ({ content: [{ type: "text", text: t }] });
const err = (t) => ({ content: [{ type: "text", text: t }], isError: true });

export function createServer(dir) {
  const server = new McpServer({ name: "tokencraft", version: "0.1.0" });

  server.registerTool(
    "list_design_systems",
    {
      title: "List design systems",
      description:
        "List the design systems saved in TokenCraft (name, id, last updated). Use before building UI when the user mentions a design system, or when a project's `.tokencraft` file names one.",
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      const { systems, error } = await loadSystems(dir);
      if (error) return err(error);
      if (!systems.length) return text(`No design systems in ${dir} yet. Save one in TokenCraft with the Claude folder connected.`);
      return text(
        [`${systems.length} design system(s) in ${dir}:`, "", ...systems.map((s) => `- ${s.name} (slug: ${s.slug}, id: ${s.id}, updated ${s.updatedAt})`)].join("\n"),
      );
    },
  );

  server.registerTool(
    "get_design_system",
    {
      title: "Get a design system",
      description:
        "Load one TokenCraft design system by name, slug or id. `guide` (default) is a Markdown brief: colour roles, type styles, spacing, radius, component values and rules — read it before writing UI. `css` is custom properties plus .text-* classes, `tailwind` is a Tailwind v4 @theme, `tokens` is W3C DTCG JSON.",
      inputSchema: {
        name: z.string().describe("System name, slug or id, e.g. \"Acme rebrand\""),
        format: z.enum(["guide", "css", "tailwind", "tokens"]).default("guide").describe("What to return"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ name, format }) => {
      const { systems, error } = await loadSystems(dir);
      if (error) return err(error);
      const { match, candidates } = findSystem(systems, name);
      if (!match) {
        const list = (candidates.length ? candidates : systems).map((s) => `- ${s.name}`).join("\n");
        return err(candidates.length ? `More than one system matches "${name}":\n${list}` : `No design system named "${name}". Available:\n${list || "(none)"}`);
      }
      return text(match[format ?? "guide"]);
    },
  );

  return server;
}

// Run as a stdio server unless imported (tests import the helpers). Compare real paths as
// URLs, so spaces ("Claude Code" → %20) and symlinked bins (npx) both match.
function isMain() {
  if (!process.argv[1]) return false;
  try {
    return pathToFileURL(realpathSync(process.argv[1])).href === pathToFileURL(realpathSync(fileURLToPath(import.meta.url))).href;
  } catch {
    return false;
  }
}
if (isMain()) {
  const server = createServer(folderFrom());
  await server.connect(new StdioServerTransport());
}

import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { findSystem, folderFrom } from "../index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = join(here, "fixtures");

async function connect(dir) {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(here, "..", "index.mjs"), "--dir", dir] }));
  return client;
}
const textOf = (r) => r.content.map((c) => c.text).join("\n");

test("exposes two read-only tools", async () => {
  const c = await connect(fixtures);
  const { tools } = await c.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_design_system", "list_design_systems"]);
  assert.ok(tools.every((t) => t.annotations?.readOnlyHint));
  await c.close();
});

test("lists every system in the folder and skips other files", async () => {
  const c = await connect(fixtures);
  const out = textOf(await c.callTool({ name: "list_design_systems", arguments: {} }));
  assert.match(out, /2 design system\(s\)/);
  assert.match(out, /Acme Rebrand/);
  assert.match(out, /Northwind/);
  await c.close();
});

test("loads a system by name in each format", async () => {
  const c = await connect(fixtures);
  const guide = textOf(await c.callTool({ name: "get_design_system", arguments: { name: "northwind" } }));
  assert.match(guide, /# Northwind — design system/);
  assert.match(guide, /Fraunces/);
  assert.match(guide, /#0f766e/);
  const css = textOf(await c.callTool({ name: "get_design_system", arguments: { name: "Acme", format: "css" } }));
  assert.match(css, /:root \{/);
  const tw = textOf(await c.callTool({ name: "get_design_system", arguments: { name: "acme-rebrand", format: "tailwind" } }));
  assert.match(tw, /@theme \{/);
  const tokens = textOf(await c.callTool({ name: "get_design_system", arguments: { name: "Acme Rebrand", format: "tokens" } }));
  assert.ok(JSON.parse(tokens).primitive);
  await c.close();
});

test("explains unknown names and a missing folder", async () => {
  const c = await connect(fixtures);
  const r = await c.callTool({ name: "get_design_system", arguments: { name: "Contoso" } });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /Available:\n- /);
  await c.close();
  const c2 = await connect(join(here, "does-not-exist"));
  const r2 = await c2.callTool({ name: "list_design_systems", arguments: {} });
  assert.equal(r2.isError, true);
  assert.match(textOf(r2), /Folder not found/);
  await c2.close();
});

test("matching and folder helpers", () => {
  const systems = [{ id: "1", slug: "acme", name: "Acme" }, { id: "2", slug: "acme-two", name: "Acme Two" }];
  assert.equal(findSystem(systems, "acme").match.id, "1");
  assert.equal(findSystem(systems, "two").match.id, "2");
  assert.ok(folderFrom(["--dir", "~/X"], {}).endsWith("/X"));
});

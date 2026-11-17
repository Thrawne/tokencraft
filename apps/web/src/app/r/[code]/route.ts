import { decodeShare, slugify, toShadcnRegistry, type DesignSystem } from "@tokencraft/core";

/**
 * GET /r/<share code>.json → the system as a shadcn registry item, so a developer can run
 * `npx shadcn@latest add <this URL>`. The system travels in the URL (same code as a share
 * link), so nothing is stored. A snapshot: re-copy the command after changes.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  try {
    const shared = await decodeShare(code.replace(/\.json$/, ""));
    const system: DesignSystem = {
      id: "shared-link",
      name: shared.name,
      slug: slugify(shared.name),
      schemaVersion: 1,
      createdAt: shared.sharedAt,
      updatedAt: shared.sharedAt,
      config: shared.config,
    };
    return Response.json(toShadcnRegistry(system), { headers: { "cache-control": "public, max-age=31536000, immutable" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Not a TokenCraft system." }, { status: 404 });
  }
}

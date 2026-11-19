import { brandSlug, decodeShare, slugify, toShadcnRegistry, type DesignSystem } from "@tokencraft/core";

/**
 * GET /r/<share code>.json → the system as a shadcn registry item, so a developer can run
 * `npx shadcn@latest add <this URL>`. The system travels in the URL (same code as a share
 * link), so nothing is stored. A snapshot: re-copy the command after changes.
 * `<code>.<brand slug>.json` installs one of the system's other brands (share codes have no dots).
 */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  try {
    const [share, slug] = code.replace(/\.json$/, "").split(".");
    const shared = await decodeShare(share!);
    const system: DesignSystem = {
      id: "shared-link",
      name: shared.name,
      slug: slugify(shared.name),
      schemaVersion: 1,
      createdAt: shared.sharedAt,
      updatedAt: shared.sharedAt,
      config: shared.config,
    };
    const brand = slug ? shared.config.brands?.find((b) => brandSlug(b) === slug) : undefined;
    if (slug && !brand) return Response.json({ error: `No brand called “${slug}” in this system.` }, { status: 404 });
    return Response.json(toShadcnRegistry(system, brand?.id ?? null), { headers: { "cache-control": "public, max-age=31536000, immutable" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Not a TokenCraft system." }, { status: 404 });
  }
}

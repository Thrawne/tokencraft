import { brandSlug, decodeShare, slugify, toShadcnRegistry, type DesignSystem, type SystemConfig } from "@tokencraft/core";
import { createClient } from "@supabase/supabase-js";

/** A live link's id (10 letters/digits), read from the account; or null if accounts are off. */
async function liveShare(id: string): Promise<{ name: string; config: SystemConfig; sharedAt: string } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.rpc("get_shared_system", { p_id: id });
  if (error) throw new Error("Couldn’t reach TokenCraft. Try again.");
  if (!data) throw new Error("This link was turned off, or the system was deleted.");
  const d = data as { name: string; config: SystemConfig; updatedAt: string };
  return { name: d.name, config: d.config, sharedAt: d.updatedAt };
}

/**
 * GET /r/<share code>.json → the system as a shadcn registry item, so a developer can run
 * `npx shadcn@latest add <this URL>`. The system travels in the URL (same code as a share
 * link), so nothing is stored. A snapshot: re-copy the command after changes.
 * `<code>.<brand slug>.json` installs one of the system's other brands (share codes have no dots).
 * A live link's id works too, and always installs the latest saved version.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  try {
    const [share, slug] = code.replace(/\.json$/, "").split(".");
    const isLive = /^[A-Za-z0-9]{10}$/.test(share!);
    const shared = (isLive && (await liveShare(share!))) || (await decodeShare(share!));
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
    return Response.json(toShadcnRegistry(system, brand?.id ?? null), { headers: { "cache-control": isLive ? "no-store" : "public, max-age=31536000, immutable" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Not a TokenCraft system." }, { status: 404 });
  }
}

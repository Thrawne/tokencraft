import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { extractFromCss, googleFamiliesInHtml } from "@tokencraft/core";
import { getGoogleFonts } from "@/lib/google-fonts";

/**
 * POST { url } → an Extraction of the site's design (colours, fonts, radius, spacing).
 * Browsers can't read other sites' CSS (CORS), so this route fetches the page and its
 * stylesheets server-side. It only fetches public http(s) addresses, follows redirects by
 * hand so each hop is checked, and caps time and size.
 */

const MAX_HTML = 2_000_000;
const MAX_CSS = 1_500_000;
const MAX_SHEETS = 40;
const MAX_TOTAL_CSS = 8_000_000;
const TIMEOUT = 8000;
const UA = "Mozilla/5.0 (compatible; TokenCraft/0.1; design token extraction)";

class UserError extends Error {}
/** The site refused us (403, 401, 429…): reading it again won't help, a screenshot will. */
class BlockedError extends UserError {}

function isPrivate(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const mapped = /::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v);
    return mapped ? isPrivate(mapped[1]!) : false;
  }
  const [a, b] = ip.split(".").map(Number) as [number, number];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

async function assertPublic(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UserError("Only http and https addresses work.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new UserError("That address is on a private network.");
  const ips = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((r) => r.address);
  if (!ips.length) throw new UserError(`Couldn’t find ${host}. Check the address.`);
  if (ips.some(isPrivate)) throw new UserError("That address is on a private network.");
}

/** Fetch text, following up to 5 redirects with each hop checked. */
async function get(start: URL, limit: number, accept: string): Promise<{ text: string; url: URL }> {
  let url = start;
  for (let hop = 0; hop < 6; hop++) {
    await assertPublic(url);
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT), headers: { "user-agent": UA, accept } });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    const host = url.hostname.replace(/^www\./, "");
    if ([401, 403, 429, 451].includes(res.status) || res.status === 503) throw new BlockedError(`${host} doesn’t let tools read its pages.`);
    if (res.status === 404) throw new UserError(`There’s no page at that address on ${host}. Check the address.`);
    if (!res.ok) throw new UserError(`${host} didn’t answer properly (error ${res.status}). Try again in a moment.`);
    const reader = res.body?.getReader();
    if (!reader) return { text: "", url };
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    return { text: new TextDecoder().decode(Buffer.concat(chunks)), url };
  }
  throw new UserError("Too many redirects.");
}

const attr = (tag: string, name: string) => new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1];

export async function POST(req: Request) {
  try {
    const { url: raw } = (await req.json().catch(() => ({}))) as { url?: string };
    if (!raw?.trim()) throw new UserError("Enter a website address.");
    let start: URL;
    try {
      start = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    } catch {
      throw new UserError("That doesn’t look like a web address.");
    }

    const page = await get(start, MAX_HTML, "text/html");
    const html = page.text;

    // Stylesheets: <link rel="stylesheet" href>, plus <style> blocks and style="" attributes.
    const hrefs: string[] = [];
    for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
      if (!/rel\s*=\s*["'][^"']*stylesheet/i.test(tag)) continue;
      const href = attr(tag, "href");
      if (href && !/fonts\.googleapis\.com/.test(href)) hrefs.push(new URL(href.replace(/&amp;/g, "&"), page.url).href);
    }
    const sheets = await Promise.all(
      [...new Set(hrefs)].slice(0, MAX_SHEETS).map((h) => get(new URL(h), MAX_CSS, "text/css").then((r) => r.text).catch(() => "")),
    );
    const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
    const attrs = [...html.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)].map((m) => `x{${m[1]}}`);
    const css = [...sheets, ...inline, ...attrs].join("\n").slice(0, MAX_TOTAL_CSS);

    const metaTheme = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([t]) => t).find((t) => /name\s*=\s*["']theme-color/i.test(t));
    const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim();
    const siteName = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([t]) => t).find((t) => /property\s*=\s*["']og:site_name/i.test(t));

    const google = new Set((await getGoogleFonts().catch(() => [])).map((f) => f.family.toLowerCase()));
    const extraction = extractFromCss(
      { css, googleFamilies: googleFamiliesInHtml(html), themeColor: metaTheme ? attr(metaTheme, "content") : undefined },
      google.size ? { isGoogleFont: (f) => google.has(f.toLowerCase()) } : {},
    );

    const name = (siteName ? attr(siteName, "content") : undefined) || title?.split(/\s[|–—-]\s/)[0] || page.url.hostname.replace(/^www\./, "");
    return Response.json({
      name: decodeEntities(name).slice(0, 60),
      url: page.url.href,
      stylesheets: sheets.filter(Boolean).length,
      cssBytes: css.length,
      extraction,
    });
  } catch (e) {
    const message =
      e instanceof UserError ? e.message : e instanceof Error && e.name === "TimeoutError" ? "The site took too long to answer." : "Couldn’t read that site. It may not let tools read its pages.";
    const blocked = e instanceof BlockedError || !(e instanceof UserError);
    return Response.json({ error: message, blocked }, { status: 400 });
  }
}

function decodeEntities(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

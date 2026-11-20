/**
 * POST { tag, message, email?, page?, browser?, website } → emails the feedback to the
 * owner through Resend (resend.com).
 *
 * Settings (Vercel → Environment Variables, as Secrets, never NEXT_PUBLIC_):
 *   RESEND_API_KEY  the Resend API key. Without it, the route answers 503 with a mailto
 *                   link, and the form offers the visitor's own email app instead.
 *   FEEDBACK_TO     where feedback goes (defaults to the owner's address below).
 *   FEEDBACK_FROM   the sender. Defaults to Resend's test sender, which can only deliver
 *                   to the email the Resend account was made with; use an address on a
 *                   verified domain once you have one.
 */

const DEFAULT_TO = "tylrkrei@gmail.com";
const DEFAULT_FROM = "TokenCraft feedback <onboarding@resend.dev>";
const TAGS: Record<string, string> = {
  bug: "Bug",
  idea: "Suggestion",
  confusing: "Something’s confusing",
  account: "Account or sign-in",
  export: "Exports",
  other: "Other",
};
const MAX_MESSAGE = 4000;

/** A few messages per address per ten minutes, so the form can't be used to flood the inbox. */
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "That didn’t come through. Try again." }, { status: 400 });
  }

  // Bots fill the hidden field: pretend it worked and drop it.
  if (str(body.website, 200)) return Response.json({ ok: true });

  const tag = TAGS[str(body.tag, 20)] ?? "Other";
  const message = str(body.message, MAX_MESSAGE);
  const email = str(body.email, 200);
  const page = str(body.page, 300);
  const browser = str(body.browser, 400);
  if (message.length < 2) return Response.json({ error: "Write a message first." }, { status: 400 });
  if (email && !EMAIL.test(email)) return Response.json({ error: "That email address doesn’t look right." }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "local";
  if (limited(ip)) return Response.json({ error: "That’s a lot of messages at once. Try again in a few minutes." }, { status: 429 });

  const to = process.env.FEEDBACK_TO || DEFAULT_TO;
  const subject = `[${tag}] ${message.split("\n")[0]!.slice(0, 70)}`;
  const text = [
    message,
    "",
    "—",
    `Type: ${tag}`,
    `Reply to: ${email || "not given"}`,
    page && `Page: ${page}`,
    browser && `Browser: ${browser}`,
  ]
    .filter(Boolean)
    .join("\n");

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    const mailto = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    return Response.json({ error: "Email sending isn’t set up.", mailto }, { status: 503 });
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.FEEDBACK_FROM || DEFAULT_FROM, to: [to], subject, text, ...(email ? { reply_to: email } : {}) }),
  }).catch(() => null);

  if (!res?.ok) return Response.json({ error: "Couldn’t send it right now. Try again in a moment." }, { status: 502 });
  return Response.json({ ok: true });
}

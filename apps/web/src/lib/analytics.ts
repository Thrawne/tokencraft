"use client";

/**
 * Product analytics through Ferno (useferno.com). Off unless NEXT_PUBLIC_FERNO_KEY is set,
 * and loaded on its own after the app, so it can't slow or change TokenCraft itself.
 *
 * Privacy: Ferno sends the page address with every event. TokenCraft addresses can carry
 * a whole design system (snapshot links keep it after #/view/), a live link's access id,
 * or a one-time sign-in code (?code=). A middleware strips those from every string in
 * every event before it leaves the browser. Nobody is identified by name or email.
 */

const KEY = process.env.NEXT_PUBLIC_FERNO_KEY;

const SCRUB: [RegExp, string][] = [
  [/([?&#](?:code|error|error_code|error_description|access_token|refresh_token)=)[^&#\s"]*/g, "$1[removed]"],
  [/#\/view\/[A-Za-z0-9_-]+/g, "#/view/[snapshot]"],
  [/#\/share\/[A-Za-z0-9]+/g, "#/share/[link]"],
  [/\/r\/[A-Za-z0-9_-]+(\.[a-z0-9-]+)?\.json/g, "/r/[link].json"],
];

export function scrub(text: string): string {
  return SCRUB.reduce((s, [re, to]) => s.replace(re, to), text);
}

function scrubDeep(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return scrub(value);
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => scrubDeep(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = scrubDeep(v, depth + 1);
  return out;
}

let started = false;

export function startAnalytics(): void {
  if (!KEY || started) return;
  started = true;
  void import("@fernohq/analytics-next")
    .then(async ({ AnalyticsBrowser }) => {
      // Buffered: the scrubbing middleware is queued first, so it's in place before
      // load() replays anything or starts recording.
      const analytics = new AnalyticsBrowser();
      void analytics.addSourceMiddleware(({ payload, next }) => {
        payload.obj = scrubDeep(payload.obj) as typeof payload.obj;
        next(payload);
      });
      await analytics.load(
        { writeKey: KEY, cdnSettings: { integrations: { "Segment.io": { apiKey: KEY } } } },
        {
          integrations: {
            "Segment.io": {
              apiHost: "https://data.useferno.com",
              apiPath: "/events",
              authMode: "bearer",
              deliveryStrategy: { strategy: "batching", config: { size: 10, timeout: 5000 } },
            },
          },
          instrumentation: {
            autocapture: true,
            rageClicks: true,
            deadClicks: true,
            navigation: { enabled: true, hash: true }, // TokenCraft's screens are #/routes
            exceptions: { enabled: true, console: false },
            heatmaps: true,
          },
        },
      );
    })
    .catch(() => {
      /* blocked by an ad blocker or offline: TokenCraft carries on without it */
    });
}

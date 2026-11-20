"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Accounts are optional: without these two settings TokenCraft runs local-only, as before. */
export const accountsEnabled = Boolean(url && key);

let client: SupabaseClient | null = null;

/** The browser's Supabase client, or null when accounts aren't set up. */
export function supabase(): SupabaseClient | null {
  if (!accountsEnabled) return null;
  client ??= createClient(url!, key!, {
    auth: {
      // PKCE: the sign-in link carries a one-time ?code= that only this browser can redeem.
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  return client;
}

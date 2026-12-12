/* =============================================================================
 *  ACCOUNT BACKEND — your separate customer-account database
 * =============================================================================
 *  WHAT THIS IS FOR
 *  The shop (products, "how many are left", the bag and checkout) keeps using
 *  the backend it already uses. This file points ONLY the customer-account
 *  screens — create account, sign in, your orders — at your OWN database
 *  project, so customer accounts and order history live where you control them.
 *
 *  Nothing here changes the shop: it does not read or write stock, and the
 *  checkout still goes through the existing order process.
 *
 *  WHAT MAY LIVE HERE
 *  - the project's public address and its PUBLISHABLE (public) key.
 *    Both are visible to anyone who opens the website; that is by design, and
 *    the security rules inside the database decide what a visitor can see.
 *  - NEVER a secret key, a service-role key or a database password.
 *
 *  HOW TO POINT THE ACCOUNT SCREENS AT ANOTHER DATABASE
 *  - Easiest: change the two values marked "CHANGE HERE" below.
 *  - Or set these build-time variables when the site is built:
 *      VITE_ACCOUNT_SUPABASE_URL
 *      VITE_ACCOUNT_SUPABASE_PUBLISHABLE_KEY
 *  - The shop's own backend settings in .env are not touched by this file.
 * ============================================================================= */
import { createClient } from "@supabase/supabase-js";
import { ACCOUNT_AUTH_URL, ACCOUNT_AUTH_KEY } from "../../supabase/functions/_shared/accountAuthority";

/* ---- CHANGE HERE: your separate project's public address ---- */
const FALLBACK_URL = ACCOUNT_AUTH_URL;

/* ---- CHANGE HERE: your separate project's PUBLISHABLE key (never a secret key) ---- */
const FALLBACK_KEY = ACCOUNT_AUTH_KEY;

/** The address the account screens talk to. */
export const accountUrl = import.meta.env.VITE_ACCOUNT_SUPABASE_URL || FALLBACK_URL;

/** The public key the account screens send with every request. */
export const accountPublishableKey =
  import.meta.env.VITE_ACCOUNT_SUPABASE_PUBLISHABLE_KEY || FALLBACK_KEY;

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

/** New-style public keys travel in the `apikey` header, not as a bearer token. */
function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

/**
 * The account screens' own client. The shop's client lives in
 * src/integrations/supabase/client.ts and is deliberately left untouched, so
 * the working shop and the account area can point at different databases.
 */
export const accountClient = createClient(accountUrl, accountPublishableKey, {
  global: { fetch: createSupabaseFetch(accountPublishableKey) },
  auth: {
    // A separate storage key keeps this login apart from any other session.
    storageKey: "jelilat-decor-account",
    persistSession: true,
    autoRefreshToken: true,
  },
});

// SEPARATE ACCOUNT ONLY — first deployment, readiness checks only.
// The single-file download combines this entrypoint and its shared helper.
// Do not deploy to Cloud or connect the website yet. It cannot accept orders.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createReadinessHandler, type ReadinessStore } from "../_shared/orderReadiness.ts";

const getStore = (): ReadinessStore | null => {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  // Read built-in server settings; never paste a private key into this file.
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(input instanceof Request ? input.headers : undefined);
        if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
        if (headers.get("Authorization") === `Bearer ${key}` && !key.startsWith("eyJ")) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  return {
    async catalogueCount() {
      const { count, error } = await client.from("products").select("id", { count: "exact", head: true });
      if (error || count === null) throw new Error("catalogue check failed");
      return count;
    },
    async stockCount() {
      const { count, error } = await client.from("product_stock").select("product_id", { count: "exact", head: true });
      if (error || count === null) throw new Error("stock check failed");
      return count;
    },
    async emptyStockProbe() {
      // Step 5 rejects [] with no_items before locking/changing any row.
      const { error } = await client.rpc("adjust_stock", { p_items: [], p_take: true });
      return error?.message ?? null;
    },
  };
};

// Public readiness response only; no customer data, order or payment action.
Deno.serve(createReadinessHandler(getStore, corsHeaders));
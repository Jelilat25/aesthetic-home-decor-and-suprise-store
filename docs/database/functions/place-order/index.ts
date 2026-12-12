// SEPARATE ACCOUNT ONLY — Step 8 authenticated order-request testing.
// Keep the website on Cloud. The download combines all helpers in one file.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createReadinessHandler, type ReadinessStore } from "../_shared/orderReadiness.ts";
import { createOrderHandler } from "../_shared/processOrder.ts";
import { externalOrderConfig } from "../_shared/externalOrderConfig.ts";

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

const getOrderClient = () => {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value,name)=>headers.set(name,value));
    if (headers.get("Authorization") === `Bearer ${key}` && !key.startsWith("eyJ")) headers.delete("Authorization");
    headers.set("apikey",key);
    return fetch(input,{...init,headers});
  }}});
};
const processOrder = createOrderHandler({
  async authorize(req) {
    const client = getOrderClient();
    const token = req.headers.get("Authorization")?.replace(/^Bearer /,"");
    if (!client || !token) return false;
    // The external dashboard's offered server test authorization, or a real
    // verified customer session. A public publishable key is NOT authorization.
    if (token === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) return true;
    const {data,error} = await client.auth.getUser(token);
    return !error && Boolean(data.user?.id);
  },
  async reserve(args) {
    const client = getOrderClient();
    if (!client) throw new Error("server configuration missing");
    const {data,error} = await client.rpc("reserve_order_request",args);
    if (error) throw new Error(error.message);
    if (!data?.reference || !Array.isArray(data.items)) throw new Error("invalid reservation result");
    return data;
  },
  async finish(id,outcome) {
    const client = getOrderClient();
    if (!client) throw new Error("server configuration missing");
    const {error} = await client.rpc("finish_order_request",{p_request_id:id,p_outcome:outcome});
    if (error) throw new Error("finalization needs reconciliation");
  },
  async sendEmail(body) {
    const response = await fetch(externalOrderConfig.formspreeUrl,{
      method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify(body),signal:AbortSignal.timeout(15000),redirect:"error",
    });
    if (response.ok) return "sent";
    // A timeout/server failure may have accepted the email: never resend or
    // release stock automatically when the delivery outcome is ambiguous.
    return response.status >= 500 || response.status === 408 ? "uncertain" : "failed";
  },
  async fingerprint(value) {
    const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
  },
  shipping:externalOrderConfig.shipping,
},corsHeaders);
const readiness = createReadinessHandler(getStore,corsHeaders);
Deno.serve(async req => {
  // Readiness is still public and read-only; all actual orders require verified
  // authorization. Do not connect the current anonymous checkout to this yet.
  if (req.method === "POST" && Number(req.headers.get("Content-Length") ?? 0) <= 16384) {
    try {
      const body = await req.clone().json();
      if (body?.action === "check") return readiness(req);
    } catch { /* The order handler returns a validated error without effects. */ }
  }
  return processOrder(req);
});
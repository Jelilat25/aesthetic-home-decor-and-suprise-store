// The working Cloud checkout still owns stock and Formspree delivery.
// Persist each accepted request so Account can track it; never switch stock.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { makeTrackingToken, sha256, validateAccountToken } from "../_shared/accountAuthority.ts";
import { createShopCheckout } from "../_shared/shopCheckout.ts";

const url = Deno.env.get("SUPABASE_URL");
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!url || !key) throw new Error("Order service configuration is missing.");
const client = createClient(url,key);
Deno.serve(createShopCheckout({
  validateAccount: validateAccountToken,
  fingerprint: sha256,
  token: id => makeTrackingToken(id,key),
  reserve: async args => {
    const {data,error} = await client.rpc("reserve_shop_tracking",args);
    if (error) throw new Error(error.message);
    return data;
  },
  finish: async (id,outcome) => {
    const {error} = await client.rpc("finish_shop_tracking",{p_id:id,p_outcome:outcome});
    if (error) throw new Error("Order result could not be saved.");
  },
  email: async (formUrl,body) => {
    try {
      const response = await fetch(formUrl,{
        method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
        body:JSON.stringify(body),signal:AbortSignal.timeout(15000),
      });
      // A 5xx or network timeout may have accepted the email: never restore
      // stock and invite a second order when the outcome is uncertain.
      return response.ok ? "sent" : response.status >= 500 ? "uncertain" : "failed";
    } catch { return "uncertain"; }
  },
},corsHeaders));

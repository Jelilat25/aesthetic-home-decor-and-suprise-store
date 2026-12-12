// Locked Cloud records, read only through validated account or per-order access.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { sha256, validateAccountToken } from "../_shared/accountAuthority.ts";
import { createShopTracking } from "../_shared/shopTracking.ts";
const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!url || !key) throw new Error("Tracking service configuration is missing.");
const client = createClient(url,key);
const fields = "id,reference,order_status,payment_status,request_status,created_at,snapshot";
Deno.serve(createShopTracking({
  validateAccount:validateAccountToken,hash:sha256,
  claim:async (userId,email) => {
    const {error} = await client.rpc("claim_shop_guest_orders",{p_user_id:userId,p_email:email});
    if(error) throw new Error("Guest orders could not be linked.");
  },
  byAccount:async userId => {
    const {data,error} = await client.from("shop_order_tracking").select(fields).eq("account_user_id",userId);
    if(error) throw new Error("Orders could not be loaded.");
    return data ?? [];
  },
  byCapability:async hash => {
    const {data,error} = await client.from("shop_order_tracking").select(fields).eq("tracking_hash",hash);
    if(error) throw new Error("Order could not be loaded.");
    return data ?? [];
  },
},corsHeaders));

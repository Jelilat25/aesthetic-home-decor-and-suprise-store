// Deploy in the SEPARATE project only. No email-only private lookup.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { externalStore } from "../_shared/externalStore.ts";
import { externalOrderConfig } from "../_shared/externalOrderConfig.ts";
import { sha256,validateAccountToken } from "../_shared/accountAuthority.ts";
import { createShopTracking } from "../_shared/shopTracking.ts";
import { externalTrackingRow } from "../_shared/externalTrackingRow.ts";
const {client}=externalStore();
const fields="request_id,reference,order_status,payment_status,status,created_at,customer,items,currency,subtotal_minor,shipping_minor,total_minor,contact_for_shipping";
async function readOrders(column:string,value:string) {
 const {data,error}=await client.from("order_requests").select(fields).eq(column,value);
 if(error) throw new Error("Orders could not be loaded.");
 return (data??[]).map(row=>externalTrackingRow(row,externalOrderConfig.shipping.contactMessage));
}
Deno.serve(createShopTracking({validateAccount:validateAccountToken,hash:sha256,
 claim:async(userId,email)=>{
  const {error}=await client.rpc("claim_external_guest_orders",{p_user_id:userId,p_email:email});
  if(error) throw new Error("Guest orders could not be linked.");
 },
 byAccount:userId=>readOrders("account_user_id",userId),
 byCapability:hash=>readOrders("tracking_hash",hash),
},corsHeaders));
// Deploy as place-order in the SEPARATE project only, after Steps 11 and 15.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { externalStore } from "../_shared/externalStore.ts";
import { externalOrderConfig } from "../_shared/externalOrderConfig.ts";
import { makeTrackingToken,sha256,validateAccountToken } from "../_shared/accountAuthority.ts";
import { createExternalShopCheckout } from "../_shared/externalShopCheckout.ts";
import { brevoSender,createCustomerNotifier } from "../_shared/externalOrderEmail.ts";
const {client,key}=externalStore();
const checkout=createExternalShopCheckout({
 validateAccount:validateAccountToken,fingerprint:sha256,token:id=>makeTrackingToken(id,key),shipping:externalOrderConfig.shipping,
 allowAttempt:async({requestId,email,source})=>{
  const {data,error}=await client.rpc("register_order_attempt",{p_request_id:requestId,p_source_hash:await sha256(`order-source:${key}:${source}`),p_email:email});
  if(error || typeof data!=="string") throw new Error("Order limits unavailable.");
  return data;
 },
 // Customer's order-received email. Skipped until BREVO_API_KEY is saved in this project's function secrets.
 notifyCustomer:createCustomerNotifier({config:externalOrderConfig.orderEmail,contactMessage:externalOrderConfig.shipping.contactMessage,
  send:brevoSender(Deno.env.get("BREVO_API_KEY")),
  claim:async(id,kind)=>{
   const {data,error}=await client.rpc("claim_order_email",{p_request_id:id,p_kind:kind});
   if(error) throw new Error(error.message);
   return data===true;
  },
  finish:async(id,kind,status,messageId)=>{
   const {error}=await client.rpc("finish_order_email",{p_request_id:id,p_kind:kind,p_status:status,p_message_id:messageId??null});
   if(error) throw new Error(error.message);
  },
 }),
 reserve:async args=>{
  const {data,error}=await client.rpc("reserve_tracked_order_request",args);
  if(error) throw new Error(error.message);
  if(!data?.reference || !Array.isArray(data.items)) throw new Error("Invalid reservation result.");
  return data;
 },
 finish:async(id,outcome)=>{
  const {error}=await client.rpc("finish_order_request",{p_request_id:id,p_outcome:outcome});
  if(error) throw new Error("Order needs reconciliation.");
 },
 sendEmail:async body=>{
  try {
   const response=await fetch(externalOrderConfig.formspreeUrl,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify(body),signal:AbortSignal.timeout(15000),redirect:"error"});
   return response.ok?"sent":response.status>=500 || response.status===408?"uncertain":"failed";
  } catch {return "uncertain";}
 },
},corsHeaders);
Deno.serve(req=>{
 if(req.method!=="OPTIONS" && Deno.env.get("SHOP_ORDERS_ENABLED")!=="true") {
  return new Response(JSON.stringify({error:"Shop orders are paused for preparation."}),{
   status:503,headers:{...corsHeaders,"Content-Type":"application/json","Cache-Control":"no-store"},
  });
 }
 return checkout(req);
});
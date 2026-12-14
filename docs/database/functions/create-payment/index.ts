// Deploy as create-payment in the SEPARATE project only, after Step 18.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { externalStore } from "../_shared/externalStore.ts";
import { externalOrderConfig } from "../_shared/externalOrderConfig.ts";
import { sha256,validateAccountToken } from "../_shared/accountAuthority.ts";
import { createBachsPaymentHandler } from "../_shared/bachsPayment.ts";
const {client}=externalStore();
Deno.serve(createBachsPaymentHandler({
 apiKey:()=>Deno.env.get("BACHS_API_KEY"),validateAccount:validateAccountToken,hash:sha256,urls:externalOrderConfig.payment,
 begin:async args=>{
  const {data,error}=await client.rpc("begin_shop_payment",args);
  if(error) throw new Error(error.message);
  if(!data?.request_id) throw new Error("Invalid payment order.");
  return data;
 },
 save:async args=>{
  const {error}=await client.rpc("save_shop_payment_checkout",args);
  if(error) throw new Error(error.message);
 },
},corsHeaders));

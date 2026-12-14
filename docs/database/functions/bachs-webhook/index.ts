// Deploy as bachs-webhook in the SEPARATE project only, after Step 18.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { externalStore } from "../_shared/externalStore.ts";
import { externalOrderConfig } from "../_shared/externalOrderConfig.ts";
import { createBachsWebhookHandler,paymentEventResult } from "../_shared/bachsPayment.ts";
import { brevoSender,createPaymentNotifier } from "../_shared/externalOrderEmail.ts";
const {client}=externalStore();
const notifyPayment=createPaymentNotifier({config:externalOrderConfig.orderEmail,contactMessage:externalOrderConfig.shipping.contactMessage,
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
});
Deno.serve(createBachsWebhookHandler({
 secret:()=>Deno.env.get("BACHS_WEBHOOK_SECRET"),
 record:async args=>{
  const {data,error}=await client.rpc("record_shop_payment_event",args);
  if(error) throw new Error(error.message);
  return paymentEventResult(data);
 },
 notify:order=>notifyPayment({request_id:order.request_id,order:order.customer,reserved:order}),
},corsHeaders));

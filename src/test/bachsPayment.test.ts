import { beforeAll,describe,it,expect,vi } from "vitest";

beforeAll(() => { Object.assign(window.AbortSignal,{timeout:()=>undefined}); });
import { bachsBaseUrl,checkoutPayload,createBachsPaymentHandler,createBachsWebhookHandler,decimalAmount,minorAmount,orderAmountMinor,paymentEventResult,validCheckoutUrl,verifyBachsSignature,type PaymentOrder } from "../../docs/database/functions/_shared/bachsPayment";
import { createPaymentNotifier,paymentConfirmedEmail } from "../../docs/database/functions/_shared/externalOrderEmail";
import { externalOrderConfig } from "../../docs/database/functions/_shared/externalOrderConfig";
import { safeBachsCheckoutUrl } from "@/lib/bachsPayment";

const requestId="11111111-1111-4111-8111-111111111111";
const order: PaymentOrder={request_id:requestId,reference:"JD-TEST",claimed:false,status:"sent",currency:"NGN",subtotal_minor:28300000,shipping_minor:2900000,total_minor:31200000,contact_for_shipping:false,
 items:[{product_id:"linen-throw",name:"Heritage Linen Throw",quantity:1,unit_price_minor:28300000,line_total_minor:28300000}],
 order_status:"Awaiting Payment",payment_status:"Pending",created_at:"2026-12-14T00:00:00Z",
 customer:{name:"Fictional Customer",email:"guest@example.invalid",phone:"",address:"Fictional",city:"Afon",state:"Ekiti",postalCode:"",country:"Nigeria",notes:""},
 payment_attempt:1,gateway_reference:"JD-TEST",idempotency_key:`checkout-${requestId}-1`,payment_started:true};
const urls={successUrl:"https://shop.example/account?payment=returned",cancelUrl:"https://shop.example/account?payment=cancelled"};
const request=(body:unknown)=>new Request("https://example.invalid",{method:"POST",body:JSON.stringify(body)});

describe("Bachs server quote and hosted checkout",()=>{
 it("converts kobo to the provider's exact decimal string without floating point",()=>{
  expect(decimalAmount(31200000)).toBe("312000.00");expect(minorAmount("312000.00")).toBe(31200000);
  expect(minorAmount("0.05")).toBe(5);expect(()=>minorAmount("1.001")).toThrow();expect(()=>decimalAmount(1.5)).toThrow();
 });
 it("prices from the saved order and never accepts browser totals or card details",()=>{
  const body=checkoutPayload(order,urls);
  expect(body).toMatchObject({pricing:{currency:"NGN",amount:"312000.00"},reference:"JD-TEST",customer:{email:"guest@example.invalid"},metadata:{request_id:requestId}});
  expect(JSON.stringify(body)).not.toContain("card");expect(body.success_url).toBe(urls.successUrl);
 });
 it("chooses the sandbox from the secret without exposing it",()=>{expect(bachsBaseUrl("sk_sandbox_fictional")).toBe("https://sandbox-api.bachs.io");expect(()=>bachsBaseUrl("wrong")).toThrow();});
 it("accepts only Bachs-hosted HTTPS payment pages",()=>{
  expect(validCheckoutUrl("https://checkout.bachs.io/c/Test")).toBe(true);expect(safeBachsCheckoutUrl("https://evil.invalid/c/Test")).toBe("");
  expect(safeBachsCheckoutUrl("javascript:alert(1)")).toBe("");
 });
 it("accepts Bachs test pages but not look-alike addresses",()=>{
  expect(validCheckoutUrl("https://sandbox-checkout.bachs.io/c/Test")).toBe(true);
  expect(safeBachsCheckoutUrl("https://sandbox-checkout.bachs.io/c/Test")).toBe("https://sandbox-checkout.bachs.io/c/Test");
  for(const bad of ["https://sandbox-checkout.bachs.io.evil.invalid/c/Test","https://evil-checkout.bachs.io/c/Test","http://sandbox-checkout.bachs.io/c/Test"]) {
   expect(validCheckoutUrl(bad)).toBe(false);expect(safeBachsCheckoutUrl(bad)).toBe("");
  }
 });
 it("opens a sandbox page with an offset expiry and reports a safe code when Bachs refuses",async()=>{
  const save=vi.fn().mockResolvedValue(undefined);
  const base={apiKey:()=>"sk_sandbox_fictional",validateAccount:vi.fn(),hash:async()=>"a".repeat(64),begin:async()=>order,save,urls};
  const ok=await createBachsPaymentHandler({...base,fetch:vi.fn().mockResolvedValue(new Response(JSON.stringify({checkout_id:"chk_Test",checkout_url:"https://sandbox-checkout.bachs.io/c/Test",expires_at:"2099-01-01T00:00:00+00:00"}),{status:201}))},{})(request({request_id:requestId,tracking_token:"b".repeat(64)}));
  expect(ok.status).toBe(200);expect(save).toHaveBeenCalledWith(expect.objectContaining({p_checkout_url:"https://sandbox-checkout.bachs.io/c/Test"}));
  const refused=await createBachsPaymentHandler({...base,fetch:vi.fn().mockResolvedValue(new Response(JSON.stringify({error_code:"insufficient_scope",message:"secret detail"}),{status:403}))},{})(request({request_id:requestId,tracking_token:"b".repeat(64)}));
  const body=await refused.json();expect(body.code).toBe("bachs_403_insufficient_scope");expect(JSON.stringify(body)).not.toContain("secret detail");
 });
 it("creates one idempotent session from the saved total and saves its URL",async()=>{
  const save=vi.fn().mockResolvedValue(undefined),begin=vi.fn().mockResolvedValue(order);
  const provider=vi.fn().mockResolvedValue(new Response(JSON.stringify({checkout_id:"chk_Test",checkout_url:"https://checkout.bachs.io/c/Test",expires_at:"2099-01-01T00:00:00Z"}),{status:201}));
  const handle=createBachsPaymentHandler({apiKey:()=>"sk_sandbox_fictional",validateAccount:vi.fn(),hash:async()=>"a".repeat(64),begin,save,urls,fetch:provider},{});
  const response=await handle(request({request_id:requestId,tracking_token:"b".repeat(64),total:1,card:"should-not-be-read"}));
  expect(response.status).toBe(200);expect(await response.json()).toMatchObject({checkout_id:"chk_Test"});
  const [,init]=provider.mock.calls[0];expect(init.headers["Idempotency-Key"]).toBe(order.idempotency_key);
  expect(JSON.parse(init.body)).toMatchObject({pricing:{amount:"312000.00",currency:"NGN"}});expect(save).toHaveBeenCalledWith(expect.objectContaining({p_attempt:1,p_checkout_id:"chk_Test"}));
 });
 it("reuses a live page without calling Bachs again",async()=>{
  const provider=vi.fn();
  const handle=createBachsPaymentHandler({apiKey:()=>"sk_sandbox_fictional",validateAccount:vi.fn(),hash:async()=>"a".repeat(64),begin:async()=>({...order,payment_started:false,checkout_url:"https://checkout.bachs.io/c/Saved",checkout_id:"chk_Saved"}),save:vi.fn(),urls,fetch:provider},{});
  const response=await handle(request({request_id:requestId,tracking_token:"b".repeat(64)}));expect(response.status).toBe(200);expect(provider).not.toHaveBeenCalled();
 });
 it("does not turn a provider refusal into a failed or paid order",async()=>{
  const begin=vi.fn().mockResolvedValue(order),save=vi.fn();
  const handle=createBachsPaymentHandler({apiKey:()=>"sk_sandbox_fictional",validateAccount:vi.fn(),hash:async()=>"a".repeat(64),begin,save,urls,fetch:async()=>new Response(JSON.stringify({error_code:"VALIDATION_ERROR"}),{status:400})},{});
  expect((await handle(request({request_id:requestId,tracking_token:"b".repeat(64)}))).status).toBe(502);expect(save).not.toHaveBeenCalled();
 });
 it("requires private order access before creating a session",async()=>{
  const begin=vi.fn();
  const handle=createBachsPaymentHandler({apiKey:()=>"sk_sandbox_fictional",validateAccount:vi.fn(),hash:async()=>"a".repeat(64),begin,save:vi.fn(),urls},{});
  expect((await handle(request({request_id:requestId}))).status).toBe(401);expect(begin).not.toHaveBeenCalled();
 });
});

async function signedRequest(payload: unknown,secret="fictional-webhook-secret",timestamp=1_800_000_000) {
 const raw=JSON.stringify(payload);const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(`${timestamp}.${raw}`));
 const signature=[...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
 return {raw,header:`t=${timestamp},v1=${signature}`};
}
const event={id:"evt_Test1",type:"collection.succeeded",created_at:"2026-12-14T00:00:00Z",data:{checkout_id:"chk_Test",reference:"JD-TEST",charge_id:"ch_Test",status:"SUCCEEDED",amount:"312000.00",currency:"NGN"}};
describe("signed Bachs payment notifications",()=>{
 it("verifies the raw body, timestamp and every rotation signature",async()=>{
  const {raw,header}=await signedRequest(event);expect(await verifyBachsSignature(raw,header,"fictional-webhook-secret",1_800_000_000)).toBe(true);
  expect(await verifyBachsSignature(raw+" ",header,"fictional-webhook-secret",1_800_000_000)).toBe(false);
  expect(await verifyBachsSignature(raw,header,"fictional-webhook-secret",1_800_000_301)).toBe(false);
  expect(await verifyBachsSignature(raw,`${header},v1=${"0".repeat(64)}`,"fictional-webhook-secret",1_800_000_000)).toBe(true);
 });
 it("passes the exact kobo amount to atomic verification and sends the paid email",async()=>{
  const {raw,header}=await signedRequest(event);const record=vi.fn().mockResolvedValue({result:"paid",order:{...order,payment_status:"Paid",order_status:"Processing"}});const notify=vi.fn().mockResolvedValue(undefined);
  const handle=createBachsWebhookHandler({secret:()=>"fictional-webhook-secret",record,notify,nowSeconds:()=>1_800_000_000},{});
  const response=await handle(new Request("https://example.invalid",{method:"POST",body:raw,headers:{"X-Bachs-Signature-V2":header}}));
  expect(response.status).toBe(200);expect(record).toHaveBeenCalledWith(expect.objectContaining({p_amount_minor:31200000,p_currency:"NGN",p_reference:"JD-TEST"}));expect(notify).toHaveBeenCalledOnce();
 });
 it("accepts Bachs' real event: offset timestamp, with the customer-borne ₦2,000 fee taken off the ₦748,500 charge",async()=>{
  const real={id:"evt_dba57040b83a69d412f3a89cba9dbf5b",type:"collection.succeeded",created_at:"2026-12-14T16:47:01.596935+00:00",data:{charge_id:"ch_Test",checkout_id:"chk_um3acz40Shdke3Tx",reference:"JD-TEST",status:"SUCCEEDED",amount:"748500.00",currency:"NGN",settlement_amount:"746500.00",processing_fee:"2000.00",processing_fee_currency:"NGN",fee_bearer:"customer"}};
  const {raw,header}=await signedRequest(real);const record=vi.fn().mockResolvedValue({result:"paid"});
  const handle=createBachsWebhookHandler({secret:()=>"fictional-webhook-secret",record,nowSeconds:()=>1_800_000_000},{});
  const response=await handle(new Request("https://example.invalid",{method:"POST",body:raw,headers:{"X-Bachs-Signature-V2":header}}));
  expect(response.status).toBe(200);expect(record).toHaveBeenCalledWith(expect.objectContaining({p_amount_minor:74650000,p_currency:"NGN"}));
 });
 it("never takes a fee off when the shop bears it or the fee is unknown",()=>{
  expect(orderAmountMinor({amount:"75000.00",currency:"NGN",fee_bearer:"merchant",processing_fee:"1125.00",processing_fee_currency:"NGN"})).toBe(7500000);
  expect(orderAmountMinor({amount:"75000.00",currency:"NGN",fee_bearer:"customer",processing_fee:null,processing_fee_currency:null})).toBe(7500000);
  expect(orderAmountMinor({amount:"75000.00",currency:"NGN",fee_bearer:"customer",processing_fee:"5.00",processing_fee_currency:"USD"})).toBe(7500000);
 });
 it("sends the paid email from the database's flat reply, first time or on a resent event",async()=>{
  for (const result of ["paid","duplicate"]) {
   const {raw,header}=await signedRequest(event);const notify=vi.fn().mockResolvedValue(undefined);
   const handle=createBachsWebhookHandler({secret:()=>"fictional-webhook-secret",record:async()=>paymentEventResult({...order,payment_status:"Paid",order_status:"Processing",result}),notify,nowSeconds:()=>1_800_000_000},{});
   await handle(new Request("https://example.invalid",{method:"POST",body:raw,headers:{"X-Bachs-Signature-V2":header}}));
   expect(notify).toHaveBeenCalledWith(expect.objectContaining({request_id:requestId,payment_status:"Paid"}));
  }
  expect(paymentEventResult({result:"unmatched"})).toEqual({result:"unmatched"});
 });
 it("rejects forged or stale events before any order write",async()=>{
  const {raw}=await signedRequest(event);const record=vi.fn();
  const handle=createBachsWebhookHandler({secret:()=>"fictional-webhook-secret",record,nowSeconds:()=>1_800_000_000},{});
  const response=await handle(new Request("https://example.invalid",{method:"POST",body:raw,headers:{"X-Bachs-Signature-V2":`t=1800000000,v1=${"0".repeat(64)}`}}));
  expect(response.status).toBe(400);expect(record).not.toHaveBeenCalled();
 });
 it("does not send payment-confirmed email for a declined attempt",async()=>{
  const failed={...event,type:"collection.failed",data:{...event.data,status:"FAILED"}};const {raw,header}=await signedRequest(failed);const notify=vi.fn();
  const handle=createBachsWebhookHandler({secret:()=>"fictional-webhook-secret",record:async()=>({result:"failed",order:{...order,payment_status:"Failed"}}),notify,nowSeconds:()=>1_800_000_000},{});
  const response=await handle(new Request("https://example.invalid",{method:"POST",body:raw,headers:{"X-Bachs-Signature-V2":header}}));expect(response.status).toBe(200);expect(notify).not.toHaveBeenCalled();
 });
});
describe("payment-confirmed customer email",()=>{
 it("shows the saved naira payment and escapes customer text",()=>{
  const message=paymentConfirmedEmail(externalOrderConfig.orderEmail,{...order.customer,name:"<script>x</script>"},order);
  expect(message.subject).toContain("JD-TEST");expect(message.textContent).toContain("Paid: ₦312,000.00");expect(message.htmlContent).not.toContain("<script>x</script>");
 });
 it("never sends a second payment email when the order kind was already claimed",async()=>{
  const send=vi.fn();const claim=vi.fn().mockResolvedValue(false);const finish=vi.fn();
  await createPaymentNotifier({config:externalOrderConfig.orderEmail,contactMessage:"Contact",send,claim,finish})({request_id:requestId,order:order.customer,reserved:order});
  expect(claim).toHaveBeenCalledWith(requestId,"payment_confirmed");expect(send).not.toHaveBeenCalled();expect(finish).not.toHaveBeenCalled();
 });
});

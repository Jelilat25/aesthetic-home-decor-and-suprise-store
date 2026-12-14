import { z } from "zod";
import type { OrderCustomer, ReservedRequest } from "./processOrder.ts";

export interface PaymentAccount { id: string; email: string }
export interface PaymentOrder extends ReservedRequest {
 request_id: string; order_status: string; payment_status: string; created_at: string;
 customer: OrderCustomer; payment_attempt: number; gateway_reference: string; idempotency_key: string;
 checkout_id?: string | null; checkout_url?: string | null; expires_at?: string | null; payment_started: boolean;
}
export interface PaymentUrls { successUrl: string; cancelUrl: string }

/** Bachs uses decimal strings, never minor units, at its API boundary. */
export function decimalAmount(minor: number): string {
 if (!Number.isSafeInteger(minor) || minor <= 0) throw new Error("bad_amount");
 return `${Math.floor(minor / 100)}.${String(minor % 100).padStart(2,"0")}`;
}
export function minorAmount(amount: string): number {
 const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
 if (!match) throw new Error("bad_amount");
 const value = BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2,"0") || "0");
 if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("bad_amount");
 return Number(value);
}
export function bachsBaseUrl(apiKey: string): string {
 if (apiKey.startsWith("sk_sandbox_")) return "https://sandbox-api.bachs.io";
 if (apiKey.startsWith("sk_live_")) return "https://api.bachs.io";
 throw new Error("Payment key is not configured.");
}
/** Bachs serves hosted pages from one host for live and one for sandbox. */
export const BACHS_CHECKOUT_HOSTS = ["checkout.bachs.io","sandbox-checkout.bachs.io"];
export function validCheckoutUrl(value: unknown): value is string {
 try { const url = new URL(String(value)); return url.protocol === "https:" && BACHS_CHECKOUT_HOSTS.includes(url.hostname); }
 catch { return false; }
}
export function checkoutPayload(order: PaymentOrder, urls: PaymentUrls) {
 return {
  pricing: { currency: order.currency, amount: decimalAmount(order.total_minor) },
  customer: { email: order.customer.email, name: order.customer.name, phone_number: order.customer.phone || undefined },
  reference: order.gateway_reference,
  success_url: urls.successUrl,
  cancel_url: urls.cancelUrl,
  metadata: { request_id: order.request_id, order_reference: order.reference },
  expires_in_minutes: 60,
 };
}

const paymentInput = z.object({
 request_id: z.string().uuid(), account_token: z.string().min(1).max(12000).optional(),
 tracking_token: z.string().regex(/^[a-f0-9]{64}$/).optional(),
});
const checkoutResponse = z.object({
 checkout_id: z.string().regex(/^chk_[A-Za-z0-9]+$/).max(100),
 checkout_url: z.string().max(2000), expires_at: z.string().datetime({ offset: true }),
}).passthrough();
const reply = (body: unknown, status: number, cors: Record<string,string>) => new Response(JSON.stringify(body), {
 status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

export interface CreatePaymentDependencies {
 apiKey(): string | undefined;
 validateAccount(token: unknown): Promise<PaymentAccount | null>;
 hash(value: string): Promise<string>;
 begin(args: { p_request_id: string; p_account_user_id: string | null; p_tracking_hash: string | null }): Promise<PaymentOrder>;
 save(args: { p_request_id: string; p_attempt: number; p_checkout_id: string; p_checkout_url: string; p_expires_at: string }): Promise<void>;
 urls: PaymentUrls;
 fetch?: typeof fetch;
}
export function createBachsPaymentHandler(deps: CreatePaymentDependencies, cors: Record<string,string>) {
 return async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Use POST." },405,cors);
  let body: unknown;
  try { const text = await req.text(); if (text.length > 16384) return reply({ error: "Request too large." },413,cors); body = JSON.parse(text); }
  catch { return reply({ error: "Send JSON." },400,cors); }
  const parsed = paymentInput.safeParse(body);
  if (!parsed.success) return reply({ error: "Check the payment request." },400,cors);
  let account: PaymentAccount | null = null;
  if (parsed.data.account_token) {
   try { account = await deps.validateAccount(parsed.data.account_token); } catch { return reply({ error: "Please sign in again." },401,cors); }
   if (!account) return reply({ error: "Please sign in again." },401,cors);
  }
  const trackingHash = parsed.data.tracking_token ? await deps.hash(parsed.data.tracking_token) : null;
  if (!account && !trackingHash) return reply({ error: "Use your private order access or sign in." },401,cors);
  let order: PaymentOrder;
  try {
   order = await deps.begin({ p_request_id: parsed.data.request_id, p_account_user_id: account?.id ?? null, p_tracking_hash: trackingHash });
   if (!order?.request_id || !Number.isSafeInteger(order.total_minor)) throw new Error("bad_payment_order");
  } catch (error) {
   const message = error instanceof Error ? error.message : "";
   if (message.includes("payment_access_denied")) return reply({ error: "This payment does not belong to your accessible orders.", code: "access" },403,cors);
   if (message.includes("payment_unavailable")) return reply({ error: "This order is not ready for online payment.", code: "not_ready" },409,cors);
   if (message.includes("payment_needs_review")) return reply({ error: "This payment needs review. Please contact the shop before trying again.", code: "needs_review" },202,cors);
   console.error(`Starting payment failed: ${message.slice(0,80)}`);
   return reply({ error: "Payment is briefly unavailable. Your order is safe; please try again.", code: "start_failed" },503,cors);
  }
  if (order.payment_status === "Paid") return reply({ payment_status: "Paid" },200,cors);
  if (!order.payment_started && validCheckoutUrl(order.checkout_url)) {
   return reply({ checkout_url: order.checkout_url, checkout_id: order.checkout_id, payment_status: order.payment_status },200,cors);
  }
  const apiKey = deps.apiKey();
  if (!apiKey) return reply({ error: "Online payment is not configured yet. Your order is safe.", code: "key_missing" },503,cors);
  try {
   const response = await (deps.fetch ?? fetch)(`${bachsBaseUrl(apiKey)}/v1/checkout-sessions`, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json", "Idempotency-Key": order.idempotency_key },
    body: JSON.stringify(checkoutPayload(order,deps.urls)),
   });
   if (!response.ok) {
    const detail = await response.text();
    let code = "provider_error";
    try { const parsedError = JSON.parse(detail); if (typeof parsedError.error_code === "string") code = parsedError.error_code.slice(0,100); } catch { /* Safe generic code. */ }
    console.error(`Bachs checkout refused [${response.status}]: ${code}`);
    // Only a short safe code leaves the server; never the provider's message or the key.
    return reply({ error: "Bachs could not open the payment page. Your order is safe; please try again.", code: `bachs_${response.status}_${code.replace(/[^A-Za-z0-9_]/g,"")}` },502,cors);
   }
   const checkout = checkoutResponse.safeParse(await response.json());
   if (!checkout.success || !validCheckoutUrl(checkout.data.checkout_url) || new Date(checkout.data.expires_at).getTime() <= Date.now()) {
    console.error("Bachs checkout response was not in the expected shape.");
    return reply({ error: "The payment response needs review. Please retry with the same order.", code: "bad_response" },503,cors);
   }
   try { await deps.save({ p_request_id: order.request_id, p_attempt: order.payment_attempt,
    p_checkout_id: checkout.data.checkout_id, p_checkout_url: checkout.data.checkout_url, p_expires_at: checkout.data.expires_at }); }
   catch (error) {
    console.error(`Saving the Bachs page failed: ${error instanceof Error ? error.message.slice(0,80) : "unknown"}`);
    return reply({ error: "The payment page could not be saved. Retry from this same order.", code: "save_failed" },503,cors);
   }
   return reply({ checkout_url: checkout.data.checkout_url, checkout_id: checkout.data.checkout_id, payment_status: order.payment_status },200,cors);
  } catch {
   return reply({ error: "The payment result is uncertain. Retry from this same order; do not place another order.", code: "bachs_unreachable" },503,cors);
  }
 };
}

/** Verifies X-Bachs-Signature-V2 against the raw body and rejects old events. */
export async function verifyBachsSignature(rawBody: string, header: string, secret: string, nowSeconds = Math.floor(Date.now()/1000)): Promise<boolean> {
 const parts = header.split(",").map(part => part.trim().split(/=(.*)/s));
 const timestampText = parts.find(part => part[0] === "t")?.[1] ?? "";
 const timestamp = Number(timestampText);
 const signatures = parts.filter(part => part[0] === "v1").map(part => part[1]).filter(value => /^[a-f0-9]{64}$/.test(value));
 if (!/^\d+$/.test(timestampText) || !Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > 300 || !signatures.length || !secret) return false;
 const key = await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{ name: "HMAC", hash: "SHA-256" },false,["sign"]);
 const digest = await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(`${timestamp}.${rawBody}`));
 const expected = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2,"0")).join("");
 const equal = (a: string,b: string) => { let difference = 0; for (let i=0;i<64;i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i); return difference === 0; };
 return signatures.some(signature => equal(expected,signature));
}

const webhookEvent = z.object({
 id: z.string().regex(/^evt_[A-Za-z0-9]+$/).max(100),
 type: z.enum(["collection.succeeded","collection.failed"]),
 created_at: z.string().datetime({ offset: true }), organization_id: z.string().max(100).optional(),
 data: z.object({
  checkout_id: z.string().regex(/^chk_[A-Za-z0-9]+$/).max(100).nullable(),
  reference: z.string().max(128).nullable(), charge_id: z.string().max(100).nullable().optional(),
  status: z.string().max(30), amount: z.string().max(50), currency: z.string().regex(/^[A-Z]{3}$/),
  fee_bearer: z.string().max(30).nullable().optional(), processing_fee: z.string().max(50).nullable().optional(),
  processing_fee_currency: z.string().max(10).nullable().optional(),
 }).passthrough(),
}).passthrough();
/** The order's share of a charge in minor units. When the customer bears the Bachs
 * fee, Bachs adds it on top of the order total, so it is taken off before the saved
 * total is compared. An unknown or foreign-currency fee leaves the amount unchanged,
 * which then fails the exact-total check instead of being guessed. */
export function orderAmountMinor(data: { amount: string; currency: string; fee_bearer?: string | null; processing_fee?: string | null; processing_fee_currency?: string | null }): number {
 const charged = minorAmount(data.amount);
 if (data.fee_bearer !== "customer" || data.processing_fee == null || data.processing_fee_currency !== data.currency) return charged;
 const fee = minorAmount(data.processing_fee);
 if (fee >= charged) throw new Error("bad_amount");
 return charged - fee;
}
export interface WebhookResult { result: string; order?: PaymentOrder }
/** The database returns the order's fields beside `result` in one flat object;
 * this shapes it so a verified payment carries its order to the email step. */
export function paymentEventResult(data: unknown): WebhookResult {
 const row = (data ?? {}) as Record<string,unknown>;
 const result = typeof row.result === "string" ? row.result : "unknown";
 return typeof row.request_id === "string" ? { result, order: row as unknown as PaymentOrder } : { result };
}
export interface PaymentWebhookDependencies {
 secret(): string | undefined;
 record(args: Record<string,unknown>): Promise<WebhookResult>;
 notify?(order: PaymentOrder): Promise<void>;
 nowSeconds?(): number;
}
export function createBachsWebhookHandler(deps: PaymentWebhookDependencies, cors: Record<string,string>) {
 return async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Use POST." },405,cors);
  const secret = deps.secret();
  if (!secret) return reply({ error: "Webhook is not configured." },503,cors);
  const raw = await req.text();
  if (raw.length > 100000) return reply({ error: "Request too large." },413,cors);
  if (!await verifyBachsSignature(raw,req.headers.get("X-Bachs-Signature-V2") ?? "",secret,deps.nowSeconds?.())) {
   return reply({ error: "Invalid signature." },400,cors);
  }
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return reply({ error: "Invalid event." },400,cors); }
  const event = webhookEvent.safeParse(json);
  if (!event.success) return reply({ error: "Invalid event." },400,cors);
  let amount: number;
  try { const d = event.data.data; amount = orderAmountMinor({ amount: d.amount as string, currency: d.currency as string, fee_bearer: d.fee_bearer, processing_fee: d.processing_fee, processing_fee_currency: d.processing_fee_currency }); } catch { return reply({ error: "Invalid amount." },400,cors); }
  try {
   const saved = await deps.record({
    p_event_id: event.data.id, p_event_type: event.data.type, p_event_created_at: event.data.created_at,
    p_checkout_id: event.data.data.checkout_id, p_reference: event.data.data.reference,
    p_charge_id: event.data.data.charge_id ?? null, p_gateway_status: event.data.data.status,
    p_amount_minor: amount, p_currency: event.data.data.currency,
   });
   if (saved.order?.payment_status === "Paid") {
    try { await deps.notify?.(saved.order); } catch { /* A customer email never reverses a verified payment. */ }
   }
   return reply({ received: true, result: saved.result },200,cors);
  } catch { return reply({ error: "Payment processing failed; retry this event." },503,cors); }
 };
}

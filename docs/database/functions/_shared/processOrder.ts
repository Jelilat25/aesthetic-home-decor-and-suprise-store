import { z } from "zod";

const customerSchema = z.object({
  name: z.string().trim().min(1).max(200), email: z.string().trim().email().max(254),
  phone: z.string().trim().max(80).default(""), address: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(200), state: z.string().trim().max(100).default(""),
  postalCode: z.string().trim().max(40).default(""), country: z.string().trim().min(1).max(100),
  notes: z.string().trim().max(2000).default(""),
});
export type OrderCustomer = z.infer<typeof customerSchema>;
const inputSchema = z.object({
  request_id: z.string().uuid(), order: customerSchema,
  items: z.array(z.object({ product_id: z.string().trim().min(1).max(64), quantity: z.number().int().min(1).max(999) })).min(1).max(50),
});
export interface ShippingConfig {
  contactForAllShipping: boolean; freeShippingOver: number; contactMessage: string;
  statePrices: Record<string, number | "contact">; extras: Record<string, number>;
}
export interface ReservedRequest {
  claimed: boolean; reference: string; status: "sending" | "sent" | "failed" | "uncertain";
  currency: string; subtotal_minor: number; shipping_minor: number; total_minor: number; contact_for_shipping: boolean;
  items: { product_id: string; quantity: number; name: string; unit_price_minor: number; line_total_minor: number }[];
}
export interface OrderDependencies {
  authorize(req: Request): Promise<boolean>;
  reserve(args: Record<string, unknown>): Promise<ReservedRequest>;
  finish(id: string, outcome: "sent" | "failed" | "uncertain"): Promise<void>;
  sendEmail(body: Record<string, unknown>): Promise<"sent" | "failed" | "uncertain">;
  fingerprint(value: string): Promise<string>;
  shipping: ShippingConfig;
  /** Optional customer email after the owner's order email is accepted. Must never fail the order. */
  notifyCustomer?(info: { request_id: string; order: OrderCustomer; reserved: ReservedRequest }): Promise<void>;
}

/** Authenticated preparation/testing only; guest cutover is not enabled. */
export function createOrderHandler(deps: OrderDependencies, headers: Record<string,string>) {
  const reply = (body: unknown, status=200) => new Response(JSON.stringify(body), {
    status, headers: { ...headers, "Content-Type": "application/json" },
  });
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response("ok", { headers });
    if (req.method !== "POST") return reply({error:"Use POST."},405);
    try {
      if (!await deps.authorize(req)) return reply({error:"Sign-in or the project's offered test authorization is required."},401);
    } catch { return reply({error:"Authorization could not be verified."},401); }
    let body: unknown;
    try {
      const text = await req.text();
      if (text.length > 16384) return reply({error:"Request too large."},413);
      body = JSON.parse(text);
    } catch { return reply({error:"Send JSON."},400); }
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) return reply({error:"Check the request ID, customer details and item quantities."},400);
    const { request_id, order } = parsed.data;
    const totals = new Map<string, number>();
    for (const item of parsed.data.items) totals.set(item.product_id,(totals.get(item.product_id)??0)+item.quantity);
    if ([...totals.values()].some(q=>q>999)) return reply({error:"An item quantity is not allowed."},400);
    const items = [...totals].sort(([a],[b])=>a.localeCompare(b)).map(([product_id,quantity])=>({product_id,quantity}));
    const config = deps.shipping;
    const base = Object.prototype.hasOwnProperty.call(config.statePrices,order.state) ? config.statePrices[order.state] : undefined;
    const contact = config.contactForAllShipping || order.country.toLowerCase() !== "nigeria" || base === undefined || base === "contact";
    const shipping = { contact, base_minor: typeof base === "number" ? Math.round(base*100) : 0,
      free_over_minor: Math.round(config.freeShippingOver*100),
      extras: Object.fromEntries(Object.entries(config.extras).map(([id,amount])=>[id,Math.round(amount*100)])) };
    let reserved: ReservedRequest;
    try {
      const fingerprint = await deps.fingerprint(JSON.stringify({order,items}));
      reserved = await deps.reserve({p_request_id:request_id,p_fingerprint:fingerprint,p_items:items,p_customer:order,p_shipping:shipping});
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("not_available")) return reply({error:"Some items in your bag are no longer available."},409);
      if (message.includes("request_conflict")) return reply({error:"This request ID belongs to different details. Keep the original ID only for unchanged retries."},409);
      return reply({error:"The order could not be prepared. Retry with the same request ID."},503);
    }
    const response = {order_id:reserved.reference,request_id,payment_status:"Pending"};
    const notify = async () => { try { await deps.notifyCustomer?.({request_id,order,reserved}); } catch { /* Never fails the order. */ } };
    if (!reserved.claimed) {
      if (reserved.status === "sent") { await notify(); return reply(response); }
      if (reserved.status === "failed") return reply({...response,error:"This request failed and its stock was restored."},502);
      return reply({...response,error:"This request is being checked. Do not submit a new request ID."},202);
    }
    let outcome: "sent" | "failed" | "uncertain";
    try {
      const sign = ({USD:"$",NGN:"₦"} as Record<string,string>)[reserved.currency] ?? `${reserved.currency} `;
      const money = (minor: number) => `${sign}${(minor/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
      outcome = await deps.sendEmail({ _subject:`New order ${reserved.reference}`, orderId:reserved.reference,
        ...order, items:reserved.items.map(i=>`${i.name} × ${i.quantity} @ ${money(i.unit_price_minor)} = ${money(i.line_total_minor)}`).join("\n"),
        subtotal:money(reserved.subtotal_minor), shipping:reserved.contact_for_shipping ? config.contactMessage : money(reserved.shipping_minor),
        total:money(reserved.total_minor)+(reserved.contact_for_shipping ? " + shipping (to be confirmed)" : ""), payment_status:"Pending" });
    } catch { outcome="uncertain"; }
    try { await deps.finish(request_id,outcome); }
    catch { return reply({...response,error:"The result needs checking. Do not submit a new request ID."},202); }
    if (outcome === "sent") { await notify(); return reply(response); }
    if (outcome === "failed") return reply({...response,error:"The email was rejected and your stock was restored."},502);
    return reply({...response,error:"Email delivery is uncertain. Do not submit a new request ID."},202);
  };
}
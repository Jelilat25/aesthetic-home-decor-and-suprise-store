import type { ValidatedAccount } from "./accountAuthority.ts";

export interface StockLine { product_id: string; quantity: number; starting_stock: number }
export interface ShopCheckoutDependencies {
  validateAccount(token: unknown): Promise<ValidatedAccount | null>;
  fingerprint(text: string): Promise<string>;
  token(id: string): Promise<string>;
  reserve(args: Record<string, unknown>): Promise<{ claimed: boolean; reference: string; status: string }>;
  finish(id: string, outcome: string): Promise<void>;
  email(url: string, body: Record<string, string>): Promise<"sent" | "failed" | "uncertain">;
}
const fields = ["name","email","phone","address","city","state","postalCode","country","notes","items","subtotal","shipping","total"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** The existing Cloud checkout, with atomic persistence and retry protection.
 * Prices remain request quotes, not payment verification. */
export function createShopCheckout(deps: ShopCheckoutDependencies, cors: Record<string,string>) {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  return async (req: Request) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return json({ error: "Use POST." },405);
    let body: Record<string,unknown>;
    try { const text = await req.text(); if (text.length > 40000) return json({error:"Request too large."},413); body = JSON.parse(text); }
    catch { return json({error:"Send the order as JSON."},400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({error:"Check the order."},400);
    const url = String(body.formspree_url ?? "");
    if (!/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]{4,20}$/.test(url)) return json({error:"The order email form is not valid."},400);
    const id = body.request_id === undefined ? crypto.randomUUID() : String(body.request_id);
    if (!uuid.test(id)) return json({error:"Check the request ID."},400);
    const rawLines = Array.isArray(body.items) ? body.items : [];
    if (!rawLines.length || rawLines.length > 50) return json({error:"The order needs at least one item."},400);
    const merged = new Map<string,StockLine>();
    for (const raw of rawLines) {
      const product_id = typeof raw?.product_id === "string" ? raw.product_id.trim() : "";
      const quantity = Number(raw?.quantity), starting_stock = Number(raw?.starting_stock ?? 0);
      if (!product_id || product_id.length > 64 || !Number.isInteger(quantity) || quantity < 1 || quantity > 999 ||
        !Number.isInteger(starting_stock) || starting_stock < 0 || starting_stock > 999) return json({error:"Check the items and quantities."},400);
      const previous = merged.get(product_id);
      const sum = quantity + (previous?.quantity ?? 0);
      if (sum > 999) return json({error:"An item quantity is not allowed."},400);
      merged.set(product_id,{ product_id, quantity: sum, starting_stock: previous?.starting_stock ?? starting_stock });
    }
    const lines = [...merged.values()].sort((a,b) => a.product_id.localeCompare(b.product_id));
    const rawOrder = body.order && typeof body.order === "object" ? body.order as Record<string,unknown> : {};
    const order: Record<string,string> = {};
    for (const field of fields) if (typeof rawOrder[field] === "string" || typeof rawOrder[field] === "number") order[field] = String(rawOrder[field]).slice(0,2000);
    order.email = (order.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email) || !order.name?.trim()) return json({error:"Your name and email are needed."},400);
    let account: ValidatedAccount | null = null;
    if (body.account_token) {
      account = await deps.validateAccount(body.account_token);
      if (!account) return json({error:"Please sign in again, or sign out to order as a guest."},401);
      // A shared browser's session must not identify a different checkout email.
      if (account.email.trim().toLowerCase() !== order.email) account = null;
    }
    try {
      const tracking_token = await deps.token(id);
      const fingerprint = await deps.fingerprint(JSON.stringify({ order,lines,url,accountId:account?.id ?? null }));
      const reference = `JD-${new Date().toISOString().slice(2,10).replace(/-/g,"")}-${id.replace(/-/g,"").toUpperCase()}`;
      const reserved = await deps.reserve({p_id:id,p_reference:reference,p_fingerprint:fingerprint,
        p_tracking_hash:await deps.fingerprint(tracking_token),p_snapshot:order,p_lines:lines,p_account_user_id:account?.id ?? null});
      const response = {order_id:reserved.reference,request_id:id,tracking_token,payment_status:"Pending"};
      if (!reserved.claimed) {
        if (reserved.status === "sent") return json(response);
        if (reserved.status === "failed") return json({error:"This request was not sent and its stock was restored."},502);
        return json({...response,needs_review:true},202);
      }
      let outcome: "sent" | "failed" | "uncertain";
      try { outcome = await deps.email(url,{_subject:`New order ${reserved.reference}`,orderId:reserved.reference,...order}); }
      catch { outcome = "uncertain"; }
      try { await deps.finish(id,outcome); }
      catch { return json({...response,needs_review:true},202); }
      if (outcome === "failed") return json({error:"Your order could not be sent; its stock was restored."},502);
      return json({...response,needs_review:outcome !== "sent"},outcome === "sent" ? 200 : 202);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("not_available")) return json({error:"Some items in your bag are no longer available."},409);
      if (message.includes("request_conflict")) return json({error:"This request belongs to different details."},409);
      return json({error:"Your order could not be checked. Retry with the same request ID."},503);
    }
  };
}
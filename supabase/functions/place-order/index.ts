// =============================================================================
//  PLACE ORDER — the only thing that changes stock when a customer buys
// =============================================================================
//  The site calls this instead of posting the order straight to email.
//  It does four things, in this order:
//
//    1. CHECK + TAKE  — asks the database to remove every item's quantity
//       from product_stock. All items or none: if one is gone, nothing is
//       taken and the customer is told which one.
//    2. EMAIL         — sends the order (details + items + totals) to the
//       owner's Formspree address.
//    3. ROLL BACK     — if the email fails, the stock is put back so nothing
//       is lost by mistake.
//    4. REPLY         — gives the site the order number to show the customer.
//
//  Why it lives here and not in the browser: a customer's browser can be
//  edited by the customer. Stock counts and order numbers are decided on the
//  server, where they can't be tampered with.
//
//  The Formspree address comes from the site's own settings
//  (src/content/siteContent.ts -> contactContent.formspreeUrl) and is only
//  accepted when it is a real https://formspree.io/f/... address.
// =============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const FORMSPREE_URL = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]{4,20}$/;
const MAX_LINES = 50;
const MAX_QTY = 999;
const ORDER_ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Order number like JD-261211-VNQZ6A: JD + date + 6 random characters. */
const makeOrderId = (now = new Date(), rand: () => number = Math.random) => {
  const date = now.toISOString().slice(2, 10).replace(/-/g, "");
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += ORDER_ID_CHARS[Math.floor(rand() * ORDER_ID_CHARS.length)];
  }
  return `JD-${date}-${code}`;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/** The newer API keys are plain strings, not JWTs, so they go in `apikey`. */
function keyAwareFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) new Headers(init.headers).forEach((v, k) => headers.set(k, v));
    if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

interface Item {
  product_id: string;
  quantity: number;
  starting_stock: number;
}

/** Add up repeated lines so "chair x1, chair x2" is checked as chair x3. */
const mergeLines = (items: Item[]): Item[] => {
  const totals = new Map<string, Item>();
  for (const item of items) {
    const seen = totals.get(item.product_id);
    if (seen) {
      seen.quantity = Math.min(MAX_QTY, seen.quantity + item.quantity);
    } else {
      totals.set(item.product_id, { ...item });
    }
  }
  return [...totals.values()];
};

const textFields = [
  "name",
  "email",
  "phone",
  "address",
  "city",
  "state",
  "postalCode",
  "country",
  "notes",
  "items",
  "subtotal",
  "shipping",
  "total",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Send the order as JSON." }, 400);
  }

  // --- 1. check what we were sent -------------------------------------------
  const formspreeUrl = String(body.formspree_url ?? "");
  if (!FORMSPREE_URL.test(formspreeUrl)) {
    return json({ error: "The email address for orders is not a valid Formspree link." }, 400);
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0 || rawItems.length > MAX_LINES) {
    return json({ error: "The order needs at least one item." }, 400);
  }

  const items: Item[] = [];
  for (const raw of rawItems) {
    const line = (raw ?? {}) as Record<string, unknown>;
    const productId = typeof line.product_id === "string" ? line.product_id.trim() : "";
    const quantity = Number(line.quantity);
    const startingStock = Number(line.starting_stock ?? 0);
    if (!productId || productId.length > 64) return json({ error: "An item is not recognised." }, 400);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
      return json({ error: "An item quantity is not allowed." }, 400);
    }
    if (!Number.isInteger(startingStock) || startingStock < 0 || startingStock > MAX_QTY) {
      return json({ error: "An item stock number is not allowed." }, 400);
    }
    items.push({ product_id: productId, quantity, starting_stock: startingStock });
  }

  const rawOrder = (body.order ?? {}) as Record<string, unknown>;
  const order: Record<string, string> = {};
  for (const field of textFields) {
    const value = rawOrder[field];
    if (typeof value === "string" || typeof value === "number") {
      order[field] = String(value).slice(0, 2000);
    }
  }
  if (!order.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email)) {
    return json({ error: "An email address is needed for the order." }, 400);
  }

  // --- 2. take the stock out (all items or none) ----------------------------
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { global: { fetch: keyAwareFetch(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!) } },
  );

  const lines = mergeLines(items);
  const taken = await supabase.rpc("adjust_stock", { p_items: lines, p_take: true });
  if (taken.error) {
    const message = String(taken.error.message ?? "");
    if (message.includes("not_available")) {
      return json({ error: "Some items in your bag are no longer available." }, 409);
    }
    if (message.includes("bad_line") || message.includes("no_items")) {
      return json({ error: "The order could not be checked." }, 400);
    }
    return json({ error: "The order could not be saved. Please try again." }, 500);
  }

  // --- 3. email the order; put the stock back if the email fails ------------
  const orderId = makeOrderId();
  try {
    const sent = await fetch(formspreeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ _subject: `New order ${orderId}`, orderId, ...order }),
    });
    if (!sent.ok) throw new Error(`email failed: ${sent.status}`);
  } catch (err) {
    console.error("place-order: email step failed, putting stock back", err);
    await supabase.rpc("adjust_stock", { p_items: lines, p_take: false });
    return json({ error: "Your order could not be sent. Please try again." }, 502);
  }

  // --- 4. tell the site the order number ------------------------------------
  return json({ order_id: orderId });
});

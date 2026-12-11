/* Shipping and order-number rules (edit fees in src/data/shipping.ts). */
import { products, type Product } from "@/data/products";
import { shippingSettings, statePrices } from "@/data/shipping";
import { currentProduct, stockLeft, type Line } from "@/lib/shop";

export type ShippingResult = { kind: "fee"; amount: number } | { kind: "contact" };

export interface ShippingInput {
  country: string;
  state: string;
  subtotal: number;
  lines: Line[];
}

export const isNigeria = (country: string) => country.trim().toLowerCase() === "nigeria";

export const shippingFor = (
  { country, state, subtotal, lines }: ShippingInput,
  settings = shippingSettings,
  prices = statePrices,
  list: Product[] = products,
): ShippingResult => {
  if (settings.contactForAllShipping || !isNigeria(country)) return { kind: "contact" };
  const base = prices[state];
  if (base === undefined || base === "contact") return { kind: "contact" };
  const extra = lines.reduce((s, l) => {
    const p = currentProduct(l.productId, list);
    return s + (p?.shippingExtra ?? 0) * Math.min(l.quantity, stockLeft(l.productId, list));
  }, 0);
  const free = settings.freeShippingOver > 0 && subtotal >= settings.freeShippingOver;
  return { kind: "fee", amount: (free ? 0 : base) + extra };
};

/** Unique order number like JD-261211-K7Q2XM (date + random letters).
 *  The order function on the server makes the real one (see
 *  supabase/functions/place-order/index.ts); this is the same shape, kept for
 *  anything that needs a reference number before an order is placed. */
export const makeOrderId = (now = new Date(), rand: () => number = Math.random) => {
  const d = now.toISOString().slice(2, 10).replace(/-/g, "");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(rand() * chars.length)];
  return `JD-${d}-${code}`;
};

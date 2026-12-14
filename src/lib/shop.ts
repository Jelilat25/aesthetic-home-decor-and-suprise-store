import { shopCurrency } from "@/content/siteContent";
/* SHOP RULES — stock and sale prices (you normally don't edit this file).
 *  - How many of each product you have: the live count in the `product_stock`
 *    table in your backend, which changes by itself when an order is confirmed.
 *    The `stock:` line on each product in src/data/products.ts is the starting
 *    number, used until the backend numbers arrive.
 *  - Sale prices: `salePercent:` on a product, or `storeSale.percentOff`
 *    in src/data/products.ts for a whole-shop sale.
 */
import { products, storeSale, type Product } from "@/data/products";
import { liveStockFor } from "@/lib/liveStock";

/** The live product from the catalogue (bags and wishlists keep old copies). */
export const currentProduct = (id: string, list: Product[] = products) =>
  list.find((p) => p.id === id);

/** How many can still be bought: the live count from the backend when we have
 *  it, otherwise the `stock:` line in the products file. Missing product = 0. */
export const stockLeft = (id: string, list: Product[] = products) => {
  const p = currentProduct(id, list);
  if (!p) return 0;
  const online = liveStockFor(id);
  const starting = Math.floor(p.stock ?? 10);
  return Math.max(0, online ?? starting);
};

export const isAvailable = (id: string, list: Product[] = products) =>
  stockLeft(id, list) > 0;

/** Percent off for a product: the bigger of its own sale and the shop-wide sale. */
export const discountPercent = (p: Product, shopPercent = storeSale.percentOff) => {
  const pct = Math.max(p.salePercent ?? 0, shopPercent ?? 0);
  return Math.min(100, Math.max(0, pct));
};

/** Price the customer pays for one item, rounded to cents. */
export const salePrice = (p: Product, shopPercent = storeSale.percentOff) =>
  Math.round(p.price * (100 - discountPercent(p, shopPercent))) / 100;

export interface Line { productId: string; quantity: number }

/** Bag total: unavailable items count 0, quantities above stock are capped. */
export const bagSubtotal = (
  lines: Line[],
  list: Product[] = products,
  shopPercent = storeSale.percentOff,
) =>
  Math.round(
    lines.reduce((sum, l) => {
      const p = currentProduct(l.productId, list);
      if (!p) return sum;
      const qty = Math.min(l.quantity, stockLeft(l.productId, list));
      return sum + salePrice(p, shopPercent) * 100 * qty;
    }, 0),
  ) / 100;

/** Signs for the currencies an order may be recorded in. */
export const currencySigns: Record<string, string> = { USD: "$", NGN: "₦" };
/** Shows an amount in the shop's currency, or in the currency a past order was recorded in. */
export const money = (n: number, currency: string = shopCurrency) =>
  `${currencySigns[currency] ?? `${currency} `}${n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

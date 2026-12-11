/* SHOP RULES — stock and sale prices (you normally don't edit this file).
 *  - How many of each product you have: the `stock:` line on each product
 *    in src/data/products.ts.
 *  - Sale prices: `salePercent:` on a product, or `storeSale.percentOff`
 *    in src/data/products.ts for a whole-shop sale.
 */
import { products, storeSale, type Product } from "@/data/products";

/** The live product from the catalogue (bags and wishlists keep old copies). */
export const currentProduct = (id: string, list: Product[] = products) =>
  list.find((p) => p.id === id);

/** How many can still be bought. Missing product = 0. No stock line = 10. */
export const stockLeft = (id: string, list: Product[] = products) => {
  const p = currentProduct(id, list);
  if (!p) return 0;
  return Math.max(0, Math.floor(p.stock ?? 10));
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

export const money = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

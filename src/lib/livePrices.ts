/* =============================================================================
 *  LIVE PRICES — the one price for each product
 * =============================================================================
 *  The price customers pay is kept in ONE place: the `products` table in your
 *  shop database (price_minor = naira x 100, sale_percent = % off). Checkout
 *  charges that price, and this file makes every page show the same number.
 *
 *  The `price:` line in src/data/products.ts is only a backup, shown for a
 *  moment while the site opens or if the database cannot be reached.
 *
 *  To change a price, change it in the database (or ask in chat):
 *    update public.products set price_minor = 300000 * 100 where id = 'linen-throw';
 * ============================================================================= */
import { useEffect, useSyncExternalStore } from "react";
import { shopCurrency } from "@/content/siteContent";
import { products, type Product } from "@/data/products";
import { shopBackend, shopClient } from "@/lib/shopBackend";

export interface LivePriceRow { id: string; price_minor: number; currency: string; sale_percent: number }

let version = 0;
const listeners = new Set<() => void>();

/** Copies database prices onto the catalogue. Rows in another currency or with
 *  a bad number are ignored, so a dollar amount is never shown as naira. */
export const applyLivePrices = (rows: LivePriceRow[], list: Product[] = products, currency: string = shopCurrency) => {
  let changed = false;
  for (const row of rows) {
    const product = list.find((p) => p.id === row.id);
    const minor = Number(row.price_minor);
    if (!product || row.currency !== currency || !Number.isFinite(minor) || minor < 0) continue;
    const price = minor / 100;
    const percent = Math.min(100, Math.max(0, Math.floor(Number(row.sale_percent) || 0)));
    if (product.price !== price || (product.salePercent ?? 0) !== percent) {
      product.price = price;
      product.salePercent = percent;
      changed = true;
    }
  }
  if (changed) { version += 1; listeners.forEach((notify) => notify()); }
  return changed;
};

/** Reads the prices from the shop database; the original shop has no price table. */
export const loadLivePrices = async () => {
  if (shopBackend !== "separate") return;
  const { data, error } = await (shopClient as unknown as {
    from: (table: string) => { select: (columns: string) => Promise<{ data: LivePriceRow[] | null; error: unknown }> };
  }).from("products").select("id, price_minor, currency, sale_percent");
  if (!error && data) applyLivePrices(data);
};

/** Keeps prices fresh and redraws the pages when a price changes. */
export const useLivePrices = () => {
  useEffect(() => {
    void loadLivePrices();
    const onShow = () => { if (document.visibilityState === "visible") void loadLivePrices(); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);
  return useSyncExternalStore(
    (notify) => { listeners.add(notify); return () => { listeners.delete(notify); }; },
    () => version,
  );
};

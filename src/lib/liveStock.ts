/* =============================================================================
 *  LIVE STOCK — the "how many are left" numbers the site shows
 * =============================================================================
 *  The real count of what is left is kept in the `product_stock` table in
 *  your backend (it changes by itself when an order is confirmed). This file
 *  reads those numbers once when the site opens and keeps them in memory, so
 *  every page can answer "is this still available?" with the real number.
 *
 *  It reads them again:
 *    - when the site is opened or reloaded
 *    - when the visitor comes back to the tab
 *    - straight after an order is confirmed
 *
 *  You don't normally edit this file. To change how many are left, change the
 *  stock numbers in the data table (or ask in chat).
 *
 *  If the numbers can't be read (no internet, backend asleep), the site
 *  falls back to the `stock:` line on each product in src/data/products.ts.
 * ============================================================================= */
import { supabase } from "@/integrations/supabase/client";

let live: Record<string, number> = {};
let pending: Promise<void> | null = null;

/** Put numbers into memory (used by the reads below, and by tests). */
export const setLiveStock = (rows: { product_id: string; stock: number }[]) => {
  const next: Record<string, number> = {};
  for (const row of rows) {
    next[row.product_id] = Math.max(0, Math.floor(Number(row.stock) || 0));
  }
  live = next;
};

/** How many the backend says are left, or undefined when we don't know yet. */
export const liveStockFor = (id: string): number | undefined => live[id];

/** True once at least one read has landed. */
export const liveStockIsLoaded = () => Object.keys(live).length > 0;

/** Read the stock numbers from the backend. Repeated calls share one read. */
export const loadLiveStock = (): Promise<void> => {
  if (!pending) {
    pending = Promise.resolve(
      supabase
        .from("product_stock")
        .select("product_id, stock")
        .then(({ data, error }) => {
          if (!error && data) setLiveStock(data);
        }),
    ).finally(() => {
      pending = null;
    });
  }
  return pending;
};

/** Read them again, even if a read is already under way. */
export const refreshLiveStock = (): Promise<void> => {
  pending = null;
  return loadLiveStock();
};

/** Forget the numbers (used by tests). */
export const clearLiveStock = () => {
  live = {};
  pending = null;
};

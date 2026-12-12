/* =============================================================================
 *  SHOP BACKEND SWITCH — which database runs stock, checkout and order history
 * =============================================================================
 *  "cloud"    (default) the original shop backend.
 *  "separate" your own separate project (the same one used for accounts).
 *  Set by the build variable VITE_SHOP_BACKEND. On GitHub this comes from the
 *  repository variable SHOP_BACKEND. Only one backend ever takes stock.
 * ============================================================================= */
import { supabase } from "@/integrations/supabase/client";
import { accountClient } from "@/lib/accountBackend";

export type ShopBackend = "cloud" | "separate";

export const chooseShopBackend = (value: unknown): ShopBackend =>
  String(value ?? "").trim().toLowerCase() === "separate" ? "separate" : "cloud";

export const shopBackend: ShopBackend = chooseShopBackend(import.meta.env.VITE_SHOP_BACKEND);

/** The client used for stock reads and the place-order / shop-order-history functions. */
export const shopClient = shopBackend === "separate" ? accountClient : supabase;

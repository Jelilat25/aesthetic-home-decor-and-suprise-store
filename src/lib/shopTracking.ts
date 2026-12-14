import { shopCurrency } from "@/content/siteContent";
// Read the shop's actual Cloud requests through its locked tracking function.
// Guest access is per order and never an authentication session or email lookup.
import { accountClient } from "@/lib/accountBackend";
import { shopClient } from "@/lib/shopBackend";
import type { AccountOrder } from "@/lib/accountSession";

const accessKey = "jelilat-decor-order-access";
export function rememberOrderAccess(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  try { sessionStorage.setItem(accessKey,token); } catch { /* Storage can be blocked. */ }
}
export function orderAccessToken(): string {
  try { return sessionStorage.getItem(accessKey) ?? ""; } catch { return ""; }
}
export function forgetOrderAccess() {
  try { sessionStorage.removeItem(accessKey); } catch { /* Already unavailable. */ }
}
export async function accountOrderToken(): Promise<string> {
  const { data } = await accountClient.auth.getSession();
  return data.session?.access_token ?? "";
}

export interface ShopTrackingResult { orders: AccountOrder[]; guestName: string; guestEmail: string; inboxProven: boolean }
export interface ShopTrackingRow {
  id: string; reference: string; order_status: string; payment_status: string;
  request_status: string; created_at: string; snapshot: Record<string,string>;
}
export function mapTrackedOrder(row: ShopTrackingRow): AccountOrder {
  const total = row.snapshot.total ?? "";
  const amount = /^\D*([\d,]+(?:\.\d+)?)/.exec(total);
  return {
    id: row.id, reference: row.reference, orderStatus: row.order_status,
    paymentStatus: row.payment_status, currency: total.startsWith("₦") ? "NGN" : total.startsWith("$") ? "USD" : shopCurrency,
    totalMinor: amount ? Math.round(Number(amount[1].replace(/,/g,"")) * 100) : 0,
    totalText: row.snapshot.total || "", itemsText: row.snapshot.items || "",
    requestStatus: row.request_status, createdAt: row.created_at, items: [],
    shipping: {
      name: row.snapshot.name ?? "", address: row.snapshot.address ?? "",
      city: row.snapshot.city ?? "", state: row.snapshot.state ?? "",
      postalCode: row.snapshot.postalCode ?? "", country: row.snapshot.country ?? "",
      phone: row.snapshot.phone ?? "", fee: row.snapshot.shipping ?? "",
    },
  };
}
export async function loadTrackedShopOrders(guestOnly = false): Promise<ShopTrackingResult> {
  const account_token = guestOnly ? "" : await accountOrderToken();
  const tracking_token = orderAccessToken();
  if (!account_token && !tracking_token) return {orders:[],guestName:"",guestEmail:"",inboxProven:false};
  const { data,error } = await shopClient.functions.invoke("shop-order-history",{
    body: { account_token: account_token || undefined, tracking_token: tracking_token || undefined },
  });
  if (error || !Array.isArray(data?.orders)) throw new Error("Shop orders could not be loaded.");
  const rows: ShopTrackingRow[] = data.orders;
  return {
    orders:rows.map(mapTrackedOrder),
    guestName:rows[0]?.snapshot.name ?? "",guestEmail:rows[0]?.snapshot.email ?? "",
    inboxProven:data.inbox_proven === true,
  };
}
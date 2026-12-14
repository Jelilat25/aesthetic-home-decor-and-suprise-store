import { accountOrderToken, orderAccessToken } from "@/lib/shopTracking";
import { shopClient } from "@/lib/shopBackend";

export function safeBachsCheckoutUrl(value: unknown): string {
 try { const url = new URL(String(value)); return url.protocol === "https:" && url.hostname === "checkout.bachs.io" ? url.toString() : ""; }
 catch { return ""; }
}

/** Uses the accepted order's private access; no price or card data is supplied. */
export async function createBachsPayment(requestId: string): Promise<{ checkoutUrl: string; paid: boolean }> {
 const accountToken = await accountOrderToken();
 const trackingToken = orderAccessToken();
 const { data,error } = await shopClient.functions.invoke("create-payment", { body: {
  request_id: requestId, account_token: accountToken || undefined, tracking_token: trackingToken || undefined,
 } });
 if (error) throw new Error("Payment page unavailable.");
 if (data?.payment_status === "Paid") return { checkoutUrl: "", paid: true };
 const checkoutUrl = safeBachsCheckoutUrl(data?.checkout_url);
 if (!checkoutUrl) throw new Error("Payment page unavailable.");
 return { checkoutUrl, paid: false };
}

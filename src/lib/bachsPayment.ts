import { accountOrderToken, orderAccessToken } from "@/lib/shopTracking";
import { shopClient } from "@/lib/shopBackend";

export function safeBachsCheckoutUrl(value: unknown): string {
 try { const url = new URL(String(value)); return url.protocol === "https:" && ["checkout.bachs.io","sandbox-checkout.bachs.io"].includes(url.hostname) ? url.toString() : ""; }
 catch { return ""; }
}

/** A short safe code (never a provider message) that tells the owner why the page did not open. */
export class PaymentPageError extends Error {
 constructor(public code: string) { super("Payment page unavailable."); }
}
const safeCode = (value: unknown) => typeof value === "string" && /^[A-Za-z0-9_]{1,80}$/.test(value) ? value : "";
/** Text for the owner to quote, e.g. " (code: key_missing)"; empty when unknown. */
export const paymentCodeNote = (error: unknown) => error instanceof PaymentPageError && error.code ? ` (code: ${error.code})` : "";

/** Uses the accepted order's private access; no price or card data is supplied. */
export async function createBachsPayment(requestId: string): Promise<{ checkoutUrl: string; paid: boolean }> {
 const accountToken = await accountOrderToken();
 const trackingToken = orderAccessToken();
 const { data,error } = await shopClient.functions.invoke("create-payment", { body: {
  request_id: requestId, account_token: accountToken || undefined, tracking_token: trackingToken || undefined,
 } });
 if (error) {
  let code = "";
  try { code = safeCode((await (error as { context?: Response }).context?.clone().json())?.code); } catch { /* No readable code. */ }
  throw new PaymentPageError(code || "no_reply");
 }
 if (data?.code) throw new PaymentPageError(safeCode(data.code) || "needs_review");
 if (data?.payment_status === "Paid") return { checkoutUrl: "", paid: true };
 const checkoutUrl = safeBachsCheckoutUrl(data?.checkout_url);
 if (!checkoutUrl) throw new PaymentPageError("page_address");
 return { checkoutUrl, paid: false };
}

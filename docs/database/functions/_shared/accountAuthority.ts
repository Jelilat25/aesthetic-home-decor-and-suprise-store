// Generated from the working shop shared source; regenerate, do not edit independently.
// One public account authority for the browser and Cloud order functions.
// No private key belongs here. Never accept an authority URL from a request.
export const ACCOUNT_AUTH_URL = "https://rwawtjrguggfivjcjoyp.supabase.co";
export const ACCOUNT_AUTH_KEY = "sb_publishable_WM88XWJYfEumbvc8-lg1UA_YSWzkYgl";

export interface ValidatedAccount { id: string; email: string; inboxProven: boolean }

/** Validate the exact token remotely before reading its signed AMR claims.
 * Auto-confirmed timestamps and user-editable metadata are never inbox proof. */
export async function validateAccountToken(token: unknown): Promise<ValidatedAccount | null> {
  if (typeof token !== "string" || token.length < 20 || token.length > 12000) return null;
  try {
    const response = await fetch(`${ACCOUNT_AUTH_URL}/auth/v1/user`, {
      headers: { apikey: ACCOUNT_AUTH_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (typeof user.id !== "string" || typeof user.email !== "string") return null;
    const payload = token.split(".")[1];
    let inboxProven = false;
    if (payload) {
      const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
      // Only a validated token for this exact user can supply trusted claims.
      inboxProven = claims.sub === user.id && Array.isArray(claims.amr) &&
        claims.amr.some((entry: { method?: string }) => entry?.method === "otp");
    }
    return { id: user.id, email: user.email.trim().toLowerCase(), inboxProven };
  } catch { return null; }
}

export async function sha256(value: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

/** Stable retry capability; only its hash is stored in the database. */
export async function makeTrackingToken(requestId: string, serverKey: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(serverKey),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key,
    new TextEncoder().encode(`shop-order-tracking:v1:${requestId}`));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}
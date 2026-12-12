// Generated from the working shop shared source; regenerate, do not edit independently.
import type { ValidatedAccount } from "./accountAuthority.ts";

export interface TrackedShopOrder {
  id: string; reference: string; order_status: string; payment_status: string;
  request_status: string; created_at: string; snapshot: Record<string,string>;
}
export interface TrackingDependencies {
  validateAccount(token: unknown): Promise<ValidatedAccount | null>;
  hash(token: string): Promise<string>;
  claim(userId: string, email: string): Promise<void>;
  byAccount(userId: string): Promise<TrackedShopOrder[]>;
  byCapability(hash: string): Promise<TrackedShopOrder[]>;
}

export function createShopTracking(deps: TrackingDependencies, cors: Record<string,string>) {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: {...cors,"Content-Type":"application/json","Cache-Control":"no-store"},
  });
  return async (req: Request) => {
    if (req.method === "OPTIONS") return new Response("ok",{headers:cors});
    if (req.method !== "POST") return reply({error:"Use POST."},405);
    try {
      const text = await req.text();
      if (text.length > 16000) return reply({error:"Request too large."},413);
      const body = JSON.parse(text);
      if (!body || typeof body !== "object") return reply({error:"Check the request."},400);
      const orders = new Map<string,TrackedShopOrder>();
      const account = body.account_token ? await deps.validateAccount(body.account_token) : null;
      if (body.account_token && !account) return reply({error:"Please sign in again."},401);
      if (account) {
        if (account.inboxProven) await deps.claim(account.id,account.email);
        for (const order of await deps.byAccount(account.id)) orders.set(order.id,order);
      }
      if (typeof body.tracking_token === "string" && /^[0-9a-f]{64}$/.test(body.tracking_token)) {
        for (const order of await deps.byCapability(await deps.hash(body.tracking_token))) orders.set(order.id,order);
      } else if (!account) return reply({error:"Use your private order access or sign in."},401);
      const visible = [...orders.values()].filter(o => o.request_status !== "failed" &&
        (!account || (o.snapshot.email ?? "").trim().toLowerCase() === account.email.trim().toLowerCase()))
        .sort((a,b) => b.created_at.localeCompare(a.created_at));
      return reply({orders:visible, inbox_proven:account?.inboxProven ?? false});
    } catch { return reply({error:"Your orders could not be loaded. Please try again."},503); }
  };
}
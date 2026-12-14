import { createOrderHandler, type OrderDependencies } from "./processOrder.ts";

export interface ExternalAccount { id: string; email: string; inboxProven: boolean }
export interface ExternalShopDependencies extends Omit<OrderDependencies,"authorize"> {
 validateAccount(token: unknown): Promise<ExternalAccount | null>;
 token(id: string): Promise<string>;
 /** Order-rate gate. Returns "ok" or the limit that refused. Counted once per request ID. */
 allowAttempt?(info: { requestId: string; email: string; source: string }): Promise<string>;
}

/** The visitor's network address as the platform reports it; hashed before storage. */
export function clientSource(req: Request): string {
 return (req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") ||
  (req.headers.get("x-forwarded-for")??"").split(",")[0] || "unknown").trim().slice(0,100) || "unknown";
}

/** Trusted Step 7 pricing/reservation plus optional validated account ownership.
 * Each request gets its own closure: concurrent customers cannot share identity. */
export function createExternalShopCheckout(deps: ExternalShopDependencies, cors: Record<string,string>) {
 return async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return createOrderHandler({...deps,authorize:async()=>true},cors)(req);
  const reply = (error: string,status: number) => new Response(JSON.stringify({error}),{
   status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"},
  });
  let body: Record<string,unknown>;
  try {
   const text=await req.clone().text();
   if(text.length>16384) return reply("Request too large.",413);
   body=JSON.parse(text);
   if(!body || typeof body!=="object" || Array.isArray(body)) return reply("Check the request.",400);
  } catch { return reply("Send JSON.",400); }
  const rawOrder=body.order as Record<string,unknown> | undefined;
  const email=typeof rawOrder?.email==="string" ? rawOrder.email.trim().toLowerCase() : "";
  const requestId=typeof body.request_id==="string" ? body.request_id : "";
  // Misuse protection runs before any account, stock or email work.
  if(deps.allowAttempt && email && email.length<=254 && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
   let verdict: string;
   try { verdict=await deps.allowAttempt({requestId,email,source:clientSource(req)}); }
   catch { return reply("Checkout is briefly unavailable. Please try again shortly.",503); }
   if(verdict!=="ok") return reply("Too many orders were sent in a short time. Please wait a few minutes and try again.",429);
  }
  let account: ExternalAccount | null=null;
  if(body.account_token) {
   try { account=await deps.validateAccount(body.account_token); } catch { return reply("Please sign in again.",401); }
   if(!account) return reply("Please sign in again, or sign out to order as a guest.",401);
  }
  if(account && account.email.trim().toLowerCase()!==email) account=null;
  let trackingToken="";
  const handler=createOrderHandler({...deps,authorize:async()=>true,
   fingerprint:value=>deps.fingerprint(JSON.stringify({quote:value,accountId:account?.id??null})),
   reserve:async args=> {
    const id=String(args.p_request_id);
    trackingToken=await deps.token(id);
    return deps.reserve({...args,p_customer:{...(args.p_customer as Record<string,string>),email},
     p_tracking_hash:await deps.fingerprint(trackingToken),p_account_user_id:account?.id??null});
   },
  },cors);
  const response=await handler(req);
  response.headers.set("Cache-Control","no-store");
  if((response.status===200 || response.status===202) && trackingToken) {
   const result=await response.json();
   return new Response(JSON.stringify({...result,tracking_token:trackingToken,needs_review:response.status===202}),{
    status:response.status,headers:response.headers,
   });
  }
  return response;
 };
}
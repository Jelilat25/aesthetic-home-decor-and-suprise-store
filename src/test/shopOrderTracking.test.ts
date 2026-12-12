import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createShopCheckout, type ShopCheckoutDependencies } from "../../supabase/functions/_shared/shopCheckout";
import { createShopTracking, type TrackingDependencies, type TrackedShopOrder } from "../../supabase/functions/_shared/shopTracking";
import { validateAccountToken, makeTrackingToken, sha256 } from "../../supabase/functions/_shared/accountAuthority";

const id = "44444444-4444-4444-8444-444444444444";
const userId = "11111111-1111-4111-8111-111111111111";
const body = {request_id:id,formspree_url:"https://formspree.io/f/mnpvjkpb",
  order:{name:"Fictional Customer",email:"Guest@Example.invalid",items:"Orb table lamp × 1",total:"$246"},
  items:[{product_id:"orb-table-lamp",quantity:1,starting_stock:4}]};
const request = (value: unknown) => new Request("https://test.invalid",{method:"POST",body:JSON.stringify(value)});
function checkout(overrides: Partial<ShopCheckoutDependencies> = {}) {
  const deps: ShopCheckoutDependencies = {
    validateAccount:vi.fn(async()=>null),fingerprint:sha256,token:async()=>"a".repeat(64),
    reserve:vi.fn(async()=>({claimed:true,reference:"JD-TEST",status:"sending"})),
    finish:vi.fn(async()=>{}),email:vi.fn(async()=>"sent" as const),...overrides,
  };
  return {deps,handle:createShopCheckout(deps,{})};
}
describe("shop checkout tracking",()=>{
  it("saves a guest purchase without signup and returns private access with payment Pending",async()=>{
    const {handle,deps}=checkout(); const response=await handle(request(body));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({order_id:"JD-TEST",tracking_token:"a".repeat(64),payment_status:"Pending"});
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_account_user_id:null,p_snapshot:expect.objectContaining({email:"guest@example.invalid"})}));
    expect(deps.validateAccount).not.toHaveBeenCalled();
    expect(deps.email).toHaveBeenCalledTimes(1);
    expect(deps.email).toHaveBeenCalledWith(body.formspree_url,expect.objectContaining({orderId:"JD-TEST",email:"guest@example.invalid"}));
    expect(deps.finish).toHaveBeenCalledWith(id,"sent");
  });
  it("attaches a signed-in purchase to the server-validated user, never a supplied ID",async()=>{
    const {handle,deps}=checkout({validateAccount:vi.fn(async()=>({id:userId,email:"guest@example.invalid",inboxProven:false}))});
    expect((await handle(request({...body,account_token:"verified-by-service",user_id:"attacker"}))).status).toBe(200);
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_account_user_id:userId}));
  });
  it("keeps a different checkout email as a guest rather than attaching the browser's signed-in account",async()=>{
    const {handle,deps}=checkout({validateAccount:vi.fn(async()=>({id:userId,email:"member@example.invalid",inboxProven:false}))});
    expect((await handle(request({...body,account_token:"member-session"}))).status).toBe(200);
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_account_user_id:null,p_snapshot:expect.objectContaining({email:"guest@example.invalid"})}));
  });
  it("rejects invalid account authorization before reserving stock",async()=>{
    const {handle,deps}=checkout();
    expect((await handle(request({...body,account_token:"invalid"}))).status).toBe(401);
    expect(deps.reserve).not.toHaveBeenCalled();
  });
  it("accepted repeats return the same reference without another email",async()=>{
    const {handle,deps}=checkout({reserve:vi.fn(async()=>({claimed:false,reference:"JD-EXISTING",status:"sent"}))});
    expect(await (await handle(request(body))).json()).toMatchObject({order_id:"JD-EXISTING"});
    expect(deps.email).not.toHaveBeenCalled();expect(deps.finish).not.toHaveBeenCalled();
  });
  it("failed email requests finalize as failed so stock can be restored exactly once",async()=>{
    const {handle,deps}=checkout({email:vi.fn(async()=>"failed" as const)});
    expect((await handle(request(body))).status).toBe(502);expect(deps.finish).toHaveBeenCalledWith(id,"failed");
  });
  it("uncertain email outcomes retain tracking and do not invite a new order",async()=>{
    const {handle,deps}=checkout({email:vi.fn(async()=>"uncertain" as const)});
    const response=await handle(request(body));expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({needs_review:true,tracking_token:"a".repeat(64)});
    expect(deps.finish).toHaveBeenCalledWith(id,"uncertain");
  });
  it("rejects a sold-out order without sending email",async()=>{
    const {handle,deps}=checkout({reserve:vi.fn(async()=>{throw new Error("not_available");})});
    expect((await handle(request(body))).status).toBe(409);expect(deps.email).not.toHaveBeenCalled();
  });
  it("sums repeated product quantities and rejects overflow rather than reducing the order",async()=>{
    const {handle,deps}=checkout();
    expect((await handle(request({...body,items:[...body.items,{...body.items[0],quantity:2}]}))).status).toBe(200);
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_lines:[{product_id:"orb-table-lamp",quantity:3,starting_stock:4}]}));
    expect((await handle(request({...body,items:[{...body.items[0],quantity:999},...body.items]}))).status).toBe(400);
  });
});
const row: TrackedShopOrder = {id,reference:"JD-TEST",order_status:"Processing",payment_status:"Pending",request_status:"sent",created_at:"2026-12-12T00:00:00Z",snapshot:{name:"Fictional Customer",email:"guest@example.invalid",total:"$246"}};
function tracking(overrides: Partial<TrackingDependencies> = {}) {
  const deps: TrackingDependencies = {validateAccount:vi.fn(async()=>null),hash:sha256,claim:vi.fn(async()=>{}),
    byAccount:vi.fn(async()=>[]),byCapability:vi.fn(async()=>[row]),...overrides};
  return {deps,handle:createShopTracking(deps,{})};
}
describe("private account and guest tracking",()=>{
  it("never mixes a different email's guest capability or previously mislinked purchase into account history",async()=>{
    const other = {...row,id:"other",snapshot:{...row.snapshot,email:"other@example.invalid"}};
    const {handle}=tracking({validateAccount:vi.fn(async()=>({id:userId,email:"guest@example.invalid",inboxProven:false})),
      byAccount:vi.fn(async()=>[row,other]),byCapability:vi.fn(async()=>[other])});
    expect((await (await handle(request({account_token:"valid",tracking_token:"a".repeat(64)}))).json()).orders).toEqual([row]);
  });
  it("does not give access based on a matching email or order number alone",async()=>{
    const {handle,deps}=tracking();
    expect((await handle(request({email:"guest@example.invalid",reference:"JD-TEST"}))).status).toBe(401);
    expect(deps.byAccount).not.toHaveBeenCalled();expect(deps.byCapability).not.toHaveBeenCalled();
  });
  it("lets a guest view only the order matched by a hashed private capability",async()=>{
    const {handle,deps}=tracking();const response=await handle(request({tracking_token:"a".repeat(64)}));
    expect((await response.json()).orders).toEqual([row]);
    expect(deps.byCapability).toHaveBeenCalledWith(await sha256("a".repeat(64)));
    expect(deps.byAccount).not.toHaveBeenCalled();expect(deps.claim).not.toHaveBeenCalled();
  });
  it("limits password sessions to their own account without claiming guest history",async()=>{
    const {handle,deps}=tracking({validateAccount:vi.fn(async()=>({id:userId,email:"guest@example.invalid",inboxProven:false})),byAccount:vi.fn(async()=>[row])});
    expect((await (await handle(request({account_token:"valid"}))).json()).orders).toEqual([row]);
    expect(deps.byAccount).toHaveBeenCalledWith(userId);expect(deps.claim).not.toHaveBeenCalled();
  });
  it("links guest history only after independent inbox proof from the validated account",async()=>{
    const {handle,deps}=tracking({validateAccount:vi.fn(async()=>({id:userId,email:"guest@example.invalid",inboxProven:true}))});
    expect((await handle(request({account_token:"valid",email:"other@example.invalid"}))).status).toBe(200);
    expect(deps.claim).toHaveBeenCalledWith(userId,"guest@example.invalid");
  });
  it("rejects forged account tokens and does not fall back to broader guest access",async()=>{
    const {handle,deps}=tracking();
    expect((await handle(request({account_token:"forged",tracking_token:"a".repeat(64)}))).status).toBe(401);
    expect(deps.byCapability).not.toHaveBeenCalled();
  });
  it("does not expose failed order requests or duplicate entries",async()=>{
    const {handle}=tracking({validateAccount:vi.fn(async()=>({id:userId,email:"guest@example.invalid",inboxProven:false})),
      byAccount:vi.fn(async()=>[row,{...row,id:"failed",request_status:"failed"}])});
    expect((await (await handle(request({account_token:"valid",tracking_token:"a".repeat(64)}))).json()).orders).toEqual([row]);
  });
});
describe("account authority",()=>{
  beforeEach(()=>vi.stubGlobal("AbortSignal",{timeout:()=>undefined}));
  afterEach(()=>vi.unstubAllGlobals());
  const token=(amr: unknown)=>`header.${btoa(JSON.stringify({sub:userId,amr}))}.signature`;
  it("rejects a token the account service has not validated, even with forged OTP claims",async()=>{
    vi.stubGlobal("fetch",vi.fn(async()=>new Response("{}",{status:401})));
    expect(await validateAccountToken(token([{method:"otp"}]))).toBeNull();
  });
  it("does not treat auto-confirmed timestamps or editable metadata as inbox proof",async()=>{
    vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({id:userId,email:"guest@example.invalid",email_confirmed_at:"2026-12-12",user_metadata:{verified:true}}))));
    expect(await validateAccountToken(token([{method:"password"}]))).toMatchObject({id:userId,inboxProven:false});
  });
  it("recognizes OTP proof only after remotely validating that exact user's token",async()=>{
    vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({id:userId,email:"Guest@Example.invalid"}))));
    expect(await validateAccountToken(token([{method:"otp"}]))).toEqual({id:userId,email:"guest@example.invalid",inboxProven:true});
  });
  it("creates stable private access for identical retries, distinct per order",async()=>{
    const first=await makeTrackingToken(id,"fictional-server-key");
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(await makeTrackingToken(id,"fictional-server-key")).toBe(first);
    expect(await makeTrackingToken(userId,"fictional-server-key")).not.toBe(first);
    expect(await sha256(first)).not.toBe(first);
  });
});
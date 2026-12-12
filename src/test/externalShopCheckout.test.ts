import {describe,it,expect,vi} from "vitest";
import {createExternalShopCheckout,type ExternalShopDependencies} from "../../docs/database/functions/_shared/externalShopCheckout";
import {externalOrderConfig} from "../../docs/database/functions/_shared/externalOrderConfig";
import {externalTrackingRow} from "../../docs/database/functions/_shared/externalTrackingRow";
const id="11111111-1111-4111-8111-111111111111";
const input={request_id:id,order:{name:"Fictional Customer",email:"guest@example.invalid",address:"Fictional address",city:"Lagos",state:"Lagos",country:"Nigeria"},items:[{product_id:"orb-table-lamp",quantity:1,starting_stock:999}]};
const reserved={claimed:true,reference:"JD-TEST",status:"sending" as const,currency:"USD",subtotal_minor:23600,shipping_minor:1000,total_minor:24600,contact_for_shipping:false,
 items:[{product_id:"orb-table-lamp",name:"Orb Table Lamp",quantity:1,unit_price_minor:23600,line_total_minor:23600}]};
function fixture() {
 const deps:ExternalShopDependencies={validateAccount:vi.fn().mockResolvedValue(null),token:vi.fn().mockResolvedValue("a".repeat(64)),fingerprint:vi.fn().mockResolvedValue("b".repeat(64)),
 reserve:vi.fn().mockResolvedValue(reserved),finish:vi.fn().mockResolvedValue(undefined),sendEmail:vi.fn().mockResolvedValue("sent"),shipping:externalOrderConfig.shipping};
 const handle=createExternalShopCheckout(deps,{"Access-Control-Allow-Origin":"*"});
 const request=(body:unknown=input)=>handle(new Request("https://example.invalid",{method:"POST",body:JSON.stringify(body)}));
 return {deps,request};
}
describe("separate shop guest checkout",()=>{
 it("accepts a guest and returns private tracking access without signup",async()=>{
  const {deps,request}=fixture();const response=await request();
  expect(response.status).toBe(200);expect(await response.json()).toMatchObject({order_id:"JD-TEST",tracking_token:"a".repeat(64),payment_status:"Pending"});
  expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_account_user_id:null,p_tracking_hash:"b".repeat(64),p_items:[{product_id:"orb-table-lamp",quantity:1}]}));
  expect(deps.validateAccount).not.toHaveBeenCalled();
 });
 it("attaches only a validated matching normalized email",async()=>{
  const {deps,request}=fixture();vi.mocked(deps.validateAccount).mockResolvedValue({id:"account-a",email:" GUEST@example.invalid ",inboxProven:false});
  await request({...input,account_token:"valid-token"});
  expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_account_user_id:"account-a"}));
 });
 it("keeps another checkout email a guest on the same browser",async()=>{
  const {deps,request}=fixture();vi.mocked(deps.validateAccount).mockResolvedValue({id:"account-a",email:"other@example.invalid",inboxProven:false});
  await request({...input,account_token:"valid-token"});expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_account_user_id:null}));
 });
 it("refuses invalid account access without stock or email operations",async()=>{
  const {deps,request}=fixture();expect((await request({...input,account_token:"invalid"})).status).toBe(401);expect(deps.reserve).not.toHaveBeenCalled();expect(deps.sendEmail).not.toHaveBeenCalled();
 });
 it("ignores supplied prices, starting stock and email destination",async()=>{
  const {deps,request}=fixture();await request({...input,formspree_url:"https://evil.invalid",order:{...input.order,total:"$0"}});
  expect(deps.sendEmail).toHaveBeenCalledWith(expect.objectContaining({total:"$246.00",subtotal:"$236.00",shipping:"$10.00"}));
 });
 it("returns the same access without sending a second accepted email",async()=>{
  const {deps,request}=fixture();vi.mocked(deps.reserve).mockResolvedValue({...reserved,claimed:false,status:"sent"});
  const result=await request();expect(result.status).toBe(200);expect((await result.json()).tracking_token).toBe("a".repeat(64));expect(deps.sendEmail).not.toHaveBeenCalled();
 });
 it("keeps uncertain delivery under review rather than reporting sent",async()=>{
  const {deps,request}=fixture();vi.mocked(deps.sendEmail).mockResolvedValue("uncertain");
  const response=await request();expect(response.status).toBe(202);expect((await response.json()).needs_review).toBe(true);expect(deps.finish).toHaveBeenCalledWith(id,"uncertain");
 });
 it("does not expose tracking access for confirmed email failure",async()=>{
  const {deps,request}=fixture();vi.mocked(deps.sendEmail).mockResolvedValue("failed");
  const response=await request();expect(response.status).toBe(502);expect((await response.json()).tracking_token).toBeUndefined();expect(deps.finish).toHaveBeenCalledWith(id,"failed");
 });
 it("rejects invalid order input before reservation",async()=>{
  const {deps,request}=fixture();expect((await request({...input,request_id:"bad"})).status).toBe(400);expect(deps.reserve).not.toHaveBeenCalled();
 });
 it("maps authoritative order totals and shipping into the existing account format",()=>{
  expect(externalTrackingRow({...reserved,request_id:id,order_status:"Shipped",payment_status:"Pending",created_at:"2026-12-12",customer:input.order},"Contact us")).toMatchObject({
   id,order_status:"Shipped",payment_status:"Pending",snapshot:{email:"guest@example.invalid",address:"Fictional address",total:"$246.00",shipping:"$10.00",items:"Orb Table Lamp × 1 @ $236.00 = $236.00"},
  });
 });
});
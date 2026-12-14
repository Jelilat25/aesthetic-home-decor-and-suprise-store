import {describe,it,expect,vi} from "vitest";
import {createOrderHandler,type OrderDependencies,type ReservedRequest} from "../../docs/database/functions/_shared/processOrder";
import {externalOrderConfig} from "../../docs/database/functions/_shared/externalOrderConfig";

const id="11111111-1111-4111-8111-111111111111";
const order={name:"Fictional Customer",email:"fictional@example.invalid",address:"Test address",city:"Test city",state:"Lagos",country:"Nigeria"};
const input={request_id:id,order,items:[{product_id:"orb-table-lamp",quantity:1}]};
function fixture() {
  const reserved:ReservedRequest={claimed:true,reference:"JD-TEST",status:"sending",currency:"USD",subtotal_minor:23600,shipping_minor:1000,total_minor:24600,contact_for_shipping:false,
    items:[{product_id:"orb-table-lamp",name:"Orb Table Lamp",quantity:1,unit_price_minor:23600,line_total_minor:23600}]};
  const deps:OrderDependencies={authorize:vi.fn().mockResolvedValue(true),reserve:vi.fn().mockResolvedValue(reserved),
    finish:vi.fn().mockResolvedValue(undefined),sendEmail:vi.fn().mockResolvedValue("sent"),fingerprint:vi.fn().mockResolvedValue("a".repeat(64)),shipping:externalOrderConfig.shipping};
  return {deps,reserved,handle:createOrderHandler(deps,{"Access-Control-Allow-Origin":"*"})};
}
const req=(body:unknown=input)=>new Request("https://example.invalid",{method:"POST",body:JSON.stringify(body)});
describe("external authenticated order processing",()=>{
  it("sends trusted prices to Formspree, never customer prices or destination",async()=>{
    const {deps,handle}=fixture();
    const result=await handle(req({...input,formspree_url:"https://example.invalid/evil",order:{...order,subtotal:"$0",total:"$0",shipping:"Free",items:"fake"}}));
    expect(result.status).toBe(200);
    expect(deps.sendEmail).toHaveBeenCalledWith(expect.objectContaining({subtotal:"$236.00",shipping:"$10.00",total:"$246.00",payment_status:"Pending",items:"Orb Table Lamp × 1 @ $236.00 = $236.00"}));
    expect(await result.json()).toEqual({order_id:"JD-TEST",request_id:id,payment_status:"Pending"});
    expect(result.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });
  it("merges duplicates and preserves the same fingerprint for unchanged retries",async()=>{
    const {deps,handle}=fixture();
    await handle(req({...input,items:[{product_id:"orb-table-lamp",quantity:1},{product_id:"orb-table-lamp",quantity:2}]}));
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_items:[{product_id:"orb-table-lamp",quantity:3}]}));
    const value=vi.mocked(deps.fingerprint).mock.calls[0][0];
    await handle(req({...input,items:[{product_id:"orb-table-lamp",quantity:3}]}));
    expect(vi.mocked(deps.fingerprint).mock.calls[1][0]).toBe(value);
  });
  it("blocks unauthenticated requests before any stock or email operation",async()=>{
    const {deps,handle}=fixture(); vi.mocked(deps.authorize).mockResolvedValue(false);
    expect((await handle(req())).status).toBe(401);expect(deps.reserve).not.toHaveBeenCalled();expect(deps.sendEmail).not.toHaveBeenCalled();
  });
  it("a sent retry returns the same reference without another email",async()=>{
    const {deps,reserved,handle}=fixture();vi.mocked(deps.reserve).mockResolvedValue({...reserved,claimed:false,status:"sent"});
    expect((await handle(req())).status).toBe(200);expect(deps.sendEmail).not.toHaveBeenCalled();expect(deps.finish).not.toHaveBeenCalled();
  });
  it.each(["sending","uncertain"] as const)("does not resend a %s request",async status=>{
    const {deps,reserved,handle}=fixture();vi.mocked(deps.reserve).mockResolvedValue({...reserved,claimed:false,status});
    expect((await handle(req())).status).toBe(202);expect(deps.sendEmail).not.toHaveBeenCalled();
  });
  it("finalizes a confirmed email failure for exact stock restoration",async()=>{
    const {deps,handle}=fixture();vi.mocked(deps.sendEmail).mockResolvedValue("failed");
    expect((await handle(req())).status).toBe(502);expect(deps.finish).toHaveBeenCalledWith(id,"failed");
  });
  it("records an ambiguous email result without a failure/release instruction",async()=>{
    const {deps,handle}=fixture();vi.mocked(deps.sendEmail).mockRejectedValue(new Error("timeout"));
    expect((await handle(req())).status).toBe(202);expect(deps.finish).toHaveBeenCalledWith(id,"uncertain");
  });
  it("does not report success when finalization fails after email",async()=>{
    const {deps,handle}=fixture();vi.mocked(deps.finish).mockRejectedValue(new Error("unavailable"));
    expect((await handle(req())).status).toBe(202);expect(deps.sendEmail).toHaveBeenCalledTimes(1);
  });
  it("rejects sold-out bags without sending email",async()=>{
    const {deps,handle}=fixture();vi.mocked(deps.reserve).mockRejectedValue(new Error("not_available: orb-table-lamp"));
    expect((await handle(req())).status).toBe(409);expect(deps.sendEmail).not.toHaveBeenCalled();
  });
  it("rejects changed payloads using the same request ID",async()=>{
    const {deps,handle}=fixture();vi.mocked(deps.reserve).mockRejectedValue(new Error("request_conflict"));
    expect((await handle(req())).status).toBe(409);expect(deps.sendEmail).not.toHaveBeenCalled();
  });
  it("uses Nigerian state fees and the naira free threshold and table extra",async()=>{
    const {deps,handle}=fixture();await handle(req());
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_shipping:{contact:false,base_minor:1450000,free_over_minor:72500000,extras:{"oak-dining-table":5800000}}}));
  });
  it("marks shipping as contact outside Nigeria",async()=>{
    const {deps,handle}=fixture();await handle(req({...input,order:{...order,country:"Ghana"}}));
    expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_shipping:expect.objectContaining({contact:true})}));
  });
  it("supports the contact-for-all shipping switch",async()=>{
    const {deps}=fixture();const handle=createOrderHandler({...deps,shipping:{...deps.shipping,contactForAllShipping:true}},{});
    await handle(req());expect(deps.reserve).toHaveBeenCalledWith(expect.objectContaining({p_shipping:expect.objectContaining({contact:true})}));
  });
  it("rejects invalid details, IDs and excess duplicate quantities",async()=>{
    const {deps,handle}=fixture();
    for(const bad of [{...input,request_id:"not-uuid"},{...input,order:{...order,email:"bad"}},{...input,items:[{product_id:"x",quantity:0}]},{...input,items:[{product_id:"x",quantity:500},{product_id:"x",quantity:500}]}]) expect((await handle(req(bad))).status).toBe(400);
    expect(deps.reserve).not.toHaveBeenCalled();
  });
});
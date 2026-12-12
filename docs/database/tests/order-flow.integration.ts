// Local-only Deno integration: real disposable PostgreSQL, fictional email.
// Run through src/test/external_order_flow_test.py, never the destination.
let captured: unknown;
Deno.serve = ((handler: unknown) => { captured=handler; return {}; }) as typeof Deno.serve;
const module = await import(Deno.env.get("TEST_BUNDLE") ?? "");
if (!captured) throw new Error("Editor entrypoint did not register");
const socket = Deno.env.get("TEST_SOCKET") ?? "";
const database = Deno.env.get("TEST_DATABASE") ?? "";
const port = Deno.env.get("TEST_PORT") ?? "5432";
async function sql(query: string): Promise<string> {
  const child = new Deno.Command("psql",{args:["-X","-qAt","-v","ON_ERROR_STOP=1","-h",socket,"-p",port,"-U","foundation_owner","-d",database],clearEnv:true,stdin:"piped",stdout:"piped",stderr:"piped"}).spawn();
  const writer=child.stdin.getWriter();await writer.write(new TextEncoder().encode(query));await writer.close();
  const result=await child.output();if(!result.success) throw new Error(new TextDecoder().decode(result.stderr));
  return new TextDecoder().decode(result.stdout).trim();
}
const quote=(value:unknown)=>`'${JSON.stringify(value).replaceAll("'","''")}'::jsonb`;
let sends=0;
let outcome: "sent"|"failed"|"uncertain"="sent";
const handler = module.createOrderHandler({
  authorize:async()=>true,
  reserve:async(args:Record<string,unknown>)=>{
    try { return JSON.parse(await sql(`set role service_role;select reserve_order_request('${args.p_request_id}','${args.p_fingerprint}',${quote(args.p_items)},${quote(args.p_customer)},${quote(args.p_shipping)});`)); }
    catch(error){ console.error('LOCAL fixture SQL failure:',String(error)); throw error; }
  },
  finish:async(id:string,status:string)=>{await sql(`set role service_role;select finish_order_request('${id}','${status}');`);},
  sendEmail:async()=>{sends++;return outcome;},
  fingerprint:async(value:string)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)))].map(b=>b.toString(16).padStart(2,"0")).join(""),
  shipping:module.externalOrderConfig.shipping,
},{"Access-Control-Allow-Origin":"*"});
const input=(id:string,product="orb-table-lamp")=>new Request("https://example.invalid",{method:"POST",body:JSON.stringify({request_id:id,
  order:{name:"Fictional Customer",email:"fictional@example.invalid",address:"Test address",city:"Test city",country:"Nigeria",state:"Lagos"},items:[{product_id:product,quantity:1}]})});
function equal(actual:unknown,expected:unknown){if(actual!==expected) throw new Error(`Expected ${expected}, got ${actual}`);}
Deno.test("real SQL + editor handler: success, retry, failure, ambiguous delivery, sold out",async()=>{
  const a="11111111-1111-4111-8111-111111111111";
  const first=await handler(input(a));equal(first.status,200);const data=await first.json();equal(data.payment_status,"Pending");
  equal(await sql("select stock from product_stock where product_id='orb-table-lamp'"),"3");
  const second=await handler(input(a));equal(second.status,200);equal((await second.json()).order_id,data.order_id);equal(sends,1);
  equal(await sql("select stock from product_stock where product_id='orb-table-lamp'"),"3");
  outcome="failed";const b="22222222-2222-4222-8222-222222222222";
  equal((await handler(input(b))).status,502);equal(await sql("select stock from product_stock where product_id='orb-table-lamp'"),"3");
  equal((await handler(input(b))).status,502);equal(sends,2);
  outcome="uncertain";const c="33333333-3333-4333-8333-333333333333";
  equal((await handler(input(c))).status,202);equal((await handler(input(c))).status,202);equal(sends,3);
  equal(await sql("select stock from product_stock where product_id='orb-table-lamp'"),"2");
  equal((await handler(input("44444444-4444-4444-8444-444444444444","rattan-accent-chair"))).status,409);equal(sends,3);
  equal(await sql("select count(*) from order_requests"),"3");
});
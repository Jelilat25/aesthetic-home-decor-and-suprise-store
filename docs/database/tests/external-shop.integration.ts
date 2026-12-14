// Local-only editor bundle + real disposable SQL. No real auth or email.
let captured: ((req:Request)=>Promise<Response>|Response) | undefined;
Deno.serve=((handler:typeof captured)=>{captured=handler;return {};}) as typeof Deno.serve;
const checkoutModule=await import("file:///tmp/external-shop/place-order.ts");
const deployedCheckout=captured;
const historyModule=await import("file:///tmp/external-shop/shop-order-history.ts");
const deployedHistory=captured;
const socket=Deno.env.get("TEST_SOCKET")??"";
const port=Deno.env.get("TEST_PORT")??"5432";
async function sql(query:string) {
 const child=new Deno.Command("psql",{args:["-X","-qAt","-v","ON_ERROR_STOP=1","-h",socket,"-p",port,"-U","foundation_owner","-d","external_tracking"],clearEnv:true,stdin:"piped",stdout:"piped",stderr:"piped"}).spawn();
 const writer=child.stdin.getWriter();await writer.write(new TextEncoder().encode(query));await writer.close();
 const result=await child.output();if(!result.success){const error=new TextDecoder().decode(result.stderr);console.error("Local test SQL error:",error);throw new Error(error);}
 return new TextDecoder().decode(result.stdout).trim();
}
const q=(x:unknown)=>`'${String(x).replaceAll("'","''")}'`;
const j=(x:unknown)=>q(JSON.stringify(x))+"::jsonb";
const equal=(a:unknown,b:unknown)=>{if(a!==b)throw new Error(`Expected ${b}, got ${a}`);};
const userId="11111111-1111-4111-8111-111111111111";
const validate=async(token:unknown)=>token==="fictional-a"?{id:userId,email:"a@example.invalid",inboxProven:true}:null;
let emails=0;
const customerEmails:string[]=[];
let outcome="sent";
const checkout=checkoutModule.createExternalShopCheckout({
 validateAccount:validate,fingerprint:checkoutModule.sha256,
 token:(id:string)=>checkoutModule.makeTrackingToken(id,"fictional-local-key"),shipping:checkoutModule.externalOrderConfig.shipping,
 reserve:async(a:Record<string,unknown>)=>JSON.parse(await sql(`set role service_role;select reserve_tracked_order_request(${q(a.p_request_id)},${q(a.p_fingerprint)},${j(a.p_items)},${j(a.p_customer)},${j(a.p_shipping)},${q(a.p_tracking_hash)},${a.p_account_user_id?q(a.p_account_user_id)+"::uuid":"null"})`)),
 finish:async(id:string,status:string)=>{await sql(`set role service_role;select finish_order_request(${q(id)},${q(status)})`);},
 sendEmail:async()=>{emails++;return outcome;},
 allowAttempt:async({requestId,email,source}:{requestId:string;email:string;source:string})=>sql(`set role service_role;select register_order_attempt(${q(requestId)},${q(await checkoutModule.sha256("local:"+source))},${q(email)})`),
 notifyCustomer:checkoutModule.createCustomerNotifier({config:checkoutModule.externalOrderConfig.orderEmail,contactMessage:"Contact",
  send:async(message:{to:{email:string}[];textContent:string})=>{customerEmails.push(message.to[0].email+"|"+(message.textContent.includes("Total: ₦356,900.00")?"total-ok":"total-wrong"));return {status:"sent",messageId:"local"};},
  claim:async(id:string,kind:string)=>(await sql(`set role service_role;select claim_order_email(${q(id)},${q(kind)})`))==="t",
  finish:async(id:string,kind:string,status:string,messageId?:string)=>{await sql(`set role service_role;select finish_order_email(${q(id)},${q(kind)},${q(status)},${messageId?q(messageId):"null"})`);},
 }),
},{"Access-Control-Allow-Origin":"*"});
const rows=async(where:string)=>JSON.parse(await sql(`select coalesce(json_agg(t),'[]') from (select * from order_requests where ${where})t`));
const mapped=async(where:string)=>(await rows(where)).map((r:unknown)=>historyModule.externalTrackingRow(r,"Contact shipping"));
const history=historyModule.createShopTracking({validateAccount:validate,hash:historyModule.sha256,
 claim:async(id:string,email:string)=>{await sql(`set role service_role;select claim_external_guest_orders(${q(id)},${q(email)})`);},
 byAccount:(id:string)=>mapped(`account_user_id=${q(id)}::uuid`),byCapability:(hash:string)=>mapped(`tracking_hash=${q(hash)}`),
},{"Access-Control-Allow-Origin":"*"});
const req=(body:unknown)=>new Request("https://example.invalid",{method:"POST",body:JSON.stringify(body)});
const order=(id:string,email:string,token?:string,product="orb-table-lamp")=>req({request_id:id,account_token:token,
 order:{name:"Fictional Customer",email,address:"Fictional address",city:"Lagos",state:"Lagos",country:"Nigeria"},items:[{product_id:product,quantity:1,starting_stock:999}]});
Deno.test("standalone entries are paused and reject email-only tracking",async()=>{
 if(!deployedCheckout || !deployedHistory)throw new Error("Missing entrypoints");
 equal((await deployedCheckout(req({}))).status,503);
 equal((await deployedCheckout(new Request("https://example.invalid",{method:"OPTIONS"}))).status,200);
 equal((await deployedHistory(req({email:"a@example.invalid"}))).status,401);
});
Deno.test("real SQL and editor functions: guest/account isolation, retries and email outcomes",async()=>{
 const a="11111111-1111-4111-8111-111111111111",b="22222222-2222-4222-8222-222222222222";
 const first=await checkout(order(a,"a@example.invalid","fictional-a"));equal(first.status,200);const saved=await first.json();
 const again=await checkout(order(a,"a@example.invalid","fictional-a"));equal((await again.json()).order_id,saved.order_id);equal(emails,1);
 const second=await checkout(order(b,"b@example.invalid","fictional-a"));equal(second.status,200);const guest=await second.json();
 equal(await sql(`select account_user_id is null from order_requests where request_id=${q(b)}`),"t");
 const own=await (await history(req({account_token:"fictional-a",tracking_token:guest.tracking_token}))).json();equal(own.orders.length,1);equal(own.orders[0].snapshot.email,"a@example.invalid");
 const guestRead=await (await history(req({tracking_token:guest.tracking_token}))).json();equal(guestRead.orders.length,1);equal(guestRead.orders[0].snapshot.total,"₦356,900.00");
 equal((await history(req({email:"b@example.invalid"}))).status,401);
 outcome="failed";equal((await checkout(order("33333333-3333-4333-8333-333333333333","failure@example.invalid"))).status,502);
 equal(await sql("select stock from product_stock where product_id='orb-table-lamp'"),"2");
 outcome="uncertain";const c="44444444-4444-4444-8444-444444444444";equal((await checkout(order(c,"uncertain@example.invalid"))).status,202);
 equal((await checkout(order(c,"uncertain@example.invalid"))).status,202);equal(emails,4);
 equal(await sql("select stock from product_stock where product_id='orb-table-lamp'"),"1");
 equal((await checkout(order("55555555-5555-4555-8555-555555555555","soldout@example.invalid",undefined,"rattan-accent-chair"))).status,409);equal(emails,4);
 // Customer emails: exactly one per accepted order, none for the repeat, failed, uncertain or sold-out attempts.
 equal(customerEmails.join(","),"a@example.invalid|total-ok,b@example.invalid|total-ok");
 equal(await sql("select string_agg(status,',') from order_emails"),"sent,sent");
 equal(await sql("select count(*) from order_attempts"),"5");
});
Deno.test("order limit refuses further orders without stock or email work",async()=>{
 await sql("update shop_order_limits set per_visitor_10_minutes=5");
 const before=await sql("select coalesce(sum(stock),0) from product_stock");const sentBefore=emails;
 const refused=await checkout(order("66666666-6666-4666-8666-666666666666","extra@example.invalid",undefined,"sculptural-vase"));
 equal(refused.status,429);equal(emails,sentBefore);equal(await sql("select coalesce(sum(stock),0) from product_stock"),before);
 equal(await sql("select count(*) from order_requests where request_id='66666666-6666-4666-8666-666666666666'"),"0");
 // An unchanged retry of an already-counted order is still answered.
 equal((await checkout(order("11111111-1111-4111-8111-111111111111","a@example.invalid","fictional-a"))).status,200);
});

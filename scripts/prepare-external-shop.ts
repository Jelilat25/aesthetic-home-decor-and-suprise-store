// Generates owner-deployable snapshots only; never connects or deploys.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { products } from "../src/data/products";
import { shippingSettings,statePrices } from "../src/data/shipping";
import { contactContent } from "../src/content/siteContent";
const root="docs/database/functions";
const folder="/tmp/external-shop";
mkdirSync(folder,{recursive:true});
writeFileSync(`${root}/_shared/externalOrderConfig.ts`,
 `// Generated preparation snapshot from site content, products and shipping; regenerate before cutover.\nexport const externalOrderConfig = ${JSON.stringify({formspreeUrl:contactContent.formspreeUrl,
 shipping:{...shippingSettings,statePrices,extras:Object.fromEntries(products.filter(p=>p.shippingExtra).map(p=>[p.id,p.shippingExtra]))}},null,2)};\n`);
for(const name of ["accountAuthority","shopTracking"]) {
 writeFileSync(`${root}/_shared/${name}.ts`,"// Generated from the working shop shared source; regenerate, do not edit independently.\n"+
 readFileSync(`supabase/functions/_shared/${name}.ts`,"utf8"));
}
const withoutLocalImports=(text:string)=>text.split("\n").filter(line=>!/^import .*from ["']\.{1,2}\//.test(line))
 .join("\n").replace('from "zod"','from "npm:zod@3.25.76"');
const bundles={
 "place-order":["externalOrderConfig","accountAuthority","processOrder","externalShopCheckout","externalStore"],
 "shop-order-history":["externalOrderConfig","accountAuthority","processOrder","shopTracking","externalTrackingRow","externalStore"],
};
for(const [name,helpers] of Object.entries(bundles)) {
 const entry=name==="place-order"?"shop-place-order":name;
 const code=helpers.map(h=>withoutLocalImports(readFileSync(`${root}/_shared/${h}.ts`,"utf8"))).join("\n\n")+
 "\n\n"+withoutLocalImports(readFileSync(`${root}/${entry}/index.ts`,"utf8"));
 writeFileSync(`${folder}/${name}.ts`,`// SEPARATE PROJECT ONLY. Install Step 11 first. Replace ALL ${name} editor code.\n`+code);
}
writeFileSync(`${folder}/11-shop-tracking.sql`,readFileSync("docs/database/11-shop-tracking.sql"));
writeFileSync(`${folder}/shop-tracking-test.html`,readFileSync("docs/database/shop-tracking-test.html","utf8"));
writeFileSync(`${folder}/READ-ME.md`,readFileSync("docs/database/Steps-11-12-Shop-Operation.md","utf8"));
console.log("Prepared SQL, two standalone editor files and the owner test page under /tmp/external-shop; nothing deployed.");
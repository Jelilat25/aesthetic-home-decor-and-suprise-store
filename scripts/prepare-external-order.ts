// Run with bun; writes only generated configuration and a temporary editor file.
// No connections, private keys or deployment. Copy the inspected output to Files.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { products } from "../src/data/products";
import { shippingSettings, statePrices } from "../src/data/shipping";
import { brand, contactContent, orderEmailContent } from "../src/content/siteContent";

const folder = "docs/database/functions";
const configuration = {formspreeUrl:contactContent.formspreeUrl,
  orderEmail:{...orderEmailContent,brandName:brand.name,accountUrl:`${brand.siteUrl.replace(/\/$/,"")}/account`},shipping:{...shippingSettings,statePrices,
  extras:Object.fromEntries(products.filter(p=>p.shippingExtra).map(p=>[p.id,p.shippingExtra]))}};
writeFileSync(`${folder}/_shared/externalOrderConfig.ts`,
  `// Generated preparation snapshot from site content, products and shipping; regenerate before cutover.\nexport const externalOrderConfig = ${JSON.stringify(configuration,null,2)};\n`);
const core = ["externalOrderConfig","orderReadiness","processOrder"].map(name=>
  readFileSync(`${folder}/_shared/${name}.ts`,"utf8").replace('import { z } from "zod";','import { z } from "npm:zod@3.25.76";')).join("\n\n");
const entry = readFileSync(`${folder}/place-order/index.ts`,"utf8").split("\n").filter(line=>!line.includes('from "../_shared/')).join("\n");
mkdirSync("/tmp/external-order",{recursive:true});
writeFileSync("/tmp/external-order/Jelilat-Decor-Database-Step-8.ts",
  "// STEP 8 — replace ALL external place-order code with this ENTIRE file.\n// Run Step 7 SQL first. Authenticated testing only; do not switch the website.\n"+core+"\n\n"+entry);
import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {products} from "../data/products";

const html = readFileSync("docs/database/shop-tracking-test.html","utf8");
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("separate shop owner test page", () => {
  it("keeps sign-in and private order access in memory only", () => {
    expect(html).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB|navigator\.clipboard|window\.open|location\.href|location\.assign/);
  });
  it("never retries or resends a request on its own", () => {
    expect(html).not.toMatch(/setInterval|setTimeout|retry\(|attempt\+\+/);
    expect(html).toMatch(/AbortSignal\.timeout/);
  });
  it("uses only the separate project's public key, never a secret key or the Cloud project", () => {
    expect(html).toMatch(/apikey: publicKey/);
    expect(html).not.toMatch(/sb_secret_|Authorization|tvbuajbhhvkhvbmbsyba/);
    expect(html).toMatch(/https:\/\/rwawtjrguggfivjcjoyp\.supabase\.co/);
  });
  it("uses one fixed valid request number per check", () => {
    const ids = [...html.matchAll(/:\s*'([0-9a-f-]{36})'/g)].map(match => match[1]);
    expect(ids.length).toBe(5);
    for (const value of ids) expect(value).toMatch(uuid);
    expect(new Set(ids).size).toBe(5);
  });
  it("never prints private order access", () => {
    expect(html).toMatch(/tracking_token = '\[private order access/);
    expect(html).toMatch(/redact/);
  });
  it("asks before anything that can take stock, and refuses to run without the acknowledgement", () => {
    expect(html).toMatch(/id="ack"/);
    expect(html).toMatch(/acknowledged\(\)/);
  });
  it("spreads consumption over products that have stock, and tests one sold-out item", () => {
    const used = [...new Set([...html.matchAll(/'([a-z][a-z-]+)'/g)].map(match => match[1])
      .filter(id => products.some(product => product.id === id)))];
    expect(used).toContain("rattan-accent-chair");
    expect(products.find(product => product.id === "rattan-accent-chair")?.stock).toBe(0);
    const consuming = used.filter(id => id !== "rattan-accent-chair");
    expect(consuming.length).toBeGreaterThanOrEqual(4);
    for (const id of consuming) expect(products.find(product => product.id === id)?.stock).toBeGreaterThan(1);
  });
});

/* ACCOUNT BACKEND TESTS — the account screens must talk to the separate
 * customer database, never to the shop's own backend, and only with a public key. */
import { describe, expect, it } from "vitest";
import { accountPublishableKey, accountUrl } from "@/lib/accountBackend";

/* The shop's own backend, as committed in .env. The account screens must not
 * use either of these values. */
const SHOP_URL = "https://c--efb3183f-b8ef-4f86-8490-9adc694b1452-prod.lovable.cloud";
const SHOP_KEY = "sb_publishable_nI60uUTTC6_akxUBhFb78w_UlBCLIcU";

describe("account backend destination", () => {
  it("points the account screens at the separate project", () => {
    expect(accountUrl).toBe("https://rwawtjrguggfivjcjoyp.supabase.co");
    expect(accountPublishableKey).toBe("sb_publishable_WM88XWJYfEumbvc8-lg1UA_YSWzkYgl");
  });

  it("never sends the shop's own backend address or key", () => {
    expect(accountUrl).not.toBe(SHOP_URL);
    expect(accountPublishableKey).not.toBe(SHOP_KEY);
  });

  it("carries a public key only, never a secret key", () => {
    expect(accountPublishableKey.startsWith("sb_publishable_")).toBe(true);
    expect(accountPublishableKey.startsWith("sb_secret_")).toBe(false);
  });
});

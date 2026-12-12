import { describe, it, expect } from "vitest";
import { chooseShopBackend } from "@/lib/shopBackend";
describe("shop backend switch", () => {
  it("uses the separate project only when set to separate", () => {
    expect(chooseShopBackend("separate")).toBe("separate");
    expect(chooseShopBackend(" Separate ")).toBe("separate");
  });
  it("stays on the original shop when unset or anything else", () => {
    expect(chooseShopBackend(undefined)).toBe("cloud");
    expect(chooseShopBackend("")).toBe("cloud");
    expect(chooseShopBackend("true")).toBe("cloud");
  });
});

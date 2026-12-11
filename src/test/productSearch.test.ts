import { describe, it, expect } from "vitest";
import { products } from "@/data/products";
import { searchProducts } from "@/lib/productSearch";

describe("product search", () => {
  it("puts the exact product first, then similar ones", () => {
    const target = products[0];
    const word = target.name.split(" ").slice(-1)[0];
    const res = searchProducts(products, target.name);
    expect(res[0].id).toBe(target.id);
    expect(searchProducts(products, word).length).toBeGreaterThanOrEqual(1);
  });
  it("matches while typing a few letters", () => {
    const first = products[0].name.slice(0, 3);
    expect(searchProducts(products, first).length).toBeGreaterThan(0);
  });
  it("returns nothing for an empty search", () => {
    expect(searchProducts(products, "  ")).toEqual([]);
  });
});

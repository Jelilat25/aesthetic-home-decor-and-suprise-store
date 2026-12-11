import { describe, it, expect, afterEach } from "vitest";
import type { Product } from "@/data/products";
import { isAvailable, stockLeft } from "@/lib/shop";
import { clearLiveStock, setLiveStock } from "@/lib/liveStock";

const base = { slug: "x", collection: "c", description: "", longDescription: "", materials: "", images: [] };
const list: Product[] = [{ ...base, id: "arc-pendant", name: "Arc Pendant", price: 485, stock: 4 }];

afterEach(() => clearLiveStock());

describe("live stock", () => {
  it("uses the products-file number before the backend numbers arrive", () => {
    expect(stockLeft("arc-pendant", list)).toBe(4);
    expect(isAvailable("arc-pendant", list)).toBe(true);
  });

  it("the backend number wins once it has been read", () => {
    setLiveStock([{ product_id: "arc-pendant", stock: 1 }]);
    expect(stockLeft("arc-pendant", list)).toBe(1);
  });

  it("an item sold out online shows as not available", () => {
    setLiveStock([{ product_id: "arc-pendant", stock: 0 }]);
    expect(isAvailable("arc-pendant", list)).toBe(false);
    expect(stockLeft("arc-pendant", list)).toBe(0);
  });

  it("a negative number from the backend never goes below zero", () => {
    setLiveStock([{ product_id: "arc-pendant", stock: -3 }]);
    expect(stockLeft("arc-pendant", list)).toBe(0);
  });
});

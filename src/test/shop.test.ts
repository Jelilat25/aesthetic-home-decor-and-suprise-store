import { describe, it, expect } from "vitest";
import type { Product } from "@/data/products";
import { bagSubtotal, isAvailable, salePrice, stockLeft } from "@/lib/shop";

const base = { slug: "x", collection: "c", description: "", longDescription: "", materials: "", images: [] };
const list: Product[] = [
  { ...base, id: "lamp", name: "Lamp", price: 295, stock: 6, salePercent: 20 },
  { ...base, id: "chair", name: "Chair", price: 380, stock: 2, salePercent: 25 },
  { ...base, id: "gone", name: "Gone", price: 640, stock: 0 },
  { ...base, id: "plain", name: "Plain", price: 89.99, stock: 5 },
];

describe("shop rules", () => {
  it("20% off 295 is 236", () => expect(salePrice(list[0], 0)).toBe(236));
  it("shop-wide sale applies when bigger than product sale", () => expect(salePrice(list[0], 50)).toBe(147.5));
  it("product sale wins when bigger than shop-wide sale", () => expect(salePrice(list[1], 10)).toBe(285));
  it("stock 0 is not available", () => expect(isAvailable("gone", list)).toBe(false));
  it("removed product is not available", () => expect(stockLeft("missing", list)).toBe(0));
  it("sold-out items add nothing to the total", () =>
    expect(bagSubtotal([{ productId: "gone", quantity: 1 }, { productId: "lamp", quantity: 2 }], list, 0)).toBe(472));
  it("quantity above stock is capped (2 chairs max at 285)", () =>
    expect(bagSubtotal([{ productId: "chair", quantity: 5 }], list, 0)).toBe(570));
  it("cents add up exactly", () => expect(bagSubtotal([{ productId: "plain", quantity: 3 }], list, 0)).toBe(269.97));
});

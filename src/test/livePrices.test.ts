import { describe, it, expect } from "vitest";
import type { Product } from "@/data/products";
import { applyLivePrices } from "@/lib/livePrices";
import { salePrice } from "@/lib/shop";

const base = { slug: "x", collection: "c", description: "", longDescription: "", materials: "", images: [] };
const fresh = (): Product[] => [{ ...base, id: "linen-throw", name: "Linen throw", price: 283000, stock: 5 }];

describe("one price from the shop database", () => {
  it("shows the database naira price and sale instead of the backup in the file", () => {
    const list = fresh();
    expect(applyLivePrices([{ id: "linen-throw", price_minor: 30000000, currency: "NGN", sale_percent: 10 }], list, "NGN")).toBe(true);
    expect(list[0].price).toBe(300000);
    expect(salePrice(list[0], 0)).toBe(270000);
  });
  it("never shows a dollar amount as naira", () => {
    const list = fresh();
    expect(applyLivePrices([{ id: "linen-throw", price_minor: 19500, currency: "USD", sale_percent: 0 }], list, "NGN")).toBe(false);
    expect(list[0].price).toBe(283000);
  });
  it("ends a sale when the database says zero percent", () => {
    const list = fresh(); list[0].salePercent = 20;
    applyLivePrices([{ id: "linen-throw", price_minor: 28300000, currency: "NGN", sale_percent: 0 }], list, "NGN");
    expect(salePrice(list[0], 0)).toBe(283000);
  });
});

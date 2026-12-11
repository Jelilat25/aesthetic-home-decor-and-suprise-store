import { describe, it, expect } from "vitest";
import type { Product } from "@/data/products";
import { makeOrderId, shippingFor } from "@/lib/shipping";

const base = { slug: "x", collection: "c", description: "", longDescription: "", materials: "", images: [] };
const list: Product[] = [
  { ...base, id: "table", name: "Table", price: 1000, stock: 3, shippingExtra: 40 },
  { ...base, id: "vase", name: "Vase", price: 50, stock: 5 },
];
const settings = { contactForAllShipping: false, freeShippingOver: 500, contactMessage: "" };
const prices = { Lagos: 10, Kano: 35, Borno: "contact" as const };
const vase = [{ productId: "vase", quantity: 1 }];

describe("shipping rules", () => {
  it("Lagos fee is the state price", () =>
    expect(shippingFor({ country: "Nigeria", state: "Lagos", subtotal: 50, lines: vase }, settings, prices, list)).toEqual({ kind: "fee", amount: 10 }));
  it("free over the threshold, heavy extra still added per piece", () =>
    expect(shippingFor({ country: "Nigeria", state: "Kano", subtotal: 2000, lines: [{ productId: "table", quantity: 2 }] }, settings, prices, list)).toEqual({ kind: "fee", amount: 80 }));
  it("outside Nigeria is contact, nothing added", () =>
    expect(shippingFor({ country: "Ghana", state: "", subtotal: 50, lines: vase }, settings, prices, list).kind).toBe("contact"));
  it("contact-for-all switch overrides state prices", () =>
    expect(shippingFor({ country: "Nigeria", state: "Lagos", subtotal: 50, lines: vase }, { ...settings, contactForAllShipping: true }, prices, list).kind).toBe("contact"));
  it("a state set to contact shows contact", () =>
    expect(shippingFor({ country: "Nigeria", state: "Borno", subtotal: 50, lines: vase }, settings, prices, list).kind).toBe("contact"));
  it("order ids are unique and formatted", () => {
    const a = makeOrderId(new Date("2026-12-11T00:00:00Z"));
    expect(a).toMatch(/^JD-261211-[A-Z2-9]{6}$/);
    expect(new Set(Array.from({ length: 200 }, () => makeOrderId())).size).toBe(200);
  });
});

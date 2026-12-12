import { describe, expect, it } from "vitest";
import { checkoutStockChanged } from "@/lib/checkoutRequest";
describe("whole checkout stock check",()=>{
  const items=[{product:{id:"lamp"},quantity:2},{product:{id:"candle"},quantity:1}];
  it("refuses the entire order if any item sold out",()=>{
    expect(checkoutStockChanged(items,id=>id==="candle"?0:4)).toBe(true);
  });
  it("refuses the entire order instead of quietly lowering a quantity",()=>{
    expect(checkoutStockChanged(items,id=>id==="lamp"?1:4)).toBe(true);
  });
  it("accepts the requested quantities when all items remain available",()=>{
    expect(checkoutStockChanged(items,id=>id==="lamp"?2:1)).toBe(false);
  });
});
import { expect, it, vi } from "vitest";
vi.mock("@/lib/accountBackend", () => ({ accountClient: { auth: {} } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { mapTrackedOrder } from "@/lib/shopTracking";
it("preserves saved delivery details and keeps delivery and payment statuses separate", () => {
  const order = mapTrackedOrder({ id: "fictional", reference: "JD-TEST", order_status: "Shipped", payment_status: "Pending", request_status: "sent", created_at: "2026-12-12", snapshot: {
    name: "Fictional Customer", address: "10 Fictional Road", city: "Ikeja", state: "Lagos", postalCode: "100001", country: "Nigeria", phone: "0000000000", shipping: "$10", total: "$246",
  } });
  expect(order.shipping).toEqual({ name: "Fictional Customer", address: "10 Fictional Road", city: "Ikeja", state: "Lagos", postalCode: "100001", country: "Nigeria", phone: "0000000000", fee: "$10" });
  expect(order.orderStatus).toBe("Shipped"); expect(order.paymentStatus).toBe("Pending");
});
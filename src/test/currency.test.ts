import { describe, it, expect } from "vitest";
import { money } from "@/lib/shop";
import { mapTrackedOrder } from "@/lib/shopTracking";
import { externalTrackingRow } from "../../docs/database/functions/_shared/externalTrackingRow";
import { orderConfirmedEmail } from "../../docs/database/functions/_shared/externalOrderEmail";
import { externalOrderConfig } from "../../docs/database/functions/_shared/externalOrderConfig";

const naira = { claimed: true, reference: "JD-TEST", status: "sent" as const, currency: "NGN",
  subtotal_minor: 24500000, shipping_minor: 500000, total_minor: 25000000, contact_for_shipping: false,
  items: [{ product_id: "linen-throw", name: "Linen throw", quantity: 1, unit_price_minor: 24500000, line_total_minor: 24500000 }] };
const customer = { name: "Fictional Customer", email: "guest@example.invalid", phone: "", address: "1 Road", city: "Ikeja", state: "Lagos", postalCode: "", country: "Nigeria", notes: "" };

describe("naira amounts", () => {
  it("shows naira with the naira sign and thousands separators", () => {
    expect(money(250000, "NGN")).toBe("₦250,000");
  });
  it("keeps a dollar order in dollars", () => {
    expect(money(246, "USD")).toBe("$246");
  });
  it("reads a naira order total back for the account page", () => {
    const order = mapTrackedOrder({ id: "x", reference: "JD-TEST", order_status: "Processing", payment_status: "Pending",
      request_status: "sent", created_at: "2026-12-14", snapshot: { total: "₦250,000.00" } });
    expect(order.currency).toBe("NGN");
    expect(order.totalMinor).toBe(25000000);
  });
  it("writes a naira order in naira for tracking and the customer email", () => {
    const row = externalTrackingRow({ ...naira, request_id: "x", order_status: "Processing", payment_status: "Pending", created_at: "2026-12-14", customer }, "Contact");
    expect(row.snapshot.total).toBe("₦250,000.00");
    const email = orderConfirmedEmail(externalOrderConfig.orderEmail, "Contact", customer, naira as never);
    expect(email.textContent).toContain("Total: ₦250,000.00");
    expect(email.textContent).not.toContain("$");
  });
});

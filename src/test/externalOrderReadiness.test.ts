import { describe, expect, it, vi } from "vitest";
import { createReadinessHandler, type ReadinessStore } from "../../docs/database/functions/_shared/orderReadiness";

const cors = { "Access-Control-Allow-Origin": "*" };
function fixture() {
  const store: ReadinessStore = {
    catalogueCount: vi.fn().mockResolvedValue(16),
    stockCount: vi.fn().mockResolvedValue(16),
    emptyStockProbe: vi.fn().mockResolvedValue("no_items"),
  };
  const getStore = vi.fn(() => store);
  return { store, getStore, handle: createReadinessHandler(getStore, cors) };
}
const request = (body: unknown) => new Request("https://example.invalid", { method: "POST", body: JSON.stringify(body) });

describe("external order readiness gate", () => {
  it("reports sixteen catalogue and stock rows and an accessible helper", async () => {
    const { handle } = fixture();
    const result = await handle(request({ action: "check" }));
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ catalogue_ready_ok: true, stock_ready_ok: true, stock_helper_reachable_ok: true, ready: true, orders_enabled: false });
    expect(result.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });
  it("blocks order payloads before any database operation", async () => {
    const { handle, getStore } = fixture();
    const result = await handle(request({ items: [{ product_id: "orb-table-lamp", quantity: 1 }], order: { email: "test@example.invalid" } }));
    expect(result.status).toBe(503);
    expect(getStore).not.toHaveBeenCalled();
    expect((await result.json()).orders_enabled).toBe(false);
  });
  it("blocks orders disguised as readiness checks", async () => {
    const { handle, getStore } = fixture();
    expect((await handle(request({ action: "check", items: [] }))).status).toBe(503);
    expect(getStore).not.toHaveBeenCalled();
  });
  it("does not call a database with missing server settings", async () => {
    const handle = createReadinessHandler(() => null, cors);
    expect((await handle(request({ action: "check" }))).status).toBe(503);
  });
  it.each(["catalogueCount", "stockCount"] as const)("refuses an incomplete %s", async (method) => {
    const { handle, store } = fixture();
    vi.mocked(store[method]).mockResolvedValue(15);
    const result = await handle(request({ action: "check" }));
    expect(result.status).toBe(503);
    expect((await result.json()).ready).toBe(false);
  });
  it("requires the helper's exact empty-input rejection", async () => {
    const { handle, store } = fixture();
    vi.mocked(store.emptyStockProbe).mockResolvedValue("permission denied");
    const result = await handle(request({ action: "check" }));
    expect(result.status).toBe(503);
    expect((await result.json()).stock_helper_reachable_ok).toBe(false);
  });
  it("does not leak server errors", async () => {
    const { handle, store } = fixture();
    vi.mocked(store.catalogueCount).mockRejectedValue(new Error("PRIVATE_SENTINEL"));
    const result = await handle(request({ action: "check" }));
    expect(result.status).toBe(503);
    expect(await result.text()).not.toContain("PRIVATE_SENTINEL");
  });
  it("rejects invalid JSON and non-object bodies", async () => {
    const { handle, getStore } = fixture();
    expect((await handle(new Request("https://example.invalid", { method: "POST", body: "bad" }))).status).toBe(400);
    for (const body of [null, [], "text", 4]) expect((await handle(request(body))).status).toBe(400);
    expect(getStore).not.toHaveBeenCalled();
  });
  it("supports preflight without accessing the database", async () => {
    const { handle, getStore } = fixture();
    const result = await handle(new Request("https://example.invalid", { method: "OPTIONS" }));
    expect(result.status).toBe(200);
    expect(result.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(getStore).not.toHaveBeenCalled();
  });
  it("rejects other methods without accessing the database", async () => {
    const { handle, getStore } = fixture();
    expect((await handle(new Request("https://example.invalid"))).status).toBe(405);
    expect(getStore).not.toHaveBeenCalled();
  });
});
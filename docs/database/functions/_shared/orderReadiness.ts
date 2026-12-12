/** First external deployment: READ-ONLY readiness, not order acceptance.
 * Empty stock-helper input is deliberately rejected before any stock change.
 * Never enable checkout by removing this gate; replace with tested order logic.
 */
export interface ReadinessStore {
  catalogueCount(): Promise<number>;
  stockCount(): Promise<number>;
  emptyStockProbe(): Promise<string | null>;
}

export function createReadinessHandler(
  getStore: () => ReadinessStore | null,
  headers: Record<string, string>,
) {
  const reply = (data: unknown, status: number) => new Response(JSON.stringify(data), {
    status, headers: { ...headers, "Content-Type": "application/json" },
  });
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response("ok", { headers });
    if (req.method !== "POST") return reply({ error: "Use POST." }, 405);
    let input: unknown;
    try {
      const text = await req.text();
      if (text.length > 16384) return reply({ error: "Request too large." }, 413);
      input = JSON.parse(text);
    } catch {
      return reply({ error: "Send JSON." }, 400);
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return reply({ error: "Send a JSON object." }, 400);
    }
    const body = input as Record<string, unknown>;
    // The first deployment cannot accept orders, even with a forged action.
    if (body.action !== "check" || Object.keys(body).length !== 1) {
      return reply({ error: "Order requests are not enabled on this preparation deployment.", orders_enabled: false }, 503);
    }
    try {
      const store = getStore();
      if (!store) return reply({ error: "The server connection is not ready.", orders_enabled: false }, 503);
      const [products, stock, probeError] = await Promise.all([
        store.catalogueCount(), store.stockCount(), store.emptyStockProbe(),
      ]);
      const checks = {
        catalogue_ready_ok: products === 16,
        stock_ready_ok: stock === 16,
        stock_helper_reachable_ok: probeError === "no_items",
      };
      const ready = Object.values(checks).every(Boolean);
      return reply({ ...checks, ready, orders_enabled: false }, ready ? 200 : 503);
    } catch {
      // Do not expose server keys, database errors or customer information.
      return reply({ error: "The server connection check failed.", orders_enabled: false }, 503);
    }
  };
}
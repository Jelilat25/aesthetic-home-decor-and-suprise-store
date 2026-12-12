import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), guest: vi.fn(), orders: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/accountSession", () => ({
  currentAccountUser: mocks.user, loadAccountOrders: mocks.orders,
  loadAccountProfile: async () => ({ id: "member-a", displayName: "Customer A", phone: "", recordMissing: false }),
  onAccountChange: () => () => {},
}));
vi.mock("@/lib/shopTracking", () => ({ loadTrackedShopOrders: mocks.guest, orderAccessToken: mocks.token }));
import { useAccount } from "@/hooks/useAccount";
const ownOrder = { id: "a", reference: "JD-A", orderStatus: "Processing", paymentStatus: "Pending", currency: "USD", totalMinor: 100, createdAt: "2026-12-12", items: [] };
const guestOrder = { ...ownOrder, id: "b", reference: "JD-B" };
beforeEach(() => {
  vi.clearAllMocks(); mocks.user.mockResolvedValue({ id: "member-a", email: "a@example.test" });
  mocks.token.mockReturnValue("b".repeat(64)); mocks.orders.mockResolvedValue([ownOrder]);
  mocks.guest.mockResolvedValue({ orders: [guestOrder], guestEmail: "b@example.test", guestName: "Customer B", inboxProven: false });
});
it("shows a different checkout email's new order separately on the same signed-in browser, including refresh", async () => {
  const { result } = renderHook(() => useAccount());
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.email).toBe("b@example.test"); expect(result.current.signedIn).toBe(false);
  expect(result.current.orders).toEqual([guestOrder]); expect(mocks.orders).not.toHaveBeenCalled();
  expect(mocks.guest).toHaveBeenCalledWith(true);
  await act(() => result.current.refresh());
  expect(result.current.email).toBe("b@example.test"); expect(result.current.orders).toEqual([guestOrder]);
});
it("closing different-email guest access returns only to the original signed-in account", async () => {
  const { result } = renderHook(() => useAccount());
  await waitFor(() => expect(result.current.ready).toBe(true));
  mocks.token.mockReturnValue(""); await act(() => result.current.refresh());
  expect(result.current.email).toBe("a@example.test"); expect(result.current.signedIn).toBe(true);
  expect(result.current.orders).toEqual([ownOrder]);
});
it("keeps matching checkout email in its own signed-in account irrespective of case", async () => {
  mocks.guest.mockResolvedValue({ orders: [ownOrder], guestEmail: " A@Example.test ", guestName: "Customer A" });
  const { result } = renderHook(() => useAccount());
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.email).toBe("a@example.test"); expect(result.current.signedIn).toBe(true);
  expect(result.current.orders).toEqual([ownOrder]);
});
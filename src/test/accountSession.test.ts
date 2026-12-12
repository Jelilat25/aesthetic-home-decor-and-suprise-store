/* ACCOUNT SESSION TESTS — the words customers see and the order list they get.
 * Runs against a stand-in account database; no network and no real records. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signUp, signInWithPassword, signOut, getUser, signInWithOtp, from, onAuthStateChange } = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  getUser: vi.fn(),
  signInWithOtp: vi.fn(),
  from: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock("@/lib/accountBackend", () => ({
  accountClient: {
    auth: {
      signUp,
      signInWithPassword,
      signOut,
      getUser,
      signInWithOtp,
      onAuthStateChange,
    },
    from,
  },
  accountUrl: "https://account.example.test",
  accountPublishableKey: "sb_publishable_test",
}));

vi.mock("@/lib/shopTracking", () => ({
  loadTrackedShopOrders: vi.fn(async () => ({orders:[]})),
  forgetOrderAccess: vi.fn(),
}));

import {
  createAccount,
  friendlyMessage,
  groupOrders,
  minorToUnits,
  signInToAccount,
  sendAccountVerification,
  sendAccountAccessLink,
  loadAccountOrders,
  onAccountChange,
} from "@/lib/accountSession";

describe("account messages", () => {
  it("turns an invalid-login failure into a sentence a customer can act on", () => {
    expect(friendlyMessage("Invalid login credentials")).toBe(
      "That email or password doesn't match an account.",
    );
  });

  it("tells a customer to confirm their email when the project asks for it", () => {
    expect(friendlyMessage("Email not confirmed")).toBe(
      "Please confirm your email address first, then sign in.",
    );
  });

  it("keeps an unfamiliar message visible instead of hiding the problem", () => {
    expect(friendlyMessage("Some other problem")).toBe("Some other problem");
  });
});

describe("account order list", () => {
  it("attaches each line to the order it belongs to", () => {
    const orders = groupOrders(
      [
        {
          id: "o1",
          reference: "JD-261212-AAA",
          order_status: "Processing",
          payment_status: "Paid",
          currency: "USD",
          total_minor: 24600,
          created_at: "2026-12-12T00:00:00Z",
        },
        {
          id: "o2",
          reference: "JD-261211-BBB",
          order_status: "Awaiting Payment",
          payment_status: "Pending",
          currency: "USD",
          total_minor: 6500,
          created_at: "2026-12-11T00:00:00Z",
        },
      ],
      [
        { order_id: "o1", product_name: "Orb table lamp", quantity: 1, line_total_minor: 23600 },
        { order_id: "o2", product_name: "Winter candle", quantity: 1, line_total_minor: 6500 },
      ],
    );

    expect(orders.map((order) => order.reference)).toEqual([
      "JD-261212-AAA",
      "JD-261211-BBB",
    ]);
    expect(orders[0].items).toEqual([
      { name: "Orb table lamp", quantity: 1, lineTotalMinor: 23600 },
    ]);
    expect(orders[1].items).toEqual([
      { name: "Winter candle", quantity: 1, lineTotalMinor: 6500 },
    ]);
    expect(minorToUnits(orders[0].totalMinor)).toBe(246);
    expect(orders[0].orderStatus).toBe("Processing");
    expect(orders[0].paymentStatus).toBe("Paid");
  });

  it("shows an order with no lines as empty rather than dropping it", () => {
    const orders = groupOrders(
      [
        {
          id: "o1",
          reference: "JD-261212-AAA",
          order_status: "Processing",
          payment_status: "Pending",
          currency: "USD",
          total_minor: 100,
          created_at: "2026-12-12T00:00:00Z",
        },
      ],
      [],
    );
    expect(orders).toHaveLength(1);
    expect(orders[0].items).toEqual([]);
  });
});

describe("create account", () => {
  beforeEach(() => {
    signUp.mockReset();
    signInWithPassword.mockReset();
  });

  it("asks the customer to confirm their email when no session arrives", async () => {
    signUp.mockResolvedValue({ data: { session: null, user: {} }, error: null });
    const result = await createAccount("a@example.test", "password123", "A");

    expect(result).toEqual({ ok: true, needsConfirmation: true, message: "" });
    expect(signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "a@example.test",
        password: "password123",
        options: {
          data: { display_name: "A" },
          emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}account`,
        },
      }),
    );
  });

  it("signs the customer straight in when confirmation is not required", async () => {
    signUp.mockResolvedValue({
      data: { session: { access_token: "x" }, user: {} },
      error: null,
    });
    expect(await createAccount("a@example.test", "password123", "A")).toEqual({
      ok: true,
      needsConfirmation: false,
      message: "",
    });
  });

  it("reports an email that is already taken in customer words", async () => {
    signUp.mockResolvedValue({
      data: {},
      error: { message: "User already registered" },
    });
    expect(await createAccount("a@example.test", "password123", "A")).toEqual({
      ok: false,
      needsConfirmation: false,
      message: "An account with that email already exists. Try signing in instead.",
    });
  });
});

describe("sign in", () => {
  beforeEach(() => {
    signInWithPassword.mockReset();
  });

  it("reports wrong credentials in customer words", async () => {
    signInWithPassword.mockResolvedValue({
      data: {},
      error: { message: "Invalid login credentials" },
    });
    expect(await signInToAccount("a@example.test", "wrong")).toEqual({
      ok: false,
      needsConfirmation: false,
      message: "That email or password doesn't match an account.",
    });
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "a@example.test",
      password: "wrong",
    });
  });
});

describe("optional email verification", () => {
  beforeEach(() => {
    getUser.mockReset();
    signInWithOtp.mockReset();
  });

  it("sends the signed-in customer an optional link without creating another account", async () => {
    getUser.mockResolvedValue({ data: { user: { email: "customer@example.test" } } });
    signInWithOtp.mockResolvedValue({ error: null });
    expect(await sendAccountVerification()).toEqual({ ok: true, needsConfirmation: false, message: "" });
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "customer@example.test",
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}account`,
      },
    });
  });

  it("requires a revalidated signed-in user before requesting verification", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await sendAccountVerification()).ok).toBe(false);
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it("does not report success when sending the optional link fails", async () => {
    getUser.mockResolvedValue({ data: { user: { email: "customer@example.test" } } });
    signInWithOtp.mockResolvedValue({ error: { message: "Email rate limit exceeded" } });
    expect((await sendAccountVerification()).ok).toBe(false);
  });
});

describe("simple email-link account access", () => {
  beforeEach(() => { signInWithOtp.mockReset(); signInWithPassword.mockReset(); });

  it("allows a customer without an account to request inbox-based access without a password", async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    expect(await sendAccountAccessLink("  Guest@Example.test  ")).toEqual({ ok: true, needsConfirmation: false, message: "" });
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "guest@example.test",
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}account` },
    });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("does not request access without an email address", async () => {
    expect((await sendAccountAccessLink(" ")).ok).toBe(false);
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it("reports failure when the email-link service rejects the request", async () => {
    signInWithOtp.mockResolvedValue({ error: { message: "Email rate limit exceeded" } });
    expect((await sendAccountAccessLink("guest@example.test")).ok).toBe(false);
  });
});

describe("account order read failures", () => {
  it.each(["orders", "order_items"])("does not turn a failed %s read into no orders", async (failedTable) => {
    from.mockImplementation((table: string) => {
      const result = { data: [], error: table === failedTable ? { message: "Permission denied" } : null };
      return { select: () => table === "orders" ? { order: () => Promise.resolve(result) } : Promise.resolve(result) };
    });
    await expect(loadAccountOrders()).rejects.toThrow("Account orders could not be loaded.");
  });

  it("returns an empty list only after successful empty reads", async () => {
    from.mockImplementation((table: string) => ({ select: () => table === "orders"
      ? { order: () => Promise.resolve({ data: [], error: null }) }
      : Promise.resolve({ data: [], error: null }) }));
    expect(await loadAccountOrders()).toEqual([]);
  });
});

describe("signup session refresh", () => {
  it("refreshes after the auth callback releases its lock, and stops after unsubscribe", () => {
    vi.useFakeTimers();
    try {
      let callback: (() => void) | undefined;
      const unsubscribe = vi.fn();
      onAuthStateChange.mockImplementation((handler) => {
        callback = handler;
        return { data: { subscription: { unsubscribe } } };
      });
      const refresh = vi.fn();
      const stop = onAccountChange(refresh);
      callback?.();
      expect(refresh).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(refresh).toHaveBeenCalledTimes(1);
      callback?.();
      stop();
      vi.runAllTimers();
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(unsubscribe).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
});

/* ACCOUNT SESSION TESTS — the words customers see and the order list they get.
 * Runs against a stand-in account database; no network and no real records. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signUp, signInWithPassword, signOut, getUser } = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock("@/lib/accountBackend", () => ({
  accountClient: {
    auth: {
      signUp,
      signInWithPassword,
      signOut,
      getUser,
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    from: vi.fn(),
  },
  accountUrl: "https://account.example.test",
  accountPublishableKey: "sb_publishable_test",
}));

import {
  createAccount,
  friendlyMessage,
  groupOrders,
  minorToUnits,
  signInToAccount,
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
        options: { data: { display_name: "A" } },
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

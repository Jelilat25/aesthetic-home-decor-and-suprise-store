/* =============================================================================
 *  CUSTOMER ACCOUNT SESSION
 * =============================================================================
 *  Everything the account screens need: create an account, sign in, sign out,
 *  the customer's own details, and their own order list.
 *
 *  Authentication uses the separate account database. Actual shop requests
 *  are read through Cloud's server-validated tracking function. No stock writes.
 * ============================================================================= */
import { accountClient } from "@/lib/accountBackend";
import { loadTrackedShopOrders, forgetOrderAccess } from "@/lib/shopTracking";

export interface AccountProfile {
  id: string;
  displayName: string;
  phone: string;
  /** True when the customer's own record could not be created yet. */
  recordMissing: boolean;
}

export interface AccountOrderItem {
  name: string;
  quantity: number;
  lineTotalMinor: number;
}

export interface AccountOrder {
  id: string;
  reference: string;
  orderStatus: string;
  paymentStatus: string;
  currency: string;
  totalMinor: number;
  createdAt: string;
  items: AccountOrderItem[];
  totalText?: string;
  itemsText?: string;
  requestStatus?: string;
  shipping?: { name: string; address: string; city: string; state: string; postalCode: string; country: string; phone: string; fee: string };
}

export interface AccountResult {
  ok: boolean;
  /** True when the project still needs the customer to confirm their email. */
  needsConfirmation: boolean;
  message: string;
}

/** Turn a raw database message into something a customer can act on. */
export const friendlyMessage = (raw: string): string => {
  const text = String(raw ?? "").toLowerCase();
  if (text.includes("invalid login credentials")) {
    return "That email or password doesn't match an account.";
  }
  if (text.includes("email not confirmed")) {
    return "Please confirm your email address first, then sign in.";
  }
  if (text.includes("already registered") || text.includes("already exists")) {
    return "An account with that email already exists. Try signing in instead.";
  }
  if (text.includes("password")) {
    return "Please use a password of at least 8 characters.";
  }
  if (text.includes("rate limit") || text.includes("too many requests")) {
    return "Too many attempts just now. Please wait a minute and try again.";
  }
  return String(raw ?? "") || "Something went wrong. Please try again.";
};

/** Whole currency units from stored minor units: 24600 -> 246. */
export const minorToUnits = (minor: number): number =>
  Number.isFinite(minor) ? Number(minor) / 100 : 0;

/** Put each order together with the lines that belong to it. */
export const groupOrders = (
  rows: {
    id: string;
    reference: string;
    order_status: string;
    payment_status: string;
    currency: string;
    total_minor: number;
    created_at: string;
  }[],
  lines: { order_id: string; product_name: string; quantity: number; line_total_minor: number }[],
): AccountOrder[] => {
  const byOrder = new Map<string, AccountOrderItem[]>();
  for (const line of lines) {
    const list = byOrder.get(line.order_id) ?? [];
    list.push({
      name: line.product_name,
      quantity: line.quantity,
      lineTotalMinor: line.line_total_minor,
    });
    byOrder.set(line.order_id, list);
  }
  return rows.map((row) => ({
    id: row.id,
    reference: row.reference,
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    currency: row.currency,
    totalMinor: row.total_minor,
    createdAt: row.created_at,
    items: byOrder.get(row.id) ?? [],
  }));
};

/** The signed-in customer, or null when nobody is signed in. */
export const currentAccountUser = async () => {
  const { data } = await accountClient.auth.getUser();
  return data.user ?? null;
};

/** Run `handler` whenever the login changes. Returns a way to stop listening. */
export const onAccountChange = (handler: () => void) => {
  // Auth callbacks run while the client's session lock is held. Read the
  // session only after it is released, otherwise signup can stall.
  let active = true;
  const { data } = accountClient.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN") forgetOrderAccess();
    setTimeout(() => { if (active) handler(); }, 0);
  });
  return () => {
    active = false;
    data.subscription.unsubscribe();
  };
};

/** Create a customer account. Returns a friendly message when it fails. */
export const createAccount = async (
  email: string,
  password: string,
  displayName: string,
): Promise<AccountResult> => {
  const { data, error } = await accountClient.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}account`,
    },
  });
  if (error) {
    return { ok: false, needsConfirmation: false, message: friendlyMessage(error.message) };
  }
  // No session yet means the project is waiting for the customer's email click.
  if (data.session) forgetOrderAccess();
  return { ok: true, needsConfirmation: !data.session, message: "" };
};

/** Sign an existing customer in. */
export const signInToAccount = async (
  email: string,
  password: string,
): Promise<AccountResult> => {
  const { error } = await accountClient.auth.signInWithPassword({ email, password });
  if (error) {
    return { ok: false, needsConfirmation: false, message: friendlyMessage(error.message) };
  }
  forgetOrderAccess();
  return { ok: true, needsConfirmation: false, message: "" };
};

/** End the customer's session on this device. */
export const signOutOfAccount = async (): Promise<boolean> => {
  const { error } = await accountClient.auth.signOut();
  if (!error) forgetOrderAccess();
  return !error;
};

/** Customer-initiated passwordless access. Sending a link does not sign anyone
 * in or attach historical orders based only on the email they typed. */
export const sendAccountAccessLink = async (email: string): Promise<AccountResult> => {
  const address = email.trim().toLowerCase();
  if (!address) return { ok: false, needsConfirmation: false, message: "Please enter your email address." };
  const { error } = await accountClient.auth.signInWithOtp({
    email: address,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}account`,
    },
  });
  return { ok: !error, needsConfirmation: false, message: error ? friendlyMessage(error.message) : "" };
};

/** Optional proof of inbox access via an email sign-in link. Auto-confirmed
 * timestamps are not independent proof of email ownership, so do not show a
 * verified badge based on them or grant any additional privileges. */
export const sendAccountVerification = async (): Promise<AccountResult> => {
  const user = await currentAccountUser();
  if (!user?.email) {
    return { ok: false, needsConfirmation: false, message: "Please sign in first." };
  }
  const { error } = await accountClient.auth.signInWithOtp({
    email: user.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}account`,
    },
  });
  return {
    ok: !error,
    needsConfirmation: false,
    message: error ? friendlyMessage(error.message) : "",
  };
};

/**
 * The customer's own details. On the first sign-in the record is created, so
 * the customer only ever creates a row for themselves.
 */
export const loadAccountProfile = async (userId: string): Promise<AccountProfile> => {
  const { data } = await accountClient
    .from("profiles")
    .select("id, display_name, phone")
    .eq("id", userId)
    .maybeSingle();

  if (data) {
    return {
      id: userId,
      displayName: String(data.display_name ?? ""),
      phone: String(data.phone ?? ""),
      recordMissing: false,
    };
  }

  // First sign-in: create this customer's own record (name comes from sign-up).
  const { data: me } = await accountClient.auth.getUser();
  const name = String(me?.user?.user_metadata?.display_name ?? "");
  const { error } = await accountClient.from("profiles").insert({ id: userId, display_name: name });
  return { id: userId, displayName: name, phone: "", recordMissing: Boolean(error) };
};

/** The customer's own orders with their lines. Failed reads are not empty orders. */
export const loadAccountOrders = async (): Promise<AccountOrder[]> => {
  const [orders, lines, shop] = await Promise.all([
    accountClient
      .from("orders")
      .select("id, reference, order_status, payment_status, currency, total_minor, created_at")
      .order("created_at", { ascending: false }),
    accountClient
      .from("order_items")
      .select("order_id, product_name, quantity, line_total_minor"),
    loadTrackedShopOrders(),
  ]);
  if (orders.error || lines.error) throw new Error("Account orders could not be loaded.");
  const combined = new Map(groupOrders(orders.data ?? [], lines.data ?? []).map(order => [order.reference,order]));
  for (const order of shop.orders) combined.set(order.reference,order);
  return [...combined.values()].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
};

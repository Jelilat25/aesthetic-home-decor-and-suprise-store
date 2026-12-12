/* ACCOUNT STATE — the login and order list the account page shows.
 * Reads only from the customer-account database (src/lib/accountBackend.ts). */
import { useCallback, useEffect, useState } from "react";
import {
  currentAccountUser,
  loadAccountOrders,
  loadAccountProfile,
  onAccountChange,
  type AccountOrder,
  type AccountProfile,
} from "@/lib/accountSession";

export interface AccountState {
  /** False until the first read has finished. */
  ready: boolean;
  signedIn: boolean;
  userId: string | null;
  email: string;
  profile: AccountProfile | null;
  orders: AccountOrder[];
  /** Read the login, details and orders again. */
  refresh: () => Promise<void>;
}

export const useAccount = (): AccountState => {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);

  const refresh = useCallback(async () => {
    const user = await currentAccountUser();
    if (!user) {
      setUserId(null);
      setEmail("");
      setProfile(null);
      setOrders([]);
      setReady(true);
      return;
    }
    setUserId(user.id);
    setEmail(String(user.email ?? ""));
    const [loadedProfile, loadedOrders] = await Promise.all([
      loadAccountProfile(user.id),
      loadAccountOrders(),
    ]);
    setProfile(loadedProfile);
    setOrders(loadedOrders);
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
    return onAccountChange(() => {
      void refresh();
    });
  }, [refresh]);

  return { ready, signedIn: Boolean(userId), userId, email, profile, orders, refresh };
};

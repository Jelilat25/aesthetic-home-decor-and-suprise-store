/* ACCOUNT STATE — the login and order list the account page shows.
 * Authentication stays separate; actual shop requests use locked Cloud tracking. */
import { useCallback, useEffect, useState } from "react";
import {
  currentAccountUser,
  loadAccountOrders,
  loadAccountProfile,
  onAccountChange,
  type AccountOrder,
  type AccountProfile,
} from "@/lib/accountSession";
import { loadTrackedShopOrders, orderAccessToken } from "@/lib/shopTracking";

export interface AccountState {
  /** False until the first read has finished. */
  ready: boolean;
  signedIn: boolean;
  hasOrderAccess: boolean;
  userId: string | null;
  email: string;
  profile: AccountProfile | null;
  orders: AccountOrder[];
  loadError: boolean;
  /** Read the login, details and orders again. */
  refresh: () => Promise<void>;
}

export const useAccount = (): AccountState => {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [hasOrderAccess, setHasOrderAccess] = useState(false);

  const refresh = useCallback(async () => {
    setLoadError(false);
    try {
    const user = await currentAccountUser();
    const guest = orderAccessToken() ? await loadTrackedShopOrders(true) : null;
    const separateGuest = Boolean(guest?.guestEmail && guest.guestEmail.trim().toLowerCase() !== user?.email?.trim().toLowerCase());
    if (!user || separateGuest) {
      setUserId(null);
      setEmail("");
      setProfile(null);
      setOrders([]);
      setHasOrderAccess(Boolean(orderAccessToken()));
      if (orderAccessToken()) {
        const shop = guest ?? await loadTrackedShopOrders(true);
        setEmail(shop.guestEmail);
        setProfile({id:"guest",displayName:shop.guestName,phone:"",recordMissing:false});
        setOrders(shop.orders);
      }
      setReady(true);
      return;
    }
    setUserId(user.id);
    setHasOrderAccess(false);
    setEmail(String(user.email ?? ""));
    const [loadedProfile, loadedOrders] = await Promise.all([
      loadAccountProfile(user.id),
      loadAccountOrders(),
    ]);
    setProfile(loadedProfile);
    setOrders(loadedOrders);
    } catch {
      setOrders([]);
      setLoadError(true);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return onAccountChange(() => {
      void refresh();
    });
  }, [refresh]);

  return { ready, signedIn: Boolean(userId), hasOrderAccess, userId, email, profile, orders, loadError, refresh };
};

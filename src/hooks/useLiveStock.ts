import { useEffect } from "react";
import { loadLiveStock, refreshLiveStock } from "@/lib/liveStock";

/**
 * Keeps the "how many are left" numbers up to date while the site is open:
 * read once on open, then again whenever the visitor comes back to the tab.
 */
export const useLiveStock = () => {
  useEffect(() => {
    loadLiveStock();

    const onShow = () => {
      if (document.visibilityState === "visible") refreshLiveStock();
    };
    document.addEventListener("visibilitychange", onShow);

    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);
};

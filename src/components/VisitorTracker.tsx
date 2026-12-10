import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { sendPageview } from "@/lib/visitorTracking";

/**
 * Counts one visit per page while the Statcounter values in
 * src/lib/visitorTracking.ts are filled in. Shows nothing on screen.
 */
export const VisitorTracker = () => {
  const location = useLocation();

  useEffect(() => {
    // pathname only, so filtering the shop by collection is not counted
    // as a brand new page.
    sendPageview();
  }, [location.pathname]);

  return null;
};

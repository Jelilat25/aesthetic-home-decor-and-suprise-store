import { useLiveStock } from "@/hooks/useLiveStock";

/**
 * Invisible helper: reads the live stock numbers from the backend as soon as
 * the site opens, so "Not available" and the bag limits use the real count.
 * Rendered once in src/App.tsx.
 */
export const LiveStock = () => {
  useLiveStock();
  return null;
};

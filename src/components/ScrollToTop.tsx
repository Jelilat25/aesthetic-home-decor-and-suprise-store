import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/* Goes to the top on every new page. If the link ends in "#something"
 * (e.g. /about#faq or /contact#contact-form) it scrolls to that section instead. */
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

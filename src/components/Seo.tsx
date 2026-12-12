import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { brand, homeContent } from "@/content/siteContent";
import { getProductBySlug } from "@/data/products";

const SITE_NAME = brand.name;
const DEFAULT_DESCRIPTION = homeContent.hero.text;
// The public address is written once, in src/content/siteContent.ts (brand.siteUrl).
const SITE_ADDRESS = brand.siteUrl.replace(/\/+$/, "");

const setMeta = (selector: string, attribute: "name" | "property", key: string, content: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
};

const setStructuredData = (data: Record<string, unknown>) => {
  let script = document.head.querySelector<HTMLScriptElement>("#structured-data");
  if (!script) {
    script = document.createElement("script");
    script.id = "structured-data";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.text = JSON.stringify(data);
};

/**
 * Gives each public page its own search title, description and canonical link.
 * Cart, checkout and missing pages are marked noindex because they are not
 * useful public search destinations.
 */
export const Seo = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    const canonicalUrl = `${SITE_ADDRESS}${base}${pathname === "/" ? "/" : pathname}`;
    const productMatch = pathname.match(/^\/product\/([^/]+)$/);
    const product = productMatch ? getProductBySlug(decodeURIComponent(productMatch[1])) : undefined;
    const isPrivatePage = pathname === "/cart" || pathname === "/checkout" || pathname === "/wishlist" || pathname === "/account" || pathname === "/reset-password";
    const isNotFound = pathname !== "/" && pathname !== "/products" && pathname !== "/about" && pathname !== "/contact" && !product && !isPrivatePage;

    let title = `${SITE_NAME} — Curated Home Decor & Lifestyle Pieces`;
    let description = DEFAULT_DESCRIPTION;

    if (pathname === "/products") {
      title = `Shop All Home Decor | ${SITE_NAME}`;
      description = "Browse handcrafted lighting, ceramics, furniture, textiles and decorative objects curated for considered living.";
    } else if (pathname === "/about") {
      title = `Our Story | ${SITE_NAME}`;
      description = "Discover the philosophy, craftsmanship and slow-living values behind Jelilat Decor's curated home collection.";
    } else if (pathname === "/contact") {
      title = `Contact & Support | ${SITE_NAME}`;
      description = "Get in touch with Jelilat Decor — send a message, call, or find us on social media.";
    } else if (product) {
      title = `${product.name} | ${SITE_NAME}`;
      description = product.description;
    } else if (isPrivatePage) {
      title = `${pathname === "/cart" ? "Shopping Bag" : pathname === "/wishlist" ? "Wishlist" : pathname === "/account" ? "Your Account" : pathname === "/reset-password" ? "Reset Password" : "Checkout"} | ${SITE_NAME}`;
    } else if (isNotFound) {
      title = `Page Not Found | ${SITE_NAME}`;
    }

    const robots = isPrivatePage || isNotFound
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large, max-snippet:-1";

    document.title = title;
    setMeta('meta[name="description"]', "name", "description", description);
    setMeta('meta[name="robots"]', "name", "robots", robots);
    setMeta('meta[property="og:title"]', "property", "og:title", title);
    setMeta('meta[property="og:description"]', "property", "og:description", description);
    setMeta('meta[property="og:type"]', "property", "og:type", product ? "product" : "website");
    setMeta('meta[property="og:site_name"]', "property", "og:site_name", SITE_NAME);
    setMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", description);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const graph: Record<string, unknown>[] = [
      {
        "@type": "Organization",
        "@id": `${canonicalUrl}#organization`,
        name: SITE_NAME,
        url: canonicalUrl,
        email: brand.email,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_ADDRESS}${base}/#website`,
        name: SITE_NAME,
        url: `${SITE_ADDRESS}${base}/`,
        inLanguage: "en",
      },
    ];

    if (product) {
      graph.push({
        "@type": "Product",
        name: product.name,
        description: product.longDescription,
        image: product.images,
        category: product.collection,
        material: product.materials,
        brand: { "@type": "Brand", name: SITE_NAME },
        url: canonicalUrl,
      });
    }

    setStructuredData({ "@context": "https://schema.org", "@graph": graph });
  }, [pathname]);

  return null;
};

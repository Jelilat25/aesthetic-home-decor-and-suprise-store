import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { collections } from "@/data/products";
// All footer words, links and contact details are edited in src/content/siteContent.ts
import { SocialIcons, isFilled } from "@/components/SocialIcons";
import { brand, footerContent } from "@/content/siteContent";

export const Footer = () => {
  return (
    <footer className="bg-foreground text-background">
      {/* Top bar */}
      <div className="border-b border-background/10">
        <div className="container-full py-12 md:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <Link
                to="/"
                className="font-serif text-3xl md:text-4xl tracking-tight text-background"
              >
                {brand.name}
              </Link>
              <p className="mt-3 text-sm text-background/50 leading-relaxed max-w-xs">
                {brand.tagline}
              </p>
            </div>

            {/* Newsletter in footer */}
            <div className="max-w-sm w-full">
              <p className="text-[10px] font-semibold tracking-[0.3em] uppercase text-background/40 mb-3">
                {footerContent.newsletterTitle}
              </p>
              <form className="flex gap-0">
                <input
                  type="email"
                  placeholder={footerContent.newsletterPlaceholder}
                  className="flex-1 h-12 px-4 text-sm bg-background/5 border border-background/15 text-background placeholder:text-background/30 focus:outline-none focus:border-background/40 transition-colors"
                />
                <button
                  type="submit"
                  className="h-12 px-5 text-sm font-medium bg-background text-foreground hover:bg-background/90 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="container-full py-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Collections */}
          <div>
            <h4 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-background/40 mb-5">
              {footerContent.collectionsTitle}
            </h4>
            <ul className="space-y-3">
              {collections.slice(0, 6).map((collection) => (
                <li key={collection.id}>
                  <Link
                    to={`/products?collection=${collection.slug}`}
                    className="text-sm text-background/60 hover:text-background transition-colors duration-300"
                  >
                    {collection.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-background/40 mb-5">
              {footerContent.exploreTitle}
            </h4>
            <ul className="space-y-3">
              {footerContent.exploreLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-background/60 hover:text-background transition-colors duration-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-background/40 mb-5">
              {footerContent.supportTitle}
            </h4>
            <ul className="space-y-3">
              {footerContent.supportLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-background/60 hover:text-background transition-colors duration-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-background/40 mb-5">
              {footerContent.contactTitle}
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href={`mailto:${brand.email}`}
                  className="text-sm text-background/60 hover:text-background transition-colors duration-300"
                >
                  {brand.email}
                </a>
              </li>
              {isFilled(brand.phone) && (
                <li>
                  <a href={`tel:${brand.phone.replace(/[^+\d]/g, "")}`} className="text-sm text-background/60 hover:text-background transition-colors duration-300">
                    {brand.phone}
                  </a>
                </li>
              )}
              {isFilled(brand.address) && (
                <li>
                  <p className="text-sm text-background/60 leading-relaxed whitespace-pre-line">{brand.address}</p>
                </li>
              )}
              <li>
                <p className="text-sm text-background/40 leading-relaxed">
                  {brand.openingHours}
                </p>
              </li>
            </ul>
            <h4 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-background/40 mt-8 mb-4">
              {footerContent.socialTitle}
            </h4>
            <SocialIcons tone="inverse" />
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-background/10">
        <div className="container-full py-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-background/30">
            © {new Date().getFullYear()} {brand.name}. {footerContent.copyright}
          </p>
          <div className="flex gap-8">
            {footerContent.legalLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-xs text-background/30 hover:text-background/60 transition-colors duration-300"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

/* SEARCH BOX — shows matching products (small photo, name, price) while typing.
 * Used on the home page and the shop/collections page.
 */
import { isAvailable, money, salePrice } from "@/lib/shop";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { products } from "@/data/products";
import { searchProducts } from "@/lib/productSearch";
import { cn } from "@/lib/utils";

export const ProductSearch = ({ className }: { className?: string }) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const results = useMemo(() => searchProducts(products, query), [query]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={boxRef} className={cn("relative w-full max-w-xl mx-auto", className)}>
      <div className="flex items-center gap-3 h-12 px-5 rounded-full bg-background border border-border shadow-sm focus-within:border-foreground transition-colors">
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) navigate(`/product/${results[0].slug}`);
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Search products, e.g. chair"
          aria-label="Search products"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label="Clear search" className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute z-50 left-0 right-0 mt-2 bg-background border border-border shadow-lg rounded-xl overflow-hidden max-h-96 overflow-y-auto">
          {results.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No products match "{query}"</p>
          ) : (
            results.map((p) => (
              <Link
                key={p.id}
                to={`/product/${p.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 p-3 hover:bg-accent transition-colors"
              >
                <img src={p.images[0]} alt="" className="w-12 h-12 object-cover rounded-md bg-muted shrink-0" />
                <span className="flex-1 text-sm text-foreground line-clamp-1">{p.name}</span>
                <span className="text-sm text-muted-foreground">{isAvailable(p.id) ? money(salePrice(p)) : "Not available"}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
};

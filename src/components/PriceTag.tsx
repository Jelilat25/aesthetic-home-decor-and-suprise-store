/* PRICE — shows the sale price with the old price crossed out during a sale.
 * Sale settings live in src/data/products.ts (salePercent / storeSale). */
import { Product } from "@/data/products";
import { discountPercent, money, salePrice } from "@/lib/shop";
import { cn } from "@/lib/utils";

export const PriceTag = ({ product, className }: { product: Product; className?: string }) => {
  const pct = discountPercent(product);
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span>{money(salePrice(product))}</span>
      {pct > 0 && (
        <>
          <span className="text-[0.8em] text-muted-foreground line-through">{money(product.price)}</span>
          <span className="text-[0.7em] font-semibold text-primary">-{pct}%</span>
        </>
      )}
    </span>
  );
};

import { Link } from "react-router-dom";
import { Heart, Plus } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Product, collections } from "@/data/products";
import { useWishlist } from "@/hooks/useWishlist";
import { cn } from "@/lib/utils";
import { isAvailable } from "@/lib/shop";
import { PriceTag } from "@/components/PriceTag";
import { discountPercent } from "@/lib/shop";

interface ProductCardProps {
  product: Product;
  index?: number;
  variant?: "default" | "large";
}

export const ProductCard = ({ product, index = 0, variant = "default" }: ProductCardProps) => {
  const { addItem, removeItem, isInWishlist } = useWishlist();
  const inWishlist = isInWishlist(product.id);
  const addToCart = useCart((s) => s.addItem);
  const { toast } = useToast();

  // Quick "+" button: adds one to the bag without opening the product page.
  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!available) return;
    addToCart(product, 1);
    toast({ title: "Added to bag", description: product.name });
  };
  const available = isAvailable(product.id);
  const pct = discountPercent(product);
  const collection = collections.find((c) => c.id === product.collection);
  const hasSecondImage = product.images.length > 1;

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inWishlist) {
      removeItem(product.id);
    } else {
      addItem(product);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.7, delay: index * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="group"
    >
      <Link to={`/product/${product.slug}`} className="block">
        {/* Image Container */}
        <div
          className={cn(
            "relative overflow-hidden bg-muted/50 mb-3 sm:mb-5",
            variant === "large" ? "aspect-[3/4]" : "aspect-[4/5]"
          )}
        >
          {/* Primary Image */}
          <img
            src={product.images[0]}
            alt={product.name}
            className={cn(
              "w-full h-full object-cover transition-all duration-[1s] ease-out",
              hasSecondImage
                ? "group-hover:opacity-0 group-hover:scale-105"
                : "group-hover:scale-105"
            )}
          />

          {/* Secondary Image (hover) */}
          {hasSecondImage && (
            <img
              src={product.images[1]}
              alt={`${product.name} - alternate view`}
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 transition-all duration-[1s] ease-out group-hover:opacity-100 group-hover:scale-100"
            />
          )}

          {!available && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
              <span className="px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase bg-foreground text-background">
                Not available
              </span>
            </div>
          )}

          {/* Gradient Overlay on Hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          {/* Wishlist button */}
          <button
            onClick={handleWishlistToggle}
            className={cn(
              "absolute z-20 top-2 right-2 sm:top-4 sm:right-4 p-2 sm:p-2.5 rounded-full transition-all duration-300",
              "bg-background/90 backdrop-blur-md hover:bg-background shadow-sm"
            )}
            aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className={cn(
                "w-4 h-4 transition-all duration-300",
                inWishlist ? "fill-primary text-primary scale-110" : "text-foreground"
              )}
            />
          </button>

          {/* Badges */}
          <div className="absolute top-2 left-2 sm:top-5 sm:left-5 flex flex-col gap-2">
            {pct > 0 && available && (
              <span className="px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-semibold tracking-[0.2em] uppercase bg-destructive text-destructive-foreground">
                {pct}% off
              </span>
            )}
            {product.new && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-semibold tracking-[0.2em] uppercase bg-foreground text-background"
              >
                New
              </motion.span>
            )}
            {product.featured && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-semibold tracking-[0.2em] uppercase bg-primary text-primary-foreground"
              >
                Featured
              </motion.span>
            )}
          </div>

          {/* Quick View Indicator */}
          <div className="hidden md:flex absolute bottom-0 left-0 right-0 items-center justify-center pb-6 opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 delay-100">
            <span className="px-6 py-2.5 text-xs font-medium tracking-[0.15em] uppercase bg-background/95 backdrop-blur-md text-foreground shadow-lg">
              View Details
            </span>
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-2">
          {/* Collection label */}
          {collection && (
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-muted-foreground/70 transition-colors duration-300 group-hover:text-primary">
              {collection.name}
            </p>
          )}

          <h3 className="font-serif text-base sm:text-xl text-foreground line-clamp-2 transition-colors duration-300 group-hover:text-primary leading-snug">
            {product.name}
          </h3>

          <p className="hidden sm:block text-sm text-muted-foreground line-clamp-1 leading-relaxed">
            {product.description}
          </p>

          <div className="flex items-center gap-3 pt-1">
            <p className="flex-1 text-sm sm:text-base font-medium text-foreground tracking-wide">
              <PriceTag product={product} />
            </p>
            {product.materials && (
              <>
                <span className="hidden sm:block w-px h-3 bg-border" />
                <p className="hidden sm:block text-xs text-muted-foreground/60 tracking-wide">
                  {product.materials.split(",")[0]}
                </p>
              </>
            )}
            <button
              onClick={handleQuickAdd}
              disabled={!available}
              aria-label={`Add ${product.name} to bag`}
              className="shrink-0 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-foreground text-background flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-30 disabled:pointer-events-none"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </Link>
    </motion.article>
  );
};

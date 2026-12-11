/* WISHLIST PAGE — items a visitor saved with the heart (not in the bag).
 * Saved items stay on the visitor's own device. Sold-out or removed products
 * show "Not available" and can't be moved to the bag.
 */
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { PriceTag } from "@/components/PriceTag";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";
import { currentProduct, isAvailable } from "@/lib/shop";

const Wishlist = () => {
  const { items, removeItem } = useWishlist();
  const addToCart = useCart((s) => s.addItem);
  const { toast } = useToast();

  return (
    <Layout>
      <section className="py-10 md:py-16">
        <div className="container-full">
          <h1 className="font-serif text-4xl md:text-5xl mb-2">Your Wishlist</h1>
          <p className="text-muted-foreground mb-10">
            Saved for later — these are not in your bag until you add them.
          </p>

          {items.length === 0 ? (
            <div className="py-20 text-center">
              <Heart className="w-14 h-14 mx-auto mb-6 text-muted-foreground/30" />
              <p className="text-muted-foreground mb-8">Your wishlist is empty. Tap the heart on any product to save it.</p>
              <Button asChild className="rounded-none px-10 py-6 text-sm tracking-[0.15em] uppercase">
                <Link to="/products">Browse products</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 md:gap-10">
              {items.map((saved) => {
                const product = currentProduct(saved.id) ?? saved;
                const available = isAvailable(saved.id);
                return (
                  <article key={saved.id} className="flex flex-col">
                    <Link to={`/product/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-muted/50 mb-3">
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                      {!available && (
                        <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                          <span className="px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase bg-foreground text-background">
                            Not available
                          </span>
                        </div>
                      )}
                    </Link>
                    <h2 className="font-serif text-base sm:text-xl leading-snug">{product.name}</h2>
                    <p className="text-sm mb-3">
                      {available ? <PriceTag product={product} /> : <span className="text-destructive">Not available</span>}
                    </p>
                    <div className="mt-auto flex gap-2">
                      <Button
                        className="flex-1 rounded-none text-xs tracking-[0.1em] uppercase"
                        disabled={!available}
                        onClick={() => {
                          addToCart(product, 1);
                          toast({ title: "Added to bag", description: product.name });
                        }}
                      >
                        <ShoppingBag className="w-4 h-4 mr-2" /> Add to bag
                      </Button>
                      <Button variant="outline" className="rounded-none" aria-label={`Remove ${product.name}`} onClick={() => removeItem(saved.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Wishlist;

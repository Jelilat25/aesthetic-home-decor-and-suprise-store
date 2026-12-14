import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { Layout } from "@/components/Layout";
import { useCart } from "@/hooks/useCart";
import { currentProduct, isAvailable, money, salePrice, stockLeft } from "@/lib/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { shippingSettings, statePrices } from "@/data/shipping";
import { isNigeria, shippingFor } from "@/lib/shipping";
import { brand, contactContent } from "@/content/siteContent";
import { useToast } from "@/hooks/use-toast";
import { shopClient } from "@/lib/shopBackend";
import { refreshLiveStock } from "@/lib/liveStock";
import { accountOrderToken, rememberOrderAccess } from "@/lib/shopTracking";
import { checkoutStockChanged } from "@/lib/checkoutRequest";
import { shopBackend } from "@/lib/shopBackend";
import { createBachsPayment, paymentCodeNote } from "@/lib/bachsPayment";

const Checkout = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { items, getSubtotal, clearCart } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    country: "Nigeria",
    state: "",
    notes: "",
  });

  const subtotal = getSubtotal();
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [sendError, setSendError] = useState(false);
  // Shown when an item sold out while the customer was filling this form in.
  const [stockNote, setStockNote] = useState(false);
  const lines = items.map((i) => ({ productId: i.product.id, quantity: i.quantity }));
  const ship = shippingFor({ country: formData.country, state: formData.state, subtotal, lines });
  const shipping = ship.kind === "fee" ? ship.amount : 0;
  const total = subtotal + shipping;

  if (confirmedId) {
    return (
      <Layout>
        <div className="container-narrow py-28 text-center">
          <CheckCircle2 className="w-12 h-12 mx-auto mb-6 text-primary" />
          <h1 className="font-serif text-4xl mb-4">Order Request Received</h1>
          <p className="text-muted-foreground mb-2">Your order number is</p>
          <p className="font-serif text-3xl mb-6" data-testid="order-id">{confirmedId}</p>
          <p className="text-muted-foreground mb-8">
            Please keep this number. We'll contact you shortly to complete your order.
          </p>
          <Button asChild size="lg" className="rounded-none px-10 py-6 text-sm tracking-[0.15em] uppercase btn-premium">
            <Link to="/products">Continue Shopping</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  if (items.length === 0) {
    return (
      <Layout>
        <div className="container-narrow py-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-serif text-4xl mb-4">No Items to Checkout</h1>
            <p className="text-muted-foreground mb-8">
              Your bag is empty. Add some items before checking out.
            </p>
            <Button
              asChild
              size="lg"
              className="rounded-none px-10 py-6 text-sm tracking-[0.15em] uppercase btn-premium"
            >
              <Link to="/products">
                Start Shopping
                <ArrowRight className="ml-3 w-4 h-4" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </Layout>
    );
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSendError(false);
    setStockNote(false);
    if (checkoutStockChanged(items,stockLeft)) {
      setStockNote(true);
      setIsSubmitting(false);
      void refreshLiveStock();
      return;
    }

    /* What the customer is buying. `starting_stock` is the number on the
     * `stock:` line in src/data/products.ts — the order function only uses it
     * the first time a product is ever ordered. `quantity` is capped at what
     * is left, so a bad number can never be sent. */
    const bought = items
      .filter((i) => isAvailable(i.product.id))
      .map((i) => {
        const p = currentProduct(i.product.id) ?? i.product;
        const qty = Math.min(i.quantity, stockLeft(i.product.id));
        return {
          product_id: p.id,
          quantity: qty,
          starting_stock: Math.floor(p.stock ?? 10),
          text: `${p.name} × ${qty} @ ${money(salePrice(p))} = ${money(salePrice(p) * qty)}`,
        };
      });

    if (bought.length === 0) {
      setSendError(true);
      setIsSubmitting(false);
      return;
    }

    const shippingText = ship.kind === "fee" ? money(shipping) : shippingSettings.contactMessage;

    /* The details that go into your Formspree email. The order number is
     * added by the order function on the server, not here. */
    const order = {
      name: `${formData.firstName} ${formData.lastName}`,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      city: formData.city,
      state: isNigeria(formData.country) ? formData.state : "",
      postalCode: formData.postalCode,
      country: formData.country,
      notes: formData.notes,
      items: bought.map((b) => b.text).join("\n"),
      subtotal: money(subtotal),
      shipping: shippingText,
      total: ship.kind === "fee" ? money(total) : `${money(total)} + shipping (to be confirmed)`,
    };

    try {
      const account_token = await accountOrderToken();
      // Keep an unchanged request ID across retries and reloads. The server
      // reserves once and never sends a second email for an accepted repeat.
      const requestShape = JSON.stringify({order,bought: bought.map(({product_id,quantity,starting_stock}) => ({product_id,quantity,starting_stock})),account: Boolean(account_token)});
      let request_id = crypto.randomUUID();
      try {
        const previous = JSON.parse(sessionStorage.getItem("jelilat-decor-checkout-request") ?? "null");
        if (previous?.shape === requestShape && typeof previous?.id === "string") request_id = previous.id;
        sessionStorage.setItem("jelilat-decor-checkout-request",JSON.stringify({shape:requestShape,id:request_id}));
      } catch { /* Session storage is optional; this attempt still has an ID. */ }
      /* One call to the order function does everything on the server:
       *   1. take the stock out (all items, or nothing at all)
       *   2. email the order to your Formspree address
       *   3. put the stock back if the email fails
       *   4. hand back the order number to show the customer */
      const { data, error } = await shopClient.functions.invoke("place-order", {
        body: {
          formspree_url: contactContent.formspreeUrl,
          request_id,
          account_token: account_token || undefined,
          order,
          items: bought.map(({ product_id, quantity, starting_stock }) => ({
            product_id,
            quantity,
            starting_stock,
          })),
        },
      });

      if (error) {
        const status = (error.context as Response | undefined)?.status;
        if (status === 409) {
          // Something sold out while this form was being filled in.
          setStockNote(true);
          toast({
            title: "Some items are gone",
            description: "A few items sold out while you were filling this in. Please check your bag.",
          });
        } else if (status === 429) {
          // The shop limits how many orders one visitor can send in a short time.
          setSendError(true);
          toast({ title: "Please wait a little", description: "Too many orders were sent in a short time. Please wait a few minutes and try again." });
        } else {
          setSendError(true);
          toast({ title: "Order not sent", description: "Please check your connection and try again." });
        }
        refreshLiveStock();
        return;
      }

      const orderId = String((data as { order_id?: string } | null)?.order_id ?? "");
      if (!orderId) throw new Error("no order number");
      const trackingToken = typeof data?.tracking_token === "string" ? data.tracking_token : "";
      if (trackingToken) rememberOrderAccess(trackingToken);

      clearCart();
      try { sessionStorage.removeItem("jelilat-decor-checkout-request"); } catch { /* Optional storage. */ }
      let paymentError = false; let paymentCode = "";
      if (shopBackend === "separate" && trackingToken && data?.needs_review !== true) {
        try {
          // The accepted order ID, not a browser price, starts secure payment.
          const payment = await createBachsPayment(request_id);
          if (!payment.paid) {
            window.location.assign(payment.checkoutUrl);
            return;
          }
        } catch (error) { paymentError = true; paymentCode = paymentCodeNote(error); }
      }
      if (trackingToken) navigate("/account",{replace:true,state:{orderConfirmed:true,needsReview:data?.needs_review === true,paymentError,paymentCode}});
      else setConfirmedId(orderId);
      refreshLiveStock();
      window.scrollTo(0, 0);
    } catch {
      setSendError(true);
      toast({ title: "Order not sent", description: "Please check your connection and try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      {/* Breadcrumb */}
      <div className="container-full py-6 border-b border-border">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Link to="/cart" className="hover:text-foreground transition-colors">
            Your Bag
          </Link>
          <span className="text-border">/</span>
          <span className="text-foreground">Checkout</span>
        </div>
      </div>

      {/* Coming Soon Banner */}
      <div className="bg-primary/5 border-b border-primary/10">
        <div className="container-full py-4">
          <div className="flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-primary" />
            <p>
              <span className="font-medium">{shopBackend === "separate" ? "Secure online payment by Bachs." : "Online payment coming soon."}</span>{" "}
              <span className="text-muted-foreground">
                {shopBackend === "separate"
                  ? "Submit your order, then continue to Bachs' secure page. Your card details never touch this website."
                  : "Submit your order request and you'll get an order number; we'll contact you to complete payment."}
              </span>
            </p>
          </div>
        </div>
      </div>

      <section className="py-10 md:py-16">
        <div className="container-full">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="font-serif text-4xl md:text-5xl mb-12"
          >
            Checkout
          </motion.h1>

          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Form */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-7"
            >
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Contact Information */}
                <div>
                  <h2 className="font-serif text-xl mb-6">
                    Contact Information
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="firstName"
                        className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                      >
                        First Name *
                      </label>
                      <Input
                        id="firstName"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        required
                        className="rounded-none h-12"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="lastName"
                        className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                      >
                        Last Name *
                      </label>
                      <Input
                        id="lastName"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        required
                        className="rounded-none h-12"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                      >
                        Email *
                      </label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        className="rounded-none h-12"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="phone"
                        className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                      >
                        Phone
                      </label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="rounded-none h-12"
                      />
                    </div>
                  </div>
                </div>

                {/* Shipping Address */}
                <div>
                  <h2 className="font-serif text-xl mb-6">Shipping Address</h2>
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="address"
                        className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                      >
                        Street Address *
                      </label>
                      <Input
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        required
                        className="rounded-none h-12"
                      />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label
                          htmlFor="city"
                          className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                        >
                          City *
                        </label>
                        <Input
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          required
                          className="rounded-none h-12"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="postalCode"
                          className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2"
                        >
                          Postal Code *
                        </label>
                        <Input
                          id="postalCode"
                          name="postalCode"
                          value={formData.postalCode}
                          onChange={handleInputChange}
                          required
                          className="rounded-none h-12"
                        />
                      </div>
                      <div>
                        <label htmlFor="country" className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2">
                          Country *
                        </label>
                        <Input id="country" name="country" value={formData.country} onChange={handleInputChange} required className="rounded-none h-12" />
                      </div>
                    </div>
                    {isNigeria(formData.country) && (
                      <div>
                        <label htmlFor="state" className="block text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-2">
                          State *
                        </label>
                        <select id="state" name="state" value={formData.state} onChange={handleInputChange} required
                          className="w-full h-12 border border-input bg-background px-3 text-sm">
                          <option value="">Choose your state</option>
                          {Object.keys(statePrices).map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Order Notes */}
                <div>
                  <h2 className="font-serif text-xl mb-6">Order Notes</h2>
                  <Textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Any special requests or notes for your order..."
                    className="rounded-none min-h-[120px]"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full rounded-none py-6 text-sm tracking-[0.15em] uppercase btn-premium"
                >
                  {isSubmitting ? (
                    shopBackend === "separate" ? "Preparing Secure Payment…" : "Submitting..."
                  ) : (
                    <>
                      {shopBackend === "separate" ? "Continue to Secure Payment" : "Submit Order Request"}
                      <ArrowRight className="ml-3 w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            </motion.div>

            {/* Order Summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="lg:col-span-5"
            >
              <div className="bg-linen p-8 lg:sticky lg:top-28">
                <h2 className="font-serif text-2xl mb-6">Order Summary</h2>

                {/* Items */}
                <div className="space-y-4 mb-6">
                  {items.filter((item) => isAvailable(item.product.id)).map((item) => (
                    <div key={item.product.id} className="flex gap-4">
                      <div className="w-16 h-20 bg-muted/30 overflow-hidden">
                        <img
                          src={item.product.images[0]}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium line-clamp-1">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Qty: {Math.min(item.quantity, stockLeft(item.product.id))}
                        </p>
                        <p className="text-sm mt-1">
                          {money(salePrice(currentProduct(item.product.id) ?? item.product) * Math.min(item.quantity, stockLeft(item.product.id)))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-4 space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{money(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Shipping</span>
                    <span data-testid="shipping">
                      {ship.kind === "contact"
                        ? "To be confirmed"
                        : shipping === 0 ? "Free" : money(shipping)}
                    </span>
                  </div>
                  {ship.kind === "contact" && (isNigeria(formData.country) ? formData.state || shippingSettings.contactForAllShipping : formData.country) && (
                    <p className="text-xs text-muted-foreground">{shippingSettings.contactMessage}</p>
                  )}
                </div>

                <div className="border-t border-border pt-4">
                  <div className="flex justify-between font-serif text-xl">
                    <span>Total</span>
                    <span data-testid="total">{money(total)}</span>
                  </div>
                </div>
                {stockNote && (
                  <p className="text-sm text-destructive mt-4">
                    Some items sold out while you were filling this in. Please check your bag and try again.
                  </p>
                )}
                {sendError && <p className="text-sm text-destructive mt-4">Your order could not be sent. Please try again.</p>}

                {/* Contact Info */}
                <div className="mt-8 pt-6 border-t border-border">
                  <p className="text-[11px] font-semibold tracking-[0.15em] uppercase text-muted-foreground/60 mb-3">
                    Questions?
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Email us at{" "}
                    <a
                      href={`mailto:${brand.email}`}
                      className="text-foreground underline"
                    >
                      {brand.email}
                    </a>
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Checkout;

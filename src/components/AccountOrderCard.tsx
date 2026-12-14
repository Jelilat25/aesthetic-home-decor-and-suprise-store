import { Check, CreditCard, MapPin, Package, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { accountContent as copy } from "@/content/siteContent";
import { type AccountOrder, minorToUnits } from "@/lib/accountSession";
import { money } from "@/lib/shop";

export function AccountOrderCard({ order, onPay, paymentBusy = false }: { order: AccountOrder; onPay?: (order: AccountOrder) => void; paymentBusy?: boolean }) {
  const progress = copy.statusSteps.indexOf(order.orderStatus);
  const shipping = order.shipping;
  return <li className="border border-border rounded-sm overflow-hidden">
    <div className="bg-muted/40 p-5 md:px-7 flex flex-wrap justify-between gap-4 border-b border-border">
      <div className="min-w-0"><p className="text-xs text-muted-foreground mb-1">{copy.orderDateLabel} {new Date(order.createdAt).toLocaleDateString()}</p>
        <h3 className="font-serif text-xl break-all">{order.reference}</h3></div>
      <div className="flex flex-col items-start sm:items-end gap-1"><span className="text-xs text-muted-foreground">{copy.totalLabel}</span><span className="font-medium">{order.totalText || money(minorToUnits(order.totalMinor), order.currency)}</span></div>
    </div>
    <div className="p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h4 className="font-serif text-xl flex items-center gap-2"><Truck className="h-5 w-5 text-primary" />{copy.deliveryTitle}</h4>
        <span className={`text-xs px-3 py-1.5 rounded-sm ${order.orderStatus === "Cancelled" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>{order.orderStatus}</span>
      </div>
      {progress >= 0 && <ol className="grid grid-cols-5 gap-1 mb-7" aria-label={copy.deliveryTitle}>
        {copy.statusSteps.map((step, index) => <li key={step} aria-current={index === progress ? "step" : undefined} className="min-w-0">
          <div className={`h-1 mb-3 ${index <= progress ? "bg-primary" : "bg-border"}`} />
          <div className="flex items-center gap-1 mb-1">{index < progress ? <Check className="h-3 w-3 text-primary" /> : <span className={`h-2 w-2 rounded-full ${index === progress ? "bg-primary" : "bg-border"}`} />}</div>
          <span className={`block text-[10px] sm:text-xs leading-normal break-words ${index === progress ? "font-medium text-primary" : "text-muted-foreground"}`}>{step}</span>
        </li>)}
      </ol>}
      {order.requestStatus && order.requestStatus !== "sent" && <p className="mb-6 text-sm text-muted-foreground">{copy.orderUnderReview}</p>}
      <div className="grid md:grid-cols-2 gap-6 md:gap-10 border-t border-border pt-6">
        <section><h4 className="font-serif text-xl mb-4 flex gap-2 items-center"><Package className="h-4 w-4 text-primary" />{copy.orderDetailsTitle}</h4>
          {order.itemsText && <p className="whitespace-pre-line text-sm leading-relaxed mb-4">{order.itemsText}</p>}
          {order.items.length > 0 && <ul className="space-y-2 text-sm mb-4">{order.items.map((item, index) => <li key={index}>{item.quantity} × {item.name} — {money(minorToUnits(item.lineTotalMinor), order.currency)}</li>)}</ul>}
          <dl className="text-sm flex flex-wrap gap-2"><dt className="text-muted-foreground">{copy.paymentLine}</dt><dd>{order.paymentStatus}</dd></dl>
          {order.paymentStatus === "Failed" && <p className="mt-3 text-sm text-muted-foreground">{copy.paymentFailed}</p>}
          {onPay && ["Pending","Failed"].includes(order.paymentStatus) && order.requestStatus === "sent" && !order.totalText?.includes("+ shipping") && <Button onClick={() => onPay(order)} disabled={paymentBusy} className="mt-5 gap-2 rounded-none text-xs tracking-[0.12em] uppercase">
            <CreditCard className="h-4 w-4" />{paymentBusy ? copy.openingPayment : copy.payNow}
          </Button>}
        </section>
        <section className="border-t md:border-t-0 md:border-l border-border pt-6 md:pt-0 md:pl-8"><h4 className="font-serif text-xl mb-4 flex gap-2 items-center"><MapPin className="h-4 w-4 text-primary" />{copy.shippingTitle}</h4>
          {shipping?.address ? <address className="not-italic text-sm leading-relaxed break-words">
            <p className="font-medium">{shipping.name}</p><p>{shipping.address}</p><p>{[shipping.city, shipping.state, shipping.postalCode].filter(Boolean).join(", ")}</p><p>{shipping.country}</p>{shipping.phone && <p className="mt-2">{shipping.phone}</p>}
          </address> : <p className="text-sm text-muted-foreground">{copy.shippingUnavailable}</p>}
          {shipping?.fee && <p className="text-sm mt-3"><span className="text-muted-foreground">{copy.shippingFeeLabel}: </span>{shipping.fee}</p>}
        </section>
      </div>
    </div>
  </li>;
}
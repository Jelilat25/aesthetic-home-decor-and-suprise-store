import type { ReservedRequest } from "./processOrder.ts";
export interface ExternalRequestRow extends Omit<ReservedRequest,"claimed"> {
 request_id: string; order_status: string; payment_status: string;
 created_at: string; customer: Record<string,string>;
}
export function externalTrackingRow(row: ExternalRequestRow, contactMessage: string) {
 const sign=({USD:"$",NGN:"₦"} as Record<string,string>)[row.currency]??`${row.currency} `;
 const money=(minor:number)=>`${sign}${(minor/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
 return {id:row.request_id,reference:row.reference,order_status:row.order_status,
  payment_status:row.payment_status,request_status:row.status,created_at:row.created_at,
  snapshot:{...row.customer,
   items:row.items.map(i=>`${i.name} × ${i.quantity} @ ${money(i.unit_price_minor)} = ${money(i.line_total_minor)}`).join("\n"),
   subtotal:money(row.subtotal_minor),shipping:row.contact_for_shipping?contactMessage:money(row.shipping_minor),
   total:money(row.total_minor)+(row.contact_for_shipping?" + shipping (to be confirmed)":""),
  }};
}
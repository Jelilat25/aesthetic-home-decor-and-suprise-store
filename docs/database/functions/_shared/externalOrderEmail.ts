import type { OrderCustomer, ReservedRequest } from "./processOrder.ts";

export interface OrderEmailConfig {
 senderName: string; senderEmail: string; replyTo: string; brandName: string; accountUrl: string;
 orderConfirmed: { subject: string; heading: string; intro: string; paymentNote: string; buttonText: string; footer: string };
 paymentConfirmed: { subject: string; heading: string; intro: string; buttonText: string; footer: string };
}
export interface EmailMessage {
 sender: { name: string; email: string }; replyTo: { email: string }; to: { email: string; name: string }[];
 subject: string; htmlContent: string; textContent: string; tags: string[];
}
export type EmailOutcome = { status: "sent" | "failed" | "uncertain"; messageId?: string };
export interface NotifierDependencies {
 config: OrderEmailConfig; contactMessage: string;
 /** null when the email service is not configured yet: nothing is claimed or sent. */
 send: ((message: EmailMessage) => Promise<EmailOutcome>) | null;
 claim(requestId: string, kind: string): Promise<boolean>;
 finish(requestId: string, kind: string, status: EmailOutcome["status"], messageId?: string): Promise<void>;
}

const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c =>
 ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);

/** Builds the customer's order-received email from trusted, saved order values only. */
export function orderConfirmedEmail(config: OrderEmailConfig, contactMessage: string, order: OrderCustomer, reserved: ReservedRequest): EmailMessage {
 const words = config.orderConfirmed;
 const values = { name: order.name, reference: reserved.reference, brand: config.brandName };
 const safe = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, escapeHtml(v)]));
 const sign = ({ USD: "$", NGN: "₦" } as Record<string, string>)[reserved.currency] ?? `${reserved.currency} `;
 const emailMoney = (minor: number) => `${sign}${(minor / 100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
 const shipping = reserved.contact_for_shipping ? contactMessage : emailMoney(reserved.shipping_minor);
 const total = emailMoney(reserved.total_minor) + (reserved.contact_for_shipping ? " + shipping (to be confirmed)" : "");
 const address = [order.address, [order.city, order.state, order.postalCode].filter(Boolean).join(", "), order.country].filter(Boolean);
 const cell = "padding:8px 0;border-bottom:1px solid #e8e0d5;font-size:14px;";
 const rows = reserved.items.map(i => `<tr><td style="${cell}">${escapeHtml(i.name)} × ${i.quantity}</td><td style="${cell}text-align:right;">${emailMoney(i.line_total_minor)}</td></tr>`).join("");
 const sum = (label: string, value: string, bold = false) =>
  `<tr><td style="padding:6px 0;font-size:14px;${bold ? "font-weight:bold;" : ""}">${label}</td><td style="padding:6px 0;font-size:14px;text-align:right;${bold ? "font-weight:bold;" : ""}">${escapeHtml(value)}</td></tr>`;
 const htmlContent = `<!doctype html><html><body style="margin:0;background:#f6f1ea;font-family:Georgia,'Times New Roman',serif;color:#2b2622;">
<div style="max-width:560px;margin:0 auto;padding:32px 20px;">
<p style="font-size:13px;letter-spacing:3px;text-transform:uppercase;margin:0 0 24px;">${escapeHtml(config.brandName)}</p>
<div style="background:#ffffff;padding:28px 24px;border:1px solid #e8e0d5;">
<h1 style="font-size:24px;font-weight:normal;margin:0 0 12px;">${fill(escapeHtml(words.heading), safe)}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 20px;">${fill(escapeHtml(words.intro), safe)}</p>
<p style="font-size:13px;margin:0 0 4px;color:#7a6f63;">Order reference</p>
<p style="font-size:15px;margin:0 0 20px;word-break:break-all;">${escapeHtml(reserved.reference)}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${rows}
${sum("Subtotal", emailMoney(reserved.subtotal_minor))}${sum("Shipping", shipping)}${sum("Total", total, true)}</table>
<p style="font-size:13px;margin:20px 0 4px;color:#7a6f63;">Deliver to</p>
<p style="font-size:14px;line-height:1.6;margin:0 0 20px;">${[order.name, ...address, order.phone].filter(Boolean).map(escapeHtml).join("<br>")}</p>
<p style="font-size:14px;line-height:1.6;margin:0 0 24px;">${fill(escapeHtml(words.paymentNote), safe)}</p>
<a href="${escapeHtml(config.accountUrl)}" style="display:inline-block;background:#2b2622;color:#ffffff;text-decoration:none;padding:12px 22px;font-size:14px;">${escapeHtml(words.buttonText)}</a>
</div>
<p style="font-size:12px;line-height:1.6;color:#7a6f63;margin:20px 0 0;">${fill(escapeHtml(words.footer), safe)}</p>
</div></body></html>`;
 const textContent = [fill(words.heading, values), "", fill(words.intro, values), "", `Order reference: ${reserved.reference}`, "",
  ...reserved.items.map(i => `${i.name} × ${i.quantity} — ${emailMoney(i.line_total_minor)}`),
  `Subtotal: ${emailMoney(reserved.subtotal_minor)}`, `Shipping: ${shipping}`, `Total: ${total}`, "",
  "Deliver to:", order.name, ...address, order.phone, "", fill(words.paymentNote, values), "",
  `${words.buttonText}: ${config.accountUrl}`, "", fill(words.footer, values)].filter(line => line !== undefined).join("\n");
 return { sender: { name: config.senderName, email: config.senderEmail }, replyTo: { email: config.replyTo },
  to: [{ email: order.email.trim().toLowerCase(), name: order.name }], subject: fill(words.subject, values).replace(/[\r\n]+/g, " "),
  htmlContent, textContent, tags: ["order_confirmed"] };
}

/** Builds the payment-confirmed email only from the verified, saved order. */
export function paymentConfirmedEmail(config: OrderEmailConfig, order: OrderCustomer, reserved: ReservedRequest): EmailMessage {
 const words = config.paymentConfirmed;
 const values = { name: order.name, reference: reserved.reference, brand: config.brandName };
 const safe = Object.fromEntries(Object.entries(values).map(([k,v]) => [k,escapeHtml(v)]));
 const sign = ({USD:"$",NGN:"₦"} as Record<string,string>)[reserved.currency] ?? `${reserved.currency} `;
 const emailMoney = (minor: number) => `${sign}${(minor/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
 const items = reserved.items.map(item => `${escapeHtml(item.name)} × ${item.quantity}`).join("<br>");
 const htmlContent = `<!doctype html><html><body style="margin:0;background:#f6f1ea;font-family:Georgia,'Times New Roman',serif;color:#2b2622;"><div style="max-width:560px;margin:0 auto;padding:32px 20px;"><p style="font-size:13px;letter-spacing:3px;text-transform:uppercase;">${escapeHtml(config.brandName)}</p><div style="background:#ffffff;padding:28px 24px;border:1px solid #e8e0d5;"><h1 style="font-size:24px;font-weight:normal;">${fill(escapeHtml(words.heading),safe)}</h1><p style="font-size:15px;line-height:1.6;">${fill(escapeHtml(words.intro),safe)}</p><p style="font-size:13px;color:#7a6f63;">Order reference</p><p style="word-break:break-all;">${escapeHtml(reserved.reference)}</p><p style="font-size:14px;line-height:1.7;border-top:1px solid #e8e0d5;border-bottom:1px solid #e8e0d5;padding:16px 0;">${items}</p><p style="font-size:18px;"><strong>Paid: ${emailMoney(reserved.total_minor)}</strong></p><a href="${escapeHtml(config.accountUrl)}" style="display:inline-block;background:#2b2622;color:#ffffff;text-decoration:none;padding:12px 22px;font-size:14px;">${escapeHtml(words.buttonText)}</a></div><p style="font-size:12px;line-height:1.6;color:#7a6f63;">${fill(escapeHtml(words.footer),safe)}</p></div></body></html>`;
 const textContent = [fill(words.heading,values),"",fill(words.intro,values),"",`Order reference: ${reserved.reference}`,
  ...reserved.items.map(item => `${item.name} × ${item.quantity}`),`Paid: ${emailMoney(reserved.total_minor)}`,"",
  `${words.buttonText}: ${config.accountUrl}`,"",fill(words.footer,values)].join("\n");
 return { sender:{name:config.senderName,email:config.senderEmail},replyTo:{email:config.replyTo},
  to:[{email:order.email.trim().toLowerCase(),name:order.name}],subject:fill(words.subject,values).replace(/[\r\n]+/g," "),
  htmlContent,textContent,tags:["payment_confirmed"] };
}

function sendOnce(deps: NotifierDependencies, kind: "order_confirmed" | "payment_confirmed", info: { request_id: string; order: OrderCustomer; reserved: ReservedRequest }, build: () => EmailMessage) {
 return async (): Promise<void> => {
  try {
   if (!deps.send || !await deps.claim(info.request_id,kind)) return;
   let outcome: EmailOutcome;
   try { outcome = await deps.send(build()); } catch { outcome = { status: "uncertain" }; }
   await deps.finish(info.request_id,kind,outcome.status,outcome.messageId);
  } catch { /* Left for the owner to review; never changes the order/payment. */ }
 };
}

/** Sends each customer notification at most once per order and kind. */
export function createCustomerNotifier(deps: NotifierDependencies) {
 return async (info: { request_id: string; order: OrderCustomer; reserved: ReservedRequest }): Promise<void> =>
  sendOnce(deps,"order_confirmed",info,() => orderConfirmedEmail(deps.config,deps.contactMessage,info.order,info.reserved))();
}
export function createPaymentNotifier(deps: NotifierDependencies) {
 return async (info: { request_id: string; order: OrderCustomer; reserved: ReservedRequest }): Promise<void> =>
  sendOnce(deps,"payment_confirmed",info,() => paymentConfirmedEmail(deps.config,info.order,info.reserved))();
}

/** Brevo transactional email. The key stays in the function's private settings. */
export function brevoSender(apiKey: string | undefined): NotifierDependencies["send"] {
 if (!apiKey) return null;
 return async message => {
  try {
   const response = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", redirect: "error",
    headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(message), signal: AbortSignal.timeout(10000) });
   if (response.ok) {
    const data = await response.json().catch(() => ({}));
    return { status: "sent", messageId: typeof data?.messageId === "string" ? data.messageId : undefined };
   }
   console.error(`Customer email refused [${response.status}]: ${(await response.text()).slice(0, 500)}`);
   return { status: response.status >= 500 || response.status === 408 || response.status === 429 ? "uncertain" : "failed" };
  } catch { return { status: "uncertain" }; }
 };
}

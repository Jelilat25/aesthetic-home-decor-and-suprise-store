# Separate shop — Steps 15–16: checkout protection and the order email

Everything here is for your **separate project** (the one with customer accounts and the shop). Do the steps in order. Nothing here changes stock or existing orders.

## What this adds

- **Checkout protection.** One visitor can send at most 8 new orders in 10 minutes and 30 in a day; one email address at most 5 an hour; the whole shop at most 60 an hour. Above that, checkout answers "Too many orders were sent in a short time" and takes no stock and sends no email. A repeat of the same order (a retry) is never counted twice.
- **Order email to the customer.** Right after an order is accepted, the customer gets one email through your Brevo account with the reference, items, totals, delivery address and a button to their account. It is sent once per order, and a Brevo problem never cancels the order.

## Step 15 — run the SQL file

1. Open **15-order-protection-and-emails.sql**, copy the whole file.
2. In your separate project's SQL Editor, paste it into a new query and run it once.
3. Expect one row with four values, all **true**: `privacy_ok`, `browser_access_blocked_ok`, `browser_operations_blocked_ok`, `server_operations_ok`.
4. If it says "Step 15 already exists", stop — do not delete anything.

To change a limit later, run for example: `update public.shop_order_limits set per_email_hour = 3;`

## Step 16 — add the Brevo key and replace place-order

1. In Brevo: **Settings → SMTP & API → API Keys → Generate a new API key**. Copy it. Never paste it in chat.
2. In Brevo: **Senders, Domains & Dedicated IPs → Senders** — confirm `abdullateefjelilat25@gmail.com` shows as verified.
3. In your separate project: **Edge Functions → Secrets → Add new secret**. Name `BREVO_API_KEY`, value = the key. Save.
4. Open the **place-order** function, replace **all** of its code with all of the new **place-order.ts**, and deploy. (`shop-order-history` does not change.)

Until `BREVO_API_KEY` is saved, orders work exactly as before and no customer email is sent.

## Test it

With `SHOP_ORDERS_ENABLED` set to `true`:

1. Place one order on the website (or with the test page) using an email inbox **you can open**.
2. Expect: the order is accepted, your usual Formspree email arrives, and the customer inbox receives **one** email titled "We received your order JD-…". Check Spam too.
3. Run this in the SQL Editor and share the result (it shows no customer details):

```sql
select kind, status, attempts, created_at from public.order_emails order by created_at desc limit 5;
select count(*) as attempts_last_hour from public.order_attempts where created_at > now() - interval '1 hour';
```

`status` should be `sent`. `failed` means Brevo refused it (usually the sender is not verified or the key is wrong); `uncertain` means Brevo did not answer in time.

## Retry an email after a Brevo refusal

After replacing the Brevo key and redeploying **place-order**, do not place another order. Run **retry-failed-order-email.sql**, copy its `retry_body` result into **retry-failed-order-email.html**, and follow that page. If `sign_in_required` is true, the page also needs that customer's sign-in. The saved request ID returns the original order without another stock deduction or Formspree email; only the failed Brevo customer email is eligible to retry, up to three attempts. A request conflict means stop and investigate rather than creating a replacement order.

## Good to know

- Brevo sends from a Gmail address on Gmail's behalf, so some inboxes may show it in Spam or as "via brevosend.com". A sender address on your own domain fixes that later.
- The email wording lives in `src/content/siteContent.ts` under **CUSTOMER EMAILS**. After changing it, the place-order file must be rebuilt and deployed again.
- The payment-confirmed email is added by Step 18. Shipped, delivered and review-request emails use the same log and come with the later admin steps.

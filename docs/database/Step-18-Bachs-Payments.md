# Separate shop — Step 18: Bachs sandbox payments

This adds hosted Bachs payment pages, secure payment confirmation, **Pay now** under Account, and one **Payment confirmed** email. Start in **Sandbox**: no real money moves. Nothing is live until you deploy the functions and publish the website.

## What protects the customer

- The payment amount comes from the accepted order in your database. The browser cannot choose a price or currency.
- Card and bank details are entered only on Bachs' hosted page, never on your website.
- Only a correctly signed `collection.succeeded` notification with the exact saved reference, amount and currency can mark an order **Paid**. Its delivery status then becomes **Processing**.
- Returning to the website, clicking a browser button, or placing an order never proves payment.
- A declined card shows **Failed** but leaves the order **Awaiting Payment**. The customer can use **Pay now** again; no more stock is taken.
- Repeated Bachs notifications cannot duplicate the payment update or customer email.
- Orders with shipping still to be confirmed cannot be paid online until the final shipping fee is saved.

## 1. Run Step 18 once

1. Open **18-bachs-payments.sql**, copy the whole file, and run it once in your **separate project's SQL Editor**.
2. Expect four values, all **true**: `privacy_ok`, `browser_tables_blocked_ok`, `browser_operations_blocked_ok`, `server_operations_ok`.
3. If it says **Step 18 already exists**, stop. Do not delete a table or change an earlier installer to force it through.

This installation takes no stock, contacts Bachs nowhere, and leaves every existing order unchanged.

## 2. Save the sandbox API key privately

1. In Bachs, switch to **Sandbox → Developer Portal → API keys**.
2. Create a secret key named `jelilat-decor-checkout` with only **`payments:write`** permission.
3. In your **separate project**, open **Edge Functions → Secrets → Add new secret**.
4. Name it **`BACHS_API_KEY`** and paste your `sk_sandbox_…` key. Save it there only — never in chat, GitHub, or the website code.

The existing **`BREVO_API_KEY`** must remain in the same project for customer emails.

## 3. Deploy the payment functions

The provided files are complete standalone editor files; no helper files need uploading.

1. Create a function named **`create-payment`**. Replace all editor code with all of **create-payment.ts**, then deploy.
2. Create a function named **`bachs-webhook`**. Replace all editor code with all of **bachs-webhook.ts**, then deploy.
3. Both functions check access/signatures in their own code. Configure both with **`verify_jwt = false`** so Bachs and guests can reach them. This does not make orders or payments public.
4. Replace all of the existing **place-order** code with the newly generated **place-order-bachs.ts** and deploy it too. This updates the order email wording and generated payment return settings. `shop-order-history` needs no change for Step 18.

## 3b. Allow Bachs test pages (Step 19)

1. Open **19-bachs-sandbox-page.sql**, copy the whole file, and run it in the separate project's **SQL Editor**. Expect `test_pages_allowed` = **true**. It changes no order, stock or payment and is safe to run again.
2. Make sure **create-payment** uses the newest **create-payment_v2.ts** (replace all editor code, deploy).
3. Publish the website again so the browser also accepts the test page address.

## 4. Connect Bachs' signed notifications

1. In the separate project, open **bachs-webhook** and copy its full public **Function URL**.
2. In Bachs **Sandbox → Developer Portal → Webhooks**, choose **Add Endpoint** (older screens call it **Add destination**). Leave **Account events** and **JSON** selected.
3. Paste that full Function URL. Select exactly:
   - **`collection.succeeded`**
   - **`collection.failed`**
4. Save the destination, open it, and copy its **Signing secret**.
5. In the separate project's **Edge Functions → Secrets**, save that signing secret as **`BACHS_WEBHOOK_SECRET`**.
6. Redeploy **bachs-webhook** after saving the secret.

Sandbox and live webhook secrets are different. Do not use a live key or live webhook secret in this sandbox setup.

## 5. Publish and run one sandbox payment

If the separate shop is not live yet, complete the controlled **Step 14** cutover first. Do not run two stock-taking shops together. The Lovable preview deliberately stays on Cloud; test this flow on the published separate-shop website after its next deployment.

**Important:** even a sandbox payment accepts a real order request, takes one unit of stock and sends the usual Formspree/Brevo emails. Use your own customer inbox and mark the order **TEST — DO NOT FULFIL** in the notes.

1. Add one **Heritage Linen Throw**, choose **Ekiti**, and check that checkout shows **₦283,000 + ₦29,000 = ₦312,000**.
2. Choose **Continue to Secure Payment**.
3. Expect the order-received email first, then a Bachs-hosted page (`sandbox-checkout.bachs.io` while testing, `checkout.bachs.io` when live) for **NGN 312,000.00**.
4. Use a sandbox card that succeeds, for example **`4242 4242 4242 4242`**, with any future expiry and any CVC. Bachs says any card other than its listed failure cards succeeds in Sandbox.
5. After the return to Account, allow a few seconds for the signed notification. Expect **Payment: Paid** and **Delivery: Processing**. The page refreshes automatically five times.
6. Expect one **Payment confirmed for JD-…** email in the same customer inbox. Check Spam too.

To test a decline, use **`4000 0000 0000 0002`**. Expect **Failed / Awaiting Payment**, not cancellation. Choose **Pay now**, return to the same still-open Bachs page, and pay successfully. No second stock deduction should occur.

## 6. Read back safe payment evidence

Run this in the separate SQL Editor. It returns no card details, customer address, API key, webhook secret or raw webhook payload:

```sql
select o.reference, o.payment_status, o.order_status,
       p.amount_minor, p.currency, p.status,
       p.verified_at is not null as verification_recorded
from public.order_requests o
join public.shop_payments p on p.request_id = o.request_id
order by p.created_at desc limit 5;

select kind, status, attempts
from public.order_emails
where kind = 'payment_confirmed'
order by created_at desc limit 5;

select event_type, result, received_at
from public.shop_payment_events
order by received_at desc limit 5;
```

For a successful test, expect **Paid / Processing**, the amount in kobo (**31200000** for the example), `verification_recorded = true`, and one `payment_confirmed / sent` email row. A repeat event shows `result = duplicate` without another update.

## If something goes wrong

- **Order accepted but the payment page did not open:** the order is safe under Account. Check the `BACHS_API_KEY` name, sandbox key and `payments:write` scope, then use **Pay now**. Do not place another order.
- **Payment stays Pending:** inspect the Bachs webhook destination's delivery result. An invalid signature means the `BACHS_WEBHOOK_SECRET` does not belong to that exact sandbox destination. Do not mark the order Paid manually.
- **Failed / Awaiting Payment:** this is a declined attempt, not a lost order. Retry through **Pay now**.
- **Mismatch in payment events:** Bachs reported a different reference, amount or currency. The order remains unpaid for your review.
- **Customer email failed:** the verified payment stays Paid. Use the existing email log to review it; never reverse payment because email failed.

## Going live later

Do not go live during this sandbox step. After your real shop and needed payment capabilities show **Active** in Bachs, create a **live** API key, replace `BACHS_API_KEY`, create a separate **live** webhook destination, and replace `BACHS_WEBHOOK_SECRET` with that destination's own signing secret. Test again as required before accepting real customer payments.

## Verified locally

161 website/handler tests and nine disposable PostgreSQL payment tests pass. All four standalone function bundles pass Deno checks. Tests cover server-side naira totals, private order access, sandbox/live routing, signature/tamper/staleness checks, exact amount/currency/reference matching, Paid/Processing updates, declines and retries, duplicate events, no repeated stock deduction, and one payment-confirmed email. A fictional browser flow also passed from product → checkout → hosted payment → Account → Paid/Processing, with one order request, one payment-session request and no browser errors. No real Bachs charge, destination deployment or live stock change has been performed by these local checks.

## If the payment page does not open

The order is safe and no extra stock is taken. The message under Account now ends with a short code; choose **Pay now** again after fixing the cause:

| Code | Meaning | What to do |
| - | - | - |
| `key_missing` | `BACHS_API_KEY` is not saved in the separate project | Save it under Edge Functions → Secrets, then redeploy **create-payment** |
| `bachs_401_…` | Bachs rejected the key | Paste the full `sk_sandbox_…` key again with no spaces |
| `bachs_403_…` | The key lacks permission | Create a key with **`payments:write`** |
| `bachs_400_…` / `bachs_422_…` | Bachs refused the order details | Send the full code to your developer |
| `save_failed` | Step 19 has not been run | Run **19-bachs-sandbox-page.sql** |
| `bad_response` / `page_address` | An old function or website is still running | Deploy **create-payment_v2.ts** and publish the website |
| `not_ready` | Shipping is still to be confirmed, or the order is not accepted | Confirm the order first |
| `no_reply` | The function could not be reached | Check that **create-payment** is deployed with `verify_jwt = false` |


## If Bachs shows the payment as successful but the order stays "Awaiting Payment"

Bachs' notification did not get accepted by `bachs-webhook`. Replace all the `bachs-webhook` code with the newest `bachs-webhook` file and deploy, then open the event in Bachs (Developer Portal → Webhooks → your endpoint) and choose **Resend**. Do not pay again.

When Bachs is set so the customer bears the processing fee, Bachs adds that fee on top of the order total at its payment page. The shop accepts the payment only when the amount charged minus that fee equals the saved order total exactly.

## If the order shows Paid but the customer got no "Payment confirmed" email

Replace all the `bachs-webhook` code with the newest `bachs-webhook` file and deploy, then **Resend** the same successful event in Bachs. The order stays Paid, nothing is charged again, and the email is sent once only.

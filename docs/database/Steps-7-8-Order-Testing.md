# Steps 7–8: prepare and test order requests

Your working website remains on Lovable Cloud. These steps affect only your separate project. No real payments, customer account screens, tracking or administrator screens are being enabled here.

## 1. Run Step 7 in the SQL Editor

Open the downloaded **Jelilat-Decor-Database-Step-7.sql** in Files. Replace **all** text in the separate project's SQL Editor with the **entire file** and choose **Run**.

Expect one row with four values **true**:

- `request_privacy_enabled_ok`
- `browser_access_blocked_ok`
- `browser_operations_blocked_ok`
- `trusted_server_operations_allowed_ok`

Stop and share the error or any false value. Never delete tables or rerun earlier setup scripts. A successful Step 7 adds a ninth private application table, `order_requests`, plus two server-only operations; it does not change existing stock quantities. This table keeps guest-compatible requests separate from the future customer account order tables. Browser users cannot read or write it.

## 2. Replace the external function with Step 8

After all four Step 7 checks are true:

1. In your **separate project**, open **Edge Functions → place-order → Code/Edit**.
2. Open **Jelilat-Decor-Database-Step-8.ts** in Files and copy its entire contents.
3. Replace **all** current `index.ts` editor code with that file, then choose **Deploy function**.
4. Do not paste this TypeScript file into the SQL Editor, change the website connection or put a private key into the code.

The file uses the function's existing server connection settings, the current Formspree destination, and a generated snapshot of your shop's delivery settings. Only authenticated requests or the project's offered server test authorization can submit orders in this preparation version. Anonymous shop checkout is deliberately not connected to it. Leave the function's offered authorization and provider settings unchanged; if rejected, share only the error, never a key/token.

## 3. Send one fictional order

This sends **one real test email to your Formspree inbox** and takes **one lamp from the separate project's preparation stock**, not from your working Cloud shop. Do not submit real customer details or a paid order. Final stock will be reconciled before cutover; do not manually reset stock or delete this request to repeat a test.

The Test/Invoke panel does not necessarily supply accepted authorization. A blank Headers section returned HTTP 401 before order reservation. The earlier instructions omitted a usable sign-in step; do not insert a public key as a bearer token or expose a privileged database key to work around it.

Instead, download **Jelilat-Decor-Order-Test.html** from Files, open it in your browser, and sign in privately with one of the two temporary test-customer accounts already created in the separate project. Do not send credentials to chat. The page holds the sign-in token in memory only, accepts only those two accounts, and uses the existing fictional request ID. It never switches the website connection.

Confirm Steps 7–8 are complete, tick the acknowledgement and click **Send test order** once. Share only the displayed result. If sign-in fails, share the displayed message without changing sign-in settings. Closing the page clears its in-memory sign-in. The page sends this fixed JSON (you do not need to paste it into Test/Invoke):

```json
{
  "request_id": "7d2546c7-351b-4e77-8f04-638ec45b64b2",
  "order": {
    "name": "Fictional Migration Test Customer",
    "email": "fictional-order@example.invalid",
    "phone": "",
    "address": "Fictional test address — not for delivery",
    "city": "Lagos",
    "state": "Lagos",
    "postalCode": "",
    "country": "Nigeria",
    "notes": "MIGRATION TEST ONLY. Do not fulfil or request payment."
  },
  "items": [{ "product_id": "orb-table-lamp", "quantity": 1 }]
}
```

On success expect HTTP **200**, an `order_id` starting with `JD-`, the same `request_id`, and `payment_status: "Pending"`. No payment is taken or marked paid. The Formspree message should show the lamp at **$236.00**, shipping **$10.00**, total **$246.00**, and the same order reference. Customer-supplied totals, stock and email destinations are ignored.

If HTTP **202** appears, the outcome is uncertain or still being checked: **do not create a new request ID**, fulfil the order, or manually release stock. Share the response. If HTTP **401** appears, the test authorization was not accepted; share the error without changing sign-in settings or supplying secrets. If **502** reports a confirmed email failure, stock was restored if finalization completed; share the response before trying another request.

## 4. Verify duplicate protection and read back the result

Only after a successful 200 result, click **Repeat identical successful test** once on the test page. It sends the **exact same JSON again**, keeping the same request ID and all details unchanged. It should return the **same order reference**, send no second email, and take no more stock. Changing details under the same ID returns 409; a new ID is a new order, not a retry.

In the SQL Editor, replace all text with this **read-only** query:

```sql
select r.request_id, r.reference, r.status, r.payment_status,
       r.subtotal_minor, r.shipping_minor, r.total_minor,
       s.stock as lamp_stock_remaining
from public.order_requests r
cross join public.product_stock s
where r.request_id = '7d2546c7-351b-4e77-8f04-638ec45b64b2'
  and s.product_id = 'orb-table-lamp';
```

With the verified starting copy of 4 lamps and no other destination orders, expect one row: status **sent**, payment **Pending**, amounts **23600 / 1000 / 24600**, lamp stock **3**. Share this row, both invocation responses, and whether exactly one matching message arrived in Formspree. Do not share authorization headers or keys.

## Protections and remaining work

- Prices/discounts come from the destination catalogue; stock is taken atomically for the whole bag.
- A persistent request ID and fingerprint serialize duplicate requests across workers and preserve one order reference.
- Confirmed email rejection restores stock exactly once; email timeout, network failure or ambiguous server error does **not** automatically resend or release stock, avoiding duplicate fulfilment/overselling.
- A worker interrupted after reservation may leave a request in `sending`; an email acknowledged before finalization fails may also need reconciliation. Check the inbox and request record before any trusted recovery. Automatic recovery is not implemented.
- `order_requests.payment_status` is constrained to Pending. This stage does not populate account orders, order items, tracking or payments.
- Local tests passed: 39 database tests, 54 website/handler tests, and a combined Deno handler + real disposable database flow with a fictional email service.
- Completed by the owner on 2026-12-12: signed-in test order returned HTTP 200 with reference `JD-261212-7243244166A04A01BE35509A426812FC` and payment Pending; the identical repeat returned the same reference, sent no second email and took no further stock; the read-only query returned status `sent`, payment `Pending`, 23600 / 1000 / 24600 and lamp stock 3. Formspree received exactly one matching message, initially flagged as spam, marked not spam and now confirmed in the owner's inbox. These are owner-reported destination results, not independent inspection.
- Controlled email-failure tests, actual customer/staff access, deployment-level authorization, rate limiting/public guest handling, persistent request IDs and 202 handling in checkout, and final stock/in-flight-order reconciliation remain required before switching the site.

For developers: regenerate settings/editor code with `bun scripts/prepare-external-order.ts`; run `nix shell nixpkgs#postgresql -c python3 src/test/foundation_database_test.py` and `nix shell nixpkgs#postgresql -c python3 src/test/external_order_flow_test.py`. The tests create disposable local databases only, with fictional customer data and a fake email service. The external destination and Cloud are never touched by these runners.
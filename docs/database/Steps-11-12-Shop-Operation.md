# Separate shop — Steps 11–12

These files prepare the separate shop for testing. They do not connect the website, enable payments or deploy a dashboard. Keep the working shop on Cloud.

## Do this first: Step 11

1. Open **11-shop-tracking.sql** from the installation ZIP in a text editor and copy the entire file.
2. Open the SQL Editor in your **separate project**, not Lovable Cloud.
3. Paste the complete file into a new query and run it once.
4. Expect one result row with four values: `customer_privacy_ok`, `request_privacy_ok`, `browser_operations_blocked_ok`, `server_operations_ok` — all **true**.
5. Share those four results. Stop there before deploying or submitting orders.

This adds protected customer records and private tracking fields to Step 7 requests. It takes no stock, sends no email, creates no sign-in accounts and does not reassign old purchases. If it reports that Step 11 already exists, stop; never delete tables or rerun earlier catalogue imports.

## Step 12: deploy only after Step 11 is confirmed

The ZIP includes two independent, complete files; they contain their helpers, so there are no local imports to upload separately.

1. In the separate project's function editor, replace all existing **place-order** code with all of **place-order.ts**. Deploy it under the existing name `place-order`.
2. Create **shop-order-history**, replace all editor code with **shop-order-history.ts**, and deploy it under that exact name.
3. These functions validate customer access in their own code. The function gateway must allow requests without a sign-in JWT; use `verify_jwt = false` for both when configuring deployment. Do not disable table privacy or change account confirmation settings to fix gateway errors.
4. Leave **SHOP_ORDERS_ENABLED** unset. Checkout is deliberately paused unless its value is exactly `true`. The built-in server connection settings remain private; never paste a key into these files or chat.
5. Test `place-order` with `{}`: expect HTTP **503**, “Shop orders are paused for preparation.” This takes no stock and sends no email.
6. Test `shop-order-history` with `{}`: expect HTTP **401**, “Use your private order access or sign in.” A typed email alone must also return 401.
7. Share only the response status and message. Do not submit a purchase or turn the switch on yet.

## What must pass next

- Controlled guest and real signed-in checkout, secure order read-back, refresh and return access.
- Two-email separation on the same browser, plus refusal of another customer's private history.
- Duplicate request: one deduction, one reference, no second email.
- Sold-out rejection and confirmed email-failure restoration; uncertain outcomes require reconciliation, not a new request ID.
- Real Formspree receipt, and owner-controlled inbox-link/password-reset return.
- Abuse protection appropriate for public checkout, restricted customer access and required staff permission checks.
- Final stock and existing tracking-record reconciliation during a checkout pause, followed by one authorized website connection switch.

The earlier Step 8 test page is **not** the new account-tracking test: it uses a fixed request with fictional order email and sends authorization in a header. The new checkout uses optional `account_token` in the JSON body and returns private `tracking_token` access. Do not reuse the old request ID with changed details or post tracking tokens in chat.

Old Step 7 orders retain their original references and quantities. Step 11 does not automatically issue them a new per-order capability or attach them to a signed-in user. Historical ownership needs verified access; Cloud tracking records and capabilities need deliberate migration before cutover.

## Verified locally

122 website/handler tests passed. Ten disposable database tests passed, including the two complete editor bundles with real local SQL. Phone and desktop browser checks exercised the new separate-shop handlers with real local SQL and fictional auth/email: account A purchase, different-email B guest purchase, B-only read-back after reload, close access back to A, and sign in as B to see B's history only. Four local purchases produced four email attempts and four deductions. No live orders, stock, emails, credentials or connections were changed.

These local results are not proof of real destination deployment, sign-in or inbox receipt. Step 11 application and Step 12 deployment are owner actions.
# Phase 1 — Foundation inspection

## 1. Completed

Inspected the website's existing Lovable Cloud connection and database without changing records, schema, website appearance or checkout behaviour. The owner chose a separate Supabase account for the requested foundation. That destination is not currently connected or accessible through this project's database tools.

Official Lovable documentation does not provide a one-step transfer of a Cloud-enabled project to an external account. The external connection flow is documented for projects without an existing backend. A separate-account transfer needs manual preparation and verification; do not delete the current Cloud database to attempt it.

## 2. Existing tables and relationships

- The current public database contains `product_stock`, with `product_id`, `stock` and `updated_at`.
- The website reads this table through its existing live-stock helper.
- The server's `place-order` function calls `adjust_stock` and sends order requests to Formspree. It does not save orders or order items into database tables.
- Products, prices, sale settings and shipping settings currently live in website source files.
- No new profiles, roles, orders, order items, payment or history tables were created in Cloud. The owner ran the public-table inspection in the separate account and reported "Success. No rows returned"; this is owner-reported, not an independently verified destination inspection.
- Prepared `docs/database/01-foundation.sql` for owner application in the empty destination. The owner now confirms it succeeded with eight tables and `row_security_enabled = true`. No catalogue/stock data or website connection change was included; destination security is not yet independently verified.

## 3. Verified existing security

Database catalog checks confirmed:

- Row Level Security is enabled on `product_stock`.
- A SELECT policy allows public stock visibility to `anon` and `authenticated`.
- Both roles have SELECT privileges but no INSERT, UPDATE or DELETE privileges on this table.
- Neither role has EXECUTE privileges on `adjust_stock`.
- The server role has table access.

These checks concern the current stock table only. They do not establish customer-profile, order, payment or administrator security in the separate account.

The existing checkout sends price text, initial stock values and a Formspree destination from the browser. Its current server validation is not a secure payment-verification or server-authoritative pricing implementation. Preserve the working order-request flow now; address these trust boundaries before connecting paid orders in later phases.

## 4. Tests and results

- Hosted connection health check: responding normally.
- Public-schema inspection: one existing table, `product_stock`.
- Live website check: stock API returned HTTP 200 and a JSON list.
- Home page opened with the Jelilat Decor title and no page runtime errors.
- Latest available preview build signal: build OK.
- No orders, messages, payments or stock writes were made during this inspection.
- No security claims are made about tables not yet created or the inaccessible separate account.
- The owner-applied foundation script passed 15 integration tests in a disposable local PostgreSQL 17 database, covering customer isolation, administrator reads, forbidden browser writes and status/amount constraints. Its authentication schema was simulated; real destination tests remain outstanding.
- All 28 existing website tests passed after adding the script. No live stock or order writes were performed.
- Reviewed owner-supplied destination results: all ten policy definitions match the foundation script; all eight tables report RLS enabled. Anonymous SELECT is granted only on products and stock; authenticated SELECT is granted on all eight tables, subject to RLS. Both browser roles lack whole-table INSERT/UPDATE/DELETE grants.
- Owner's follow-up query returned true for all four checks: anonymous role-helper execution blocked, authenticated role-helper execution available, display_name/phone profile updates granted, and no unexpected browser INSERT/UPDATE column privileges. These are reported catalogue inspections, not real signed-in access tests. Two-customer isolation, staff access and actual API behaviour remain unverified.
- Owner supplied two temporary test account IDs. Prepared `docs/database/03-test-customer-privacy.sql` with a personalised downloadable copy; the repository version uses local fixture IDs. All 16 local tests passed, including the new script's twelve privacy rows and rollback cleanup. The script uses restricted-role simulated claims and fictional records, not real sign-in/API sessions. Owner-applied destination results remain pending.
- Owner reported Customer B returned true for both checks on all six private tables. Customer A's output was not supplied. Revised Step 3 stores Customer A's computed flags transaction-locally and includes them in the final Customer B result, so editors showing only the last result expose all twelve rows. No policy changes or persistent test data are introduced; real sign-in/API tests remain pending.
- Owner then ran Step 3 v2 and supplied all twelve rows: Customer A and Customer B each returned true for own-record visibility and other-customer hiding on profiles, roles, orders, order items, payments and status history. This establishes owner-reported restricted-role SQL isolation for the test fixtures, not real authenticated API behaviour. The revised local suite passed 17 tests, including a regression checking that both customers appear in one result table.
- Using the owner's supplied public publishable key, independently ran anonymous read-only Data API requests against the separate destination: products and product_stock returned HTTP 200 and empty lists; profiles, user_roles, orders, order_items, payments and order_status_history each returned HTTP 401 with database permission code 42501. These are successful public-read/private-denial checks, not sign-in tests. No records, schema, stock or website settings were changed; the key was not added to the website connection.
- Inspected all sixteen current Cloud stock rows for Step 4. Prepared `docs/database/04-copy-catalogue-and-stock.sql` with matching code catalogue IDs, unchanged USD base prices/discounts and current remaining quantities (dining table 1, orb lamp 4, winter candle 14). It refuses nonempty destination catalogue/stock and inserts atomically. Owner application and read-back remain pending; no Cloud records were changed. This snapshot must be reconciled again under a controlled checkout pause before cutover.
- The owner subsequently completed Step 4 and supplied all sixteen matching rows. Independent anonymous read-only API requests returned HTTP 200 for products and product_stock; all sixteen IDs, names, prices, USD currencies, discounts, active flags and quantities exactly match the prepared copy. Initial transfer is complete; final stock reconciliation and protected stock/order-function deployment remain pending. No records or website connections changed during this verification.

- Prepared Step 5, `docs/database/05-protected-stock-function.sql`, for owner application only. It installs a server-only helper without changing existing quantities or deploying the order function. All 28 local database tests passed, including seven new stock-helper tests. Destination application and four permission results remain pending; real order/email, retry and concurrency checks are not yet verified. No Cloud or destination changes were performed by this assistant.
- The owner subsequently ran Step 5 and supplied all four permission checks as true: helper exists, anonymous execution blocked, customer execution blocked and trusted-server execution allowed. This is owner-reported destination permission inspection, not a real order/email test. Next is owner-assisted external order-function deployment; real sign-in, staff, checkout, email recovery and retry tests plus final reconciliation remain pending. The working shop and its connection remain unchanged.

- The owner opened the external Via Editor screen for `place-order`. Prepared a first readiness-only deployment under `docs/database/functions`, separate from Cloud's working function, and a combined one-file download. It checks catalogue/stock counts and the stock helper's empty-input rejection; all order payloads are blocked. Eleven handler tests passed with mocked dependencies; destination deployment and real Test/Invoke results remain pending. This is not order/email acceptance or a verified migration.

- The owner subsequently deployed Step 6 and supplied a Test/Invoke response with catalogue_ready_ok, stock_ready_ok, stock_helper_reachable_ok and ready all true, and orders_enabled false. This is owner-reported real destination function invocation establishing the readiness checks only; it does not establish customer authentication, order acceptance, email delivery, stock deduction/restoration or retry safety. No independent provider-state claim is made, and the working website remains connected to Cloud. Next is preparing and testing full external order processing before cutover.

- Prepared Step 7's locked guest-compatible request table and server-only atomic reserve/finalize functions, plus Step 8's authenticated preparation-only function. Database prices/discounts override browser totals; request IDs/fingerprints prevent repeated deductions and email sends; confirmed email failure restores stock once, while uncertain outcomes retain stock for reconciliation. Installation changes no stock. All 39 local SQL tests and 54 website/handler tests passed, plus a combined editor handler/real disposable database test using a fictional email service. External setup, deployment, actual authentication, Formspree delivery/failure tests and stock read-back remain owner-assisted and pending; the live Cloud function and website are unchanged. Account orders, tracking, payments and administrator interfaces are not implemented by this stage.
- The owner subsequently applied Step 7 (all four permission checks true) and deployed Step 8, then completed the controlled authenticated test through the standalone sign-in page: HTTP 200 with reference `JD-261212-7243244166A04A01BE35509A426812FC`, the fixed request ID and `payment_status: Pending`; the identical repeat returned the same reference with no second email and no further deduction; and the read-only query returned status `sent`, payment `Pending`, subtotal 23600, shipping 1000, total 24600 and lamp stock 3. Formspree received exactly one matching message, initially flagged as spam, marked not spam and now confirmed arriving in the owner's inbox. These are owner-reported destination results establishing real signed-in order acceptance, one-time stock deduction, retry-safe reference reuse and email receipt; they do not establish administrator access, controlled email-failure recovery, trusted-server configuration, payment verification or final stock reconciliation. The live Cloud function and website remain unchanged and connected to Cloud.

## 5. Manual input needed

The owner supplied the separate project's dashboard link, confirmed it was empty, and reported successful Step 1 application plus policy, table-grant, column/helper checks and both customers' passing Step 3 v2 SQL isolation results. They supplied the public publishable key and the separate destination passed direct anonymous API checks. A public key permits only the access allowed by grants and RLS, not privileged deployment or authenticated customer access. Real signed-in checks need a separate safe session process. The tools attached to this Lovable project still reach only its existing Cloud database; they cannot apply migrations or deploy functions to the separate account. Next prepare the catalogue/current-stock transfer and external order-function deployment, preserving Cloud until destination checkout is tested. Do not switch the website connection yet.

See [Separate database setup checklist](Separate-Database-Setup.md) for the manual transfer sequence and acceptance checks. Do not supply a database password or privileged key in chat as a workaround for the missing connection.

Keep the current Cloud database intact. Any future transfer should preserve and test live stock, deployed order functions, required server secrets, authentication settings and website connection settings at the destination before switching the website. Do not put privileged keys in frontend code.

No domain purchase or public launch is required for this preparation.

References:

- https://docs.lovable.dev/integrations/supabase
- https://docs.lovable.dev/features/cloud#can-i-migrate-my-project-to-my-own-supabase
- https://docs.lovable.dev/features/database-backups#move-your-backend-to-another-provider

## 6. Remaining before Phase 2

Inspect the separate project, establish the manual connection/transfer path, create or reuse the foundation tables with explicit grants and RLS, and verify ownership isolation, administrator restrictions, server-only payment writes and order-price protection against actual database access.

The later order model must keep the requested order statuses (Awaiting Payment, Processing, Shipped, Delivered, Received, Cancelled) separate from payment statuses (Pending, Paid, Failed, Refunded). Only verified gateway processing may mark a payment paid, and receipt confirmation must be allowed only after delivery.

Phase 1 is **not complete**. Customer pages, administrator pages, Paystack and Resend remain unimplemented, as requested. Resume Phase 1 when authorised external access or an owner-applied manual setup is available for verification; proceed to Phase 2 only on the owner's instruction.
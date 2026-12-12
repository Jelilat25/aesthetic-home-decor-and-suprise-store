# Separate database setup — Phase 1 handoff

## Current position

You confirmed that your separate database project is empty and supplied its dashboard link. You do not need to export an empty schema.

**It has not been connected to this website.** A link does not give this assistant permission or tools to manage that account. This project's database tools are attached to its existing Lovable Cloud database. Replacing a public URL alone does not move tables, stock, order functions or authentication settings.

The current website remains unchanged. Its order requests and shared stock still use Cloud. You ran the public-table inspection in your own SQL Editor and reported "Success. No rows returned". This confirms the reported absence of public tables; I have not independently accessed that project.

The first executable setup is available in [database/01-foundation.sql](database/01-foundation.sql). It passed 15 integration tests in a disposable local PostgreSQL 17 database. You confirmed eight RLS-enabled tables, supplied all ten matching policy definitions, and reported expected table grants and passing column/role-helper checks. These are owner-reported catalogue results; actual customer access still needs verification, so Phase 1 is not complete.

## Completed step — isolated public connection checks

Both customers' SQL privacy checks passed according to the owner's supplied results. The owner supplied a public publishable key and direct anonymous API checks now passed: products and stock returned HTTP 200 with empty lists; all six private tables returned HTTP 401 with permission-denied code 42501. No records were changed, and the website was not connected or switched. This does not establish real customer sign-in; authenticated tests need a separate safe session process. Stock and function transfer remain pending. Never supply secret/service-role keys in chat.

## Next preparation — protected stock and order requests

The owner completed Step 4 and supplied all sixteen matching rows. Independent anonymous API read-back returned HTTP 200 for both products and product_stock, with all sixteen IDs, names, minor-unit prices, USD currencies, sale percentages, active flags and stock quantities matching the prepared copy. No records or website settings were changed during verification. Next deploy and test the protected stock adjustment and existing order-request function with its private settings through the owner's external account. The working shop must remain on Cloud until controlled checkout tests pass. Public API access alone cannot perform this protected setup.

### Steps 7–8 — protected order requests, owner deployment/testing pending

Prepared [database/07-order-request-processing.sql](database/07-order-request-processing.sql) and updated the external `place-order` source for authenticated preparation testing. Follow [Steps 7–8 order testing](database/Steps-7-8-Order-Testing.md), running Step 7 SQL first and deploying the one-file Step 8 TypeScript download second. These are distinct editors; do not rerun prior scripts.

Step 7 creates a ninth, locked `order_requests` table for guest-compatible requests and server-only atomic reserve/finalize functions. It takes no stock during installation. Runtime reservation uses database prices/discounts, existing stock, persistent request IDs/fingerprints and one reference; confirmed email failure restores stock exactly once. Uncertain delivery and interrupted workers retain stock for reconciliation and do not automatically resend. Payment remains Pending, and account orders/tracking are not populated here. The function ignores browser-supplied totals, starting stock and Formspree destinations; its email/shipping configuration is generated from editable site sources and must be regenerated before cutover.

All 39 local database tests and 54 website/handler tests passed. The generated editor handler also passed a combined real disposable PostgreSQL flow with a fictional email service: successful request, unchanged retry, confirmed failure, ambiguous delivery and sold-out rejection. These are local tests, not real external Formspree or authentication verification. Owner Step 7 results, Step 8 deployment, authenticated test authorization, single-email/stock read-back and controlled failure testing remain pending. Keep the working site on Cloud; anonymous checkout, persistent IDs/202 handling, request throttling, recovery and final stock reconciliation require validation before cutover.

### Completed Step 6 — first external function deployment, readiness only

The owner deployed `place-order` in the separate account and supplied a real Test/Invoke response: `catalogue_ready_ok`, `stock_ready_ok`, `stock_helper_reachable_ok` and `ready` are true; `orders_enabled` is false as intended. This is owner-reported function invocation, not independent destination inspection or order/email acceptance testing. The first deployment uses [functions/place-order/index.ts](functions/place-order/index.ts) with [functions/_shared/orderReadiness.ts](functions/_shared/orderReadiness.ts); the downloadable Step 6 file combines both into one editor-ready file. This does **not** implement order acceptance yet, and no rerun or redeployment is required for this completed check.

1. Replace all default code in the external function's `index.ts` editor with the entire single-file Step 6 download. Keep the function name `place-order` and choose Deploy.
2. Do not connect the website, submit a real order, paste private keys into code or change authentication settings. Server settings are read only from the function environment; if missing, the check returns a safe 503 response for investigation.
3. Open the function's Test/Invoke panel, choose POST and use only `{"action":"check"}` as the JSON body. Keep its offered authentication settings unchanged for this first attempt; if access is rejected, share the error, not any token or key.
4. Expected application result: `catalogue_ready_ok`, `stock_ready_ok`, `stock_helper_reachable_ok` and `ready` are true; `orders_enabled` is deliberately false. Share the result or deployment error before continuing.

It counts products and stock and probes `adjust_stock` with an empty array, which Step 5 rejects with `no_items` before changing or locking any stock row. It returns no customer data, never sends email, and blocks all order payloads, including payloads disguised as checks. Tests cover this gate with mocked server dependencies; a local SQL regression checks that the empty probe leaves quantities and timestamps unchanged. External deployment and Test/Invoke readiness are now owner-reported passed, but provider settings and real customer sessions have not been independently inspected. Next prepare full order processing with retry protection and email recovery, then conduct controlled destination tests before cutover; readiness alone is not a working checkout. The working shop remains on Cloud.

### Completed Step 5 — install the protected stock helper

The owner ran [database/05-protected-stock-function.sql](database/05-protected-stock-function.sql) and supplied one row with all four `*_ok` columns true: helper exists, anonymous/customer execution blocked and trusted-server execution allowed. These are owner-reported destination permission inspections, not independent function deployment or real order/email verification. Do not rerun the successful installation or delete anything.

This installs `adjust_stock` with execution granted only to the trusted server, never browser customers or anonymous visitors. It does not change stock quantities, create orders, send email, deploy `place-order`, enable payments or switch the website. It ignores client starting stock, requires existing stock rows, rejects unavailable/inactive products, sums repeated product lines and rolls back an entire deduction if any item fails. Restoration returns the exact deducted quantity; it is reserved for the trusted order function, not manual calls on real stock.

All 28 local PostgreSQL integration tests passed, including seven new tests for permissions, exact deduction/restoration, all-or-none sold-out rejection, duplicate totals, invalid quantities, no stock seeding and non-overwriting installation. These are disposable local database tests, not destination order/email or concurrency tests. Owner application and destination permission checks are now reported passed; the next step is external order-function deployment and controlled testing, including retries and email-failure recovery. The owner is asked to open Edge Functions in the separate project; no function deployment or website connection change has been made.

### Completed Step 4 — first catalogue and stock copy

The owner successfully ran [database/04-copy-catalogue-and-stock.sql](database/04-copy-catalogue-and-stock.sql) in the separate project's SQL Editor. It added sixteen products and sixteen matching stock rows in one transaction; the supplied result and independent public read-back match the prepared copy. Do not rerun this successful import or delete records to bypass its nonempty-table guard.

The prepared copy uses stock inspected in Cloud on 2026-12-12, not the initial product-file values: the dining table has 1 left, the orb lamp 4 and the winter candle 14. It preserves existing product IDs, base prices, USD currency and effective sale percentages. It does not alter the working shop, permissions, functions, accounts, order tables or website connection; the storefront still reads its code-based catalogue and Cloud stock.

This is a preparation snapshot, not continuous synchronisation. Cloud can keep taking orders while we prepare the destination, so the copy can become stale. Before switching the live site we must briefly pause new checkout requests, reconcile final Cloud quantities and any in-flight orders, and verify the destination function before resuming on one database. Never use this snapshot for cutover without refreshing it. The next step after confirmed import is protected stock/order-function deployment and testing; no paid checkout is introduced here.

## Completed step — customer SQL privacy testing

The owner created two temporary test accounts and supplied their user IDs, without passwords or keys. The next script is [database/03-test-customer-privacy.sql](database/03-test-customer-privacy.sql); the downloadable copy supplied in chat already contains the owner's IDs. The repository copy uses local fixture IDs which must be replaced before external use.

The owner ran the revised Step 3 v2 and supplied twelve passing rows: six per customer, both `*_ok` columns true. The revised script returns both customers in one final result, avoiding editors which show only the final result set. No further rerun is needed for this step. For any later test, run the entire file alone, including its final `rollback;`; if an error occurs, run `rollback;` alone to close an aborted transaction and share the error, never delete tables.

This creates fictional application records only within one transaction, switches to the restricted customer role for each identity, and then rolls back every test change. It never modifies managed authentication records or stock, never assigns administrators, and never switches the website connection. It tests actual SQL policies using simulated identity claims, not real sign-in or API sessions; those tests remain pending. Both customers' passing destination SQL results are owner-reported. The revised local suite passed 17 tests, including combined-result and rollback checks.

## Completed checks — policies and browser grants

The supplied policies match the intended ten definitions. The reported table grants allow anonymous reads only on catalogue/stock, authenticated reads subject to RLS, and no whole-table browser writes. The four follow-up checks returned true: anonymous role-helper execution blocked, customer role-helper execution available, allowed profile fields editable, and protected column writes blocked. These checks do not prove actual customer isolation or gateway verification; trusted-server configuration and API tests also remain pending.

### Optional fuller read-only inspection

Run the entire [database/02-check-foundation.sql](database/02-check-foundation.sql) in a new query in the same separate project's SQL Editor. It changes nothing. Share both result sets: the first should have eight rows with every `*_ok` column true; the second lists the policy definitions for review. Row security being enabled alone does not prove that permissions or customer isolation are correct. Do not run Step 1 again.

## Completed step — create the empty foundation

1. Open `docs/database/01-foundation.sql` in GitHub and use **Raw** to see the full script, or open the downloadable copy supplied in chat in a plain-text editor.
2. Copy the entire file, including `begin;`, `commit;` and the final inspection query.
3. In the SQL Editor of your **empty separate project**, create a new query and paste it. Do not run it in the working shop's Cloud database.
4. Click **Run**. If the editor warns that permissions are being revoked, this script deliberately removes browser write access; it does not drop tables or delete records.
5. Expect eight table names, each with `row_security_enabled` set to `true`. Share that result or the exact error message, without passwords or keys.
6. Stop there. Do not change website connection values, add starting stock, assign administrators or enable payments yet.

The script creates `profiles`, `user_roles`, `products`, `product_stock`, `orders`, `order_items`, `payments` and `order_status_history`. It creates the protected role-check helper and read policies. It inserts no products, stock quantities, users, roles, orders or payments. It deliberately does not deploy `adjust_stock` or `place-order`; we will prepare their transfer after verifying these tables.

The setup is transactional and refuses to overwrite existing foundation tables. If it fails, report the error rather than deleting anything or repeatedly running fragments. If it succeeds, do not run the creation script again.

### What the local tests establish — and what they do not

The local PostgreSQL tests exercised the actual SQL: eight RLS-protected tables; anonymous catalogue/stock reads but no private reads; two-customer isolation including child records; explicit staff read access; blocked customer role, price, payment, stock and status changes; own-profile field restrictions; separate status sets; a verification-timestamp requirement on Paid payment records; contact shipping with no added fee; and minor-unit totals.

These are **local results**, using a minimal simulated authentication schema. They do not establish your destination's authentication configuration, API behaviour, function deployment or real gateway verification. No customer receipt-confirmation operation exists yet; all direct customer status writes are locked. Account/profile creation, server-calculated orders, verified payments, status updates and automatic history recording remain later implementations.

For a developer to repeat the local tests: `nix shell nixpkgs#postgresql -c python3 src/test/foundation_database_test.py` (or run Python directly with a complete PostgreSQL installation available). The runner uses only a temporary local database and removes it afterward; never paste the test runner into the destination SQL Editor.

## What you can do now

1. Keep the working Cloud database. Do not remove it to try to reveal a different connection option: removal permanently deletes its database, backups, accounts, stored files and deployed functions.
2. In your separate account, keep the eight newly created foundation tables and run the read-only inspection above.
3. Locate the project's API settings and identify its **Project URL** and **publishable key** (or legacy anonymous key). These are the two public browser connection values; the dashboard page address is not the API Project URL.
4. Keep passwords, secret keys and service-role keys private. Do not paste them into chat, website files or GitHub. A public key is not a substitute for protected tables.
5. Complete the database and function setup below through an authorised external deployment path before changing the website connection. This assistant cannot currently perform that external deployment from this Cloud-enabled project.

You do not need a purchased domain or a public launch for these steps. An empty destination means there is no customer data there to export, but the **current Cloud stock still needs preserving**.

## Required foundation — implementation specification

This is the structure to prepare in Phase 1. It describes intended protections; it does not claim those protections already exist.

| Table | Purpose | Intended access |
| --- | --- | --- |
| `profiles` | Customer name linked to an authentication account; no password column | Customer reads and edits only their own allowed profile fields; authorised staff may read information needed for support |
| `user_roles` | Explicit administrator assignments, separate from profiles | Customer cannot assign, insert, change or delete roles; assignments use a trusted administrative process |
| `products` | Server-authoritative product IDs, prices, currency and availability for future paid orders | Public reads only intended catalogue data; trusted server controls price and availability writes |
| `product_stock` | Shared remaining quantities used by the current shop | Public quantity reads; no browser stock writes; trusted order function is the only order-related writer |
| `orders` | Reference, customer ownership, delivery details, separate order/payment statuses and server-calculated totals | Customer reads only their own orders; authorised staff can read all; browser cannot write prices or payment status |
| `order_items` | Product, quantity and purchase-time price/name snapshots | Readable only through ownership of the associated order or authorised staff access; trusted server writes |
| `payments` | Gateway reference, amount, currency and verification outcome | Customer sees only their own appropriate payment information; trusted payment verification writes; no credentials stored here |
| `order_status_history` | Auditable order status changes and timestamps | Customer reads history for their own orders; trusted status-update operations write |

Use stable product IDs matching `src/data/products.ts`; changing IDs will disconnect existing cart, wishlist and stock references. Keep the current code-based catalogue editable during this foundation phase; do not silently switch the storefront to a new product source.

Orders belong to customers using a user UUID or a relationship to `profiles`. Order items, payments and history reference their parent order. Only profiles and roles may reference the managed authentication users table directly. Index ownership columns and foreign keys, including customer-plus-date indexes for order history.

Every new public table requires explicit grants, enabled Row Level Security and tested policies. Private customer/order tables must not grant anonymous access. A role-check helper must avoid recursive policies and must not be executable by anonymous visitors. Never grant customers direct payment writes just to make an early demo work.

### Status rules

- Order: **Awaiting Payment, Processing, Shipped, Delivered, Received, Cancelled**.
- Payment: **Pending, Paid, Failed, Refunded**.
- Receiving an order request is not proof of payment.
- Only a securely verified gateway result may mark a payment Paid.
- Customers may confirm receipt only after the order is Delivered, through a server-validated operation restricted to their own order.
- Do not automatically make registered customers administrators.

Phase 1 should leave write operations locked until their server-validated implementation is ready. The customer accounts, order saving/tracking interface, administrator interface, Paystack and Resend are later phases—not part of this handoff.

## Preserve the working stock and order request

The destination must receive the existing stock table structure, current quantities, read-only browser access, and the protected stock-adjustment function. Copying the initial numbers in `src/data/products.ts` is not an accurate migration of live quantities.

The existing source is `supabase/functions/place-order/index.ts`. Its deployment, secrets and stock function must be configured and tested at the destination; uploading this source to GitHub alone is not a function deployment. Keep the Formspree destination and test order flow working.

Before paid orders are enabled in a later phase, fix the existing browser-supplied price and initial-stock trust boundaries. The server must obtain trusted prices and stock, calculate totals itself and verify the gateway amount/currency. Add order idempotency so retries do not duplicate an order or take stock twice.

## Switch the GitHub-hosted website only after the destination passes

The generated browser client already reads build-time values named:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

Do not edit the managed client or managed connection files inside Lovable to force a switch. For a manually maintained GitHub-hosted deployment, pass the external public values into the website build after the destination is ready. The current `.github/workflows/deploy.yml` does **not** yet pass external connection overrides; changing repository variables alone will not update it.

A future authorised deployment change should supply those values to its build step, rebuild the website and verify the resulting live stock and function requests point to the intended destination. Keep the previous working deployment available for recovery. Never use a secret/service-role key in either `VITE_` value: these values become visible to every visitor.

Moving the GitHub-hosted website does not automatically change the database attached to this Lovable preview. Treat them as separate deployment configurations and document which one each environment uses.

## Acceptance checks before declaring Phase 1 complete

An authorised operator must apply the setup and run these checks against the **separate destination**, not against Cloud:

1. Inspect the resulting table definitions, relationships, indexes, grants, Row Level Security and functions.
2. As an anonymous visitor, read intended public products/stock; attempts to read profiles, orders, payments and private history must fail or return no rows.
3. With two different test accounts, confirm each can read only their own profile, orders, items, payments and history. Attempt direct access to the other account's records.
4. Attempt customer role insertion and role changes. Both must be refused; signing up must not create an administrator.
5. Attempt direct customer changes to order prices, totals, payment status and payment records. They must be refused.
6. Verify an explicitly assigned administrator can read permitted orders while an ordinary customer cannot; unassigned users must not gain access by changing browser storage.
7. Confirm browser users cannot execute stock adjustment or write stock directly.
8. Confirm the destination stock read works and a controlled test order takes stock exactly once; a failed Formspree delivery restores it. Restore test quantities afterwards.
9. Confirm server-side profile/account handling does not block registration when Phase 2 is implemented. No registration screen is needed in Phase 1.
10. Record actual results and update `docs/Phase-1-Foundation-Inspection.md`. Do not describe a drafted policy as a verified policy.

The final Phase 1 report must list created/reused tables, applied security rules, real test outcomes, remaining manual configuration and any blockers. Only then stop and wait for your instruction to start Phase 2.

## What is still blocked

You confirmed Step 1 succeeded and supplied passing policy/browser-permission inspections and both customers' passing SQL privacy results. Direct anonymous API checks passed using your public publishable key. Step 4's initial catalogue/stock copy is complete and independently read back. Step 5's stock-helper permission checks and Step 6's readiness invocation passed. Step 7 and Step 8 are applied and the controlled signed-in test order completed: HTTP 200 with a `JD-` reference and payment Pending, an identical repeat that reused the reference without a second email or further deduction, the read-only row showing `sent` / `Pending` / 23600 / 1000 / 24600 with lamp stock 3, and exactly one matching Formspree message now confirmed in your inbox. Remaining: staff/administrator access verification, trusted-server configuration, controlled email-failure testing, final stock reconciliation under a checkout pause, and the connection switch. The database tools attached here cannot independently manage that destination. No privileged key pasted into chat fixes the management limitation. Until the remaining checks pass, Phase 1 remains incomplete and the existing website should stay connected to Cloud.
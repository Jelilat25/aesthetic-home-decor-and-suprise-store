# Current tasks

- [x] Prioritize operating the separate shop before payments, new customer emails or the broad admin dashboard; reran 112 passing regression tests, checked the product page on phone/desktop with live stock HTTP 200 and no page errors, and made read-only destination probes. See docs/Shop-Operation-Readiness.md. No orders, emails, stock changes or connection switch.
- [x] Prepare separate-shop guest checkout/private tracking: Step 11 extends Step 7 atomically without stock changes; generated standalone place-order and shop-order-history editor files reuse trusted pricing, normalized-email ownership, per-order capabilities and inbox-proven claims. Checkout defaults paused. 122 website tests and ten local database tests pass, including editor bundles; phone/desktop new-handler checkout-to-account flows pass with local SQL and fictional auth/email. No live deployment or connection change.
- [ ] Owner applies docs/database/11-shop-tracking.sql and shares four true results, then deploys the two standalone Step 12 functions while checkout stays paused. External deployment requires owner access; see docs/database/Steps-11-12-Shop-Operation.md.
- [ ] Complete separate-shop real acceptance before cutover: guest/signed-in tracking, controlled email-failure recovery, abuse protection, destination access checks, inbox return, historical tracking preservation and fresh stock reconciliation. Requires owner deployment and controlled inbox/session checks; preserve Cloud meanwhile.

- [x] Fix checkout/account email isolation on shared browsers: matching normalized email required for attachment; mismatched guest access stays separate; account history filters mismatched records. Both functions deployed, 112 tests pass, real local handlers/SQL phone and desktop checkout-to-account flows pass with fictional auth/email. No live purchases or stock changes.
- [ ] Reconcile any previously wrong-account-linked purchases; requires controlled ownership verification, not automatic reassignment from a typed email.

- [x] Add forgotten-password recovery and clear passwordless return access for guest buyers. Recovery requires a PASSWORD_RECOVERY session and revalidated user; guest buyers keep inbox-link access. Six new recovery tests pass.
- [x] Restyle Account with separate purchase, payment, delivery progress and shipping-detail sections; phone/desktop checks passed with fictional service responses, including reset, sign-out and password re-entry. All 107 website tests pass; no real orders, emails or stock changes.
- [ ] Owner reports reset redirect addresses added; real reset-email delivery/return still needs owner-controlled inbox verification.

- [x] Simplify account access: small optional verification notice at the top, customer-initiated email-link access, auth-lock-safe session refresh and honest order-loading errors; immediate sign-in requires the separate project's mandatory confirmation setting to be disabled.
- [x] Explain where the owner can find Confirm email in the separate project's Authentication → Sign In / Providers → Email settings; current public settings still show confirmation required, and owner save/new-signup verification remains pending.
- [x] Save actual Cloud checkout requests for Account tracking without switching stock connections; automatically create private guest customer records, redirect accepted purchases to Account, attach signed-in purchases by validated account ID, and unlock guest history only after inbox proof. Deployed both Cloud functions; 100 website tests and eight local SQL tests pass. Real guest flow verified; signed-in flow and inbox-claim rules checked with fictional auth/local SQL, not a real external customer session.
- [x] Owner authorized one clearly labelled real test order: JD-261212-71F01AC739A1429F98BC3DD2BCDC9997, HTTP 200 / sent / Awaiting Payment / Pending / $246. Actual checkout redirected to Account, request read back after reload, close-access hid it, no browser runtime errors, lamp stock now 3. DO NOT FULFIL; no payment taken. Formspree HTTP acceptance verified, not inbox delivery for this particular test.
- [ ] Restore older emailed-only purchases from owner-supplied original individual submissions; free Formspree plan cannot export. Never invent past orders or take stock again. Awaiting original records.
- [ ] Owner checks a real existing-account purchase and guest email sign-in link delivery/return on the separate account service; requires owner-controlled login/inbox access. Staff delivery updates remain a later phase.

- [x] Phase 1 inspection: verified the existing Lovable Cloud connection, live stock read (HTTP 200), stock RLS/grants, and server-only stock function execution; no records changed.
- [x] Prepare docs/database/01-foundation.sql for the empty external project; all 15 local PostgreSQL integration tests and 28 existing website tests passed. No live database or website connection changes made.
- [x] Owner applied Step 1 in the separate account and confirmed eight tables with row_security_enabled = true; this is owner-reported, not independently inspected.
- [x] Review owner-reported destination checks: all ten policy definitions match Step 1; eight tables have RLS, expected public/customer SELECT grants and no whole-table browser writes; role-helper execution and protected-column checks all returned true. Actual account isolation is not yet tested.
- [x] Owner created two temporary destination test accounts and supplied their user IDs; no credentials requested or received.
- [x] Owner reported Customer B passed all six private-table checks in Step 3 using simulated claims; Customer A's result was not included.
- [x] Owner ran Step 3 v2 and reported all twelve rows passed: both customers can see their own test records and cannot see the other's across six private tables. These are restricted-role simulated-claim database tests, not real sign-in/API verification; fictional records roll back.
- [x] Owner supplied the separate-project publishable key. Direct anonymous API checks passed: products and stock returned HTTP 200 with empty lists; all six private tables returned HTTP 401 / 42501 permission denied. No records or website connection changed; real signed-in tests remain pending.
- [x] Owner ran Step 4 and supplied all sixteen matching rows. Independent anonymous API read-back returned HTTP 200 for products and product_stock; all sixteen IDs, names, prices, currencies, discounts, active flags and quantities match the prepared copy. This remains a preparation snapshot; fresh stock reconciliation is mandatory before cutover.
- [x] Prepared Step 5's server-only stock helper; all 28 local database tests passed, including seven new stock-helper tests. No destination or Cloud writes from this assistant.
- [x] Owner ran Step 5 in the separate project and reported all four permission checks true: helper exists, anonymous/customer execution blocked and trusted-server execution allowed. These are owner-reported permission inspections, not real order/email tests.
- [x] Prepared Step 6's first external place-order deployment as a readiness-only gate: eleven handler tests, two runtime checks of the editor bundle, and all 29 local SQL tests passed. Empty-input probe preserves all stock quantities/timestamps. Cloud function and website unchanged.
- [x] Owner deployed Step 6 in the separate account and supplied Test/Invoke results: catalogue_ready_ok, stock_ready_ok, stock_helper_reachable_ok and ready are true; orders_enabled is false as intended. This is owner-reported real function invocation, not independent inspection or order/email acceptance testing.
- [x] Prepared Step 7 private order-request storage and Step 8 authenticated preparation function. All 39 local SQL tests, 54 website/handler tests and the combined editor handler/real disposable database flow passed; no Cloud or destination writes/deployment performed.
- [x] Owner applied Step 7 (all four permission checks true), deployed Step 8, and completed the controlled authenticated test: HTTP 200 with reference JD-261212-7243244166A04A01BE35509A426812FC, payment Pending, identical repeat returned the same reference with no second email and no further deduction, and the read-only query returned sent / Pending / 23600 / 1000 / 24600 with lamp stock 3. Formspree received exactly one matching message (initially in Spam, marked not spam, now confirmed in the owner's inbox). Owner-reported; the working shop remains on Cloud.
- [x] Correct the missing Test/Invoke authorization step with a standalone test-customer sign-in page; preserve the fixed request ID, keep credentials in memory only and leave the working shop unchanged. Local mocked verification is separate from real external sign-in and Formspree delivery.
- [ ] Phase 1 separate-account foundation: real customer sign-in order test and Formspree receipt are now confirmed; staff/administrator access verification, trusted-server configuration, controlled email-failure testing, final stock reconciliation and the connection switch remain pending. External deployment needs owner action; preserve the current shop meanwhile.
- [ ] Phases 2–7 (accounts, orders/tracking, admin dashboard, Paystack test payments, Resend emails, final testing) — explicitly deferred until the owner requests each phase.

- [x] Phase 2 started (owner chose customer accounts): account screens built — create account, sign in, sign out, own order list — on a dedicated client in src/lib/accountBackend.ts pointed at the separate project; the managed Cloud client and the shop are untouched. 69 website tests and 40 database integration tests pass; the live preview shows the page, sends sign-up/sign-in to the separate project only, and reports failures in customer words.
- [ ] Phase 2 to finish: owner applies docs/database/10-account-profile-access.sql in the separate project (four true values), disables mandatory email confirmation in that project's email settings as requested, allows Account redirects, then confirms immediate real sign-up and optional verification-link delivery/return. External settings require owner action; shop stays on Cloud.
- [x] Add optional email verification to the signed-in Account page: 15 account tests pass; desktop and phone browser checks with fictional network responses show immediate signup reaches Account and requests one link without creating another account. Real external settings, email delivery and link return remain owner-dependent, not verified by these mocked checks.

- [x] Create a comprehensive owner handbook in Markdown and PDF, covering every repository file, editing examples, publishing, current limitations and future payments/communications/AI support (docs/Jelilat-Decor-Website-Handbook.md and .pdf; 47 pages, visually checked; all 28 existing tests passed).

- [x] Reduce the home featured collection and add a fixed round Shop Now link on Home and About.

- [x] Add search-friendly page titles, descriptions, canonical links and structured data.
- [x] Generate a GitHub Pages sitemap containing all public products.
- [x] Allow search and AI crawlers and publish an AI-readable llms.txt guide.
- [x] Keep cart, checkout and missing pages out of search results.
- [x] Point search listings at the published address https://jelilat25.github.io (written once in src/content/siteContent.ts).
- [x] Social icons (Follow Us, footer, Contact) and Contact Us page with Formspree form.
- [x] Formspree link, phone number, Instagram, TikTok, LinkedIn and WhatsApp links.
- [ ] Add Facebook and YouTube page links — owner will add them in src/content/siteContent.ts.
- [ ] Replace the placeholder address "Lagos, Nigeria" with the full street address.
- [ ] Add Statcounter visitor tracking — placeholder is in place at src/lib/visitorTracking.ts; waiting for the project number and security code to paste in.
- [x] Wishlist page, stock limits, "Not available" for sold-out items, sale discounts
- [x] Automatic stock drop after an order — stock is kept online, the order function takes it out, puts it back if the email fails, and refuses orders for items that sold out
- [ ] Owner to check the test order email in Formspree (order JD-261211-SC6VL2) and delete it
- [ ] Real payments (card/transfer) so an order is confirmed by payment, not by the form alone
- [x] Shipping by Nigerian state, heavy-item extra, "we will contact you" switch, order numbers + Formspree order details

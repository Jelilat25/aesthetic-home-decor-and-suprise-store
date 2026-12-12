# Separate shop — operating readiness

## Immediate priority

Test and bring the separate shop into operation before adding payment processing, new customer emails or a broad administrator dashboard. Keep the working Cloud checkout available until the separate destination passes the checks below.

## Checks performed on 2026-12-12

- All 112 existing website/handler regression tests passed. These are automated checks, not proof of a real external purchase.
- The real `/products` page rendered on phone (507 × 542) and desktop (1280 × 1800), loaded current Cloud stock with HTTP 200, and produced no browser page errors.
- Direct anonymous destination reads returned HTTP 200 with 16 products and 16 stock rows; the destination orb lamp quantity is 3. This is not a full final stock comparison.
- The destination's read-only `place-order` readiness request returned HTTP 200 with catalogue, stock, helper and readiness checks true. Its `orders_enabled` field is false for this readiness response; it does not invalidate the owner's previously successful authenticated test order.
- A no-credentials, empty request to destination `shop-order-history` returned HTTP 404 / NOT_FOUND. The destination cannot currently supply the tracking function used by the website.
- The prepared external order handler requires a verified customer session or the offered server test authorization. It is not compatible with today's unsigned guest checkout.
- The GitHub Pages build does not currently supply separate-shop connection overrides.

No purchase was submitted, no email was sent, no stock was changed, and no website connection was switched during this check.

## Required gates before switching

1. **Checkout and tracking compatibility:** prepare owner-deployable destination order and history functions supporting guest purchases, validated account ownership, different-email isolation, persistent retry IDs and private per-order access. Preserve existing Cloud sources and connections during preparation.
2. **Controlled destination acceptance:** verify guest and signed-in purchases, duplicate submission without another deduction/email, sold-out refusal, confirmed email-failure restoration and uncertain delivery handling. Use clearly labelled fictional orders; do not fulfil or collect payment for them. Reconcile test reservations deliberately rather than resetting quantities blindly.
3. **Privacy and return access:** verify real sessions for two different emails, refusal of other customers' histories and direct stock/payment/role writes, inbox-link return and password recovery. Keep any required staff access verification narrowly scoped; a full dashboard is not needed for these checks.
4. **Cutover reconciliation:** briefly pause new checkout acceptance, resolve in-flight requests, compare final stock across all products and preserve existing customer tracking records and access capabilities. Never recopy initial stock or use an earlier preparation snapshot as the final quantity.
5. **Single-source operation:** change only the authorized GitHub-hosted deployment configuration after acceptance, then verify actual stock, checkout, order history and inbox receipt against that destination. Keep a documented recovery path and do not operate two independently deducting stock stores. The Lovable preview's managed Cloud connection is separate and must not be overwritten.

## Current blockers

Guest checkout and private tracking have been prepared locally. The owner applied Step 11 in the separate destination on 2026-12-12 and reported all four checks true: customer privacy, request privacy, blocked browser operations and allowed server operations. This is an owner-reported destination result, not independent inspection. Step 12 deployment is next: follow [Steps 11–12](database/Steps-11-12-Shop-Operation.md), keep checkout paused, and verify the expected paused/history error responses before any purchase.

All 129 website/handler tests and ten disposable database tests passed, including complete standalone editor bundles. Phone/desktop checkout-to-account flows passed with real local SQL and fictional auth/email; no live records were changed. Public checkout defaults paused until SHOP_ORDERS_ENABLED is explicitly true.

The owner has now deployed both Step 12 functions with the gateway allowing unsigned requests, and empty requests to each returned the paused-checkout and history-access replies exactly as designed. The next gate is the owner-run Step 13 acceptance: docs/database/shop-tracking-test.html walks the sold-out, guest, duplicate, isolation and signed-in checks one click at a time, and its own flow was verified against a faithful stand-in of the separate shop on phone and desktop. While SHOP_ORDERS_ENABLED is true the separate project's checkout endpoint is callable by anyone who knows its address, so abuse protection remains an open gate before cutover.

Deployment and privileged inspection of the destination require the owner or an authorized external management connection; this project's database tools manage Cloud, not the separate destination. Real sign-in/inbox checks require controlled customer access. Controlled destination acceptance, abuse protection, historical tracking preservation and final stock reconciliation still precede cutover. Do not provide passwords or private keys in chat.

The shop is therefore **not yet ready for a connection switch**. New feature phases remain deferred while these operating checks are completed.
# Separate database setup — Phase 1 handoff

## Current position

You confirmed that your separate database project is empty and supplied its dashboard link. You do not need to export an empty schema.

**It has not been connected to this website.** A link does not give this assistant permission or tools to manage that account. This project's database tools are attached to its existing Lovable Cloud database. Replacing a public URL alone does not move tables, stock, order functions or authentication settings.

The current website remains unchanged. Its order requests and shared stock still use Cloud. No external tables or policies have been applied or tested. This is a setup checklist, not an executable migration or a completed foundation.

## What you can do now

1. Keep the working Cloud database. Do not remove it to try to reveal a different connection option: removal permanently deletes its database, backups, accounts, stored files and deployed functions.
2. In your separate account, confirm that the project is active and check its table list. There should be no application tables if it is still empty.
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

External schema application, external function deployment, destination security tests and the connection switch all require an authorised external setup path that this project's current tools do not provide. No export or privileged key pasted into chat fixes that limitation. Until those actions are performed, Phase 1 remains incomplete and the existing website should stay connected to Cloud.
# Phase 2: customer accounts

Your working shop and stock stay on Lovable Cloud. Authentication stays on
your separate account service. Account now also reads actual Cloud checkout
requests through a private tracking function, without moving stock connections.

## What is now in the website

- A new page at **/account** (linked as **Account** in the top menu).
- **Create an account**: name, email and password.
- **Sign in** and **Sign out**.
- **Forgot password?** sends an email reset link; the public **/reset-password** page lets the customer choose a password only with a valid recovery session.
- Account now separates delivery progress, purchased items, payment status and saved shipping details. Missing historical shipping details are not invented.
- **Sign in with an email link**, without a password: the customer requests a
  link and opens it in their inbox. Sending the request alone does not sign in.
- **Your orders**: the signed-in customer's own orders with their lines, totals,
  order status and payment status, including new actual shop requests.
- Failures are shown in customer words, for example *"That email or password
  doesn't match an account."*

Words on this page are edited in `src/content/siteContent.ts` under
`accountContent`.

## Where the accounts live

`src/lib/accountBackend.ts` holds the separate project's public address and its
**publishable** key. Both are visible to anyone who opens the site — that is by
design. No secret key, service-role key or database password is anywhere in the
website code.

The shop's own backend is still configured by `.env` and the managed client in
`src/integrations/supabase/client.ts`. Neither was edited.

## Step 10 — one script in your separate project

Open your separate project's **SQL Editor**, replace **all** text with the
entire contents of **Jelilat-Decor-Database-Step-10.sql** (in Files), and click
**Run**.

Expect one row with four values **true**:

- `customer_can_create_own_record_ok`
- `own_record_policy_exists_ok`
- `anonymous_cannot_create_ok`
- `only_own_record_insert_rule_ok`

This lets a signed-in customer create **their own** account record (name and
phone). It gives nobody access to another customer's records, makes nobody an
administrator, and does not let anonymous visitors create anything. It changes
no products, no stock, no orders and no authentication records.

## How to test it in the browser

1. Apply Step 10 first.
2. Open the site and go to **Account**.
3. **Sign in** with one of the two test accounts you already created in the
   separate project (the password is the one you set when you created it).
4. You should see *"Hello, …"*, your email, and *"No orders yet"*.
5. Use **Sign out**, then **Create an account** with a new email address.

### Immediate sign-in and optional email verification

The owner chose immediate sign-in without mandatory email confirmation. In your
**separate account project's** authentication email settings, turn **Confirm email**
off and save. This assistant cannot change or inspect that project's settings;
the available Cloud settings tools affect the working shop, not this destination.
Do not change the working shop's settings.

Keep email/password sign-up and email sign-in links enabled. Allow the site's
full `/account` address as an authentication redirect, including any GitHub
repository path. Allow the preview's `/account` address too when testing there.

Also allow the site's and preview's full **/reset-password** addresses in the separate account project's authentication redirect list, including any repository path. This setting requires owner action; it cannot be changed with the working shop's Cloud controls.

Guest checkout creates a private customer/order record, not an authentication password. After closing access or signing out, these customers should choose **Sign in with an email link** with their checkout email. A reset email is only for an existing authentication account; it does not silently create one or unlock orders based on a typed email.

Password recovery and return-to-account were checked on phone and desktop with fictional service responses, including expired-link safeguards, recovery update, sign-out and password sign-in. All 107 website tests pass. Real reset email delivery and link return require an owner-controlled inbox/account and the redirect setting above; no real email, order or stock change was made for these checks.

Signed-in customers now have a small optional **Verify email** notice at the top of Account. It requests an
email sign-in link for their revalidated account address without creating a new
account. Opening the link proves access to that inbox and returns to Account;
skipping it does not block account use. An accepted request is not proof of
delivery. Check inbox and Spam, and report sending failures.

With mandatory confirmation disabled, the auth service auto-confirms email
addresses. This page deliberately does not present that timestamp as a separately
verified badge or give extra access for clicking the link. A durable, independently
verified email status would require separate trusted-server verification.

After saving the setting, test a new account: it should show the signed-in account
page immediately. Click **Verify email** and confirm the received link returns to
Account. Real sign-up and delivery still need owner verification; no passwords
or sign-in links should be shared in chat.

## Checkout → Account tracking

New accepted checkout requests are now saved in Cloud's locked
`shop_order_tracking` table with a reusable private guest customer record in
`shop_customers`. The same transaction reserves stock and saves the request.
Stable request IDs prevent identical retries from deducting stock or emailing
the order twice. Explicit email rejection restores stock once; uncertain email
outcomes remain visible for reconciliation rather than inviting another order.

After acceptance, checkout opens **Account** directly. Guests see their latest
order through a private, per-order capability stored in this browser tab, not
an authentication session. They need no password or additional signup form.
The capability grants access only to that order, not all orders for a typed email.
It is cleared on sign-out/closing order access and is never placed in URLs.

Signed-in customers' new requests are linked to the account ID validated by
the separate account service only when the normalized checkout email matches that account email. A different checkout email remains a private guest purchase and is displayed separately, never merged into the browser's signed-in account. Account history also checks the saved order email, hiding previously mismatched associations. New sign-in clears old guest access. They appear alongside any existing orders in the
separate database. Customers can refresh status; new requests begin at
**Awaiting Payment / Pending**, and no customer action marks them paid.

Guests can request **Email me a sign-in link** to access their history later.
Opening that link returns to Account and proves inbox access. The tracking
function only claims previously unassigned guest orders when the remotely
validated session contains a signed OTP authentication-method claim. Password
signup with auto-confirmed email does not prove inbox ownership. Existing
account-assigned orders are never reassigned by matching email.

The functions `place-order` and `shop-order-history` are deployed to Cloud.
The public account authority is shared by the browser and these functions;
tokens are validated against that fixed service, never a browser-supplied URL.
Browser roles have no direct read/write access to tracking records.

### Older purchases

Before this change, actual checkout sent purchases only to Formspree and
returned an order number; Cloud had no saved order rows. These cannot be
reconstructed from stock counts or an email address. The owner reports the free
Formspree plan cannot export submissions. Individual original order submissions
can be supplied for a controlled reconciliation later, preserving references
and avoiding any new stock deduction or invented delivery/payment status.
External preparation-test `order_requests` are separate and are not imported as
real website purchases.

### Verification completed December 12, 2026

- 100 website tests and eight disposable local PostgreSQL tests passed.
- Phone/desktop browser checks drove product selection → checkout → Account
  using actual handler code and actual local SQL with fictional email/auth.
- With the owner's explicit permission, one **real guest checkout** was placed:
  `JD-261212-71F01AC739A1429F98BC3DD2BCDC9997`. The function returned HTTP 200,
  the persisted record reads `sent / Awaiting Payment / Pending`, total $246,
  and Account displayed it without signup, including after reload.
- The test reserved one Orb Table Lamp; live stock reads **3** afterwards.
  It is labelled **DO NOT FULFIL** and no payment was taken. Formspree accepted
  the submission, but inbox delivery for this specific test was not checked.
- Closing guest order access hid the order and returned to sign-in. No browser
  runtime errors were observed. Real existing-account signup/sign-in and inbox
  link delivery/return were not exercised because no external account session
  or inbox access was available.

### Still pending

- Real separate-service inbox-link delivery/return and an existing-customer
  sign-in order test require owner-controlled access. No passwords or links
  should be shared in chat.
- A staff delivery-status management screen is not implemented. Status fields
  are saved and displayed but there is no customer self-update or payment flow.
- Historical-order recovery requires original submissions.
- Publishing the website to GitHub Pages remains a separate deployment step.

## Earlier preparation context (superseded for actual Cloud checkout)

### Simple guest ordering and delivery tracking — requested next

The public account-service settings were read on December 12, 2026:
email signup is enabled, but `mailer_autoconfirm` is **false**. The destination
therefore still requires confirmation; website code cannot override this safely.
The owner must turn off **Confirm email** in the separate account project, then
test a new signup. This does not change existing unconfirmed accounts automatically.

The earlier account implementation only read the separate project's `orders`
table and was not linked to Cloud checkout. The external test saved an
`order_requests` row, not an account `orders` row. Actual new Cloud checkout is
now connected as described above; historical emailed-only purchases are not.

The requested next flow is:

1. Everyone can checkout, without signing up or setting a password.
2. The trusted order service saves the request, items, delivery details and
   reference together. For a signed-in customer it validates their session and
   saves that user ID on the **new** order; it does not trust a browser-supplied ID.
3. For a guest, create or reuse a private customer record for the normalized
   email, without logging them into an existing account or exposing past orders.
   Send an order-specific secure tracking link to their inbox. No password or
   account-creation screen is required during checkout.
4. An emailed access link can let a guest activate an account later and claim
   matching guest orders after independently proving inbox access. Neither a
   typed email nor an auto-confirmed signup timestamp is enough to claim them.
5. Show delivery progress separately from payment: Awaiting Payment, Processing,
   Shipped, Delivered, Received or Cancelled. Only allow receipt confirmation
   after Delivered, and never let a customer mark themselves Paid.

Cloud now implements private guest records, order persistence and secure access
as described above. Staff delivery updates remain pending. Do not switch
checkout or stock reads to the external destination until its remaining checks
and fresh stock reconciliation pass. Authentication accounts are only created
when customers request inbox-based access, not by silently signing them into an
existing account at checkout.

- External test requests stay in the separate `order_requests` table; they are
  not real website purchases and are not relinked by this change.
- It has no administrator dashboard and no payment
  status changes.
- The published GitHub site only shows this page after the next deploy.

### Shared-browser email isolation verification

112 website tests pass, including regressions that first reproduced both the wrong-account attachment and mixed history. Phone and desktop checks used the real checkout/tracking handlers and a disposable local database: sign in as A, purchase with A, purchase with B, reload B-only guest access, close access to A-only history, and sign in as B to see B-only history. Authentication and email transport were fictional, not real external sign-in or email delivery. Both Cloud functions were deployed. No live orders, stock or email were changed by these checks. Previously misassigned records are hidden from mismatched accounts, not automatically reassigned; recovery needs a controlled ownership reconciliation.

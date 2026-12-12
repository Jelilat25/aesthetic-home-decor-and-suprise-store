# Phase 2: customer accounts

Your working website stays on Lovable Cloud. The account screens built here talk
only to your separate database project, so the shop, the bag, the checkout and
the live "how many are left" numbers are unchanged.

## What is now in the website

- A new page at **/account** (linked as **Account** in the top menu).
- **Create an account**: name, email and password.
- **Sign in** and **Sign out**.
- **Your orders**: the signed-in customer's own orders with their lines, totals,
  order status and payment status. Until orders are saved to that database, the
  page honestly shows "No orders yet".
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

If the project asks customers to confirm their email first, the page says so and
tells the customer to open the link we sent. If you would rather customers sign
in immediately, turn email confirmation off in your own project's authentication
settings — tell me which you chose and I will keep the wording matched.

## What this stage does not do yet

- It does not link an order placed through the shop to a customer account; guest
  requests stay in the separate `order_requests` table.
- It has no administrator dashboard, no password reset screen and no payment
  status changes.
- The published GitHub site only shows this page after the next deploy.

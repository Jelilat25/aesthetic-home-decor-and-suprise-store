-- JELILAT DECOR — SEPARATE DATABASE, STEP 1
-- Run this entire file in the SQL Editor of your EMPTY destination project.
-- Do NOT run it in the working shop's Cloud database.
-- This creates structure/security only: no stock, products, accounts or orders.
-- It does not connect the website, deploy functions or enable payments.
-- Everything is in one transaction: an error rolls back the whole setup.
-- If it has already succeeded, do not run it again or delete tables to retry.

begin;

-- Stop rather than overwrite an unexpected existing application table.
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_tables
    where schemaname = 'public' and tablename in (
      'profiles', 'user_roles', 'products', 'product_stock',
      'orders', 'order_items', 'payments', 'order_status_history'
    )
  ) then
    raise exception 'Foundation tables already exist. Stop and inspect; do not delete them.';
  end if;
end;
$$;

grant usage on schema public to anon, authenticated, service_role;

-- CUSTOMER DETAILS — passwords stay in the authentication service, never here.
-- Phase 2 will create profiles through trusted account handling.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, phone) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- ADMINISTRATOR ASSIGNMENTS — no customer can insert or edit these.
-- There is deliberately no automatic administrator assignment on signup.
create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
revoke all on public.user_roles from public, anon, authenticated;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

-- Use protected role records, never browser storage or editable profile data.
create function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;
revoke all on function public.has_role(uuid, public.app_role) from public, anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Read own profile or staff support"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Edit own allowed profile fields"
on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Read own role or staff roles"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- TRUSTED CATALOGUE — populate later, preserving the existing product IDs.
-- Monetary amounts are whole minor units: 29500 = 295.00 in its currency.
-- No currency conversion or storefront change is performed by this file.
create table public.products (
  id text primary key check (length(id) between 1 and 64),
  name text not null,
  price_minor bigint not null check (price_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  sale_percent smallint not null default 0 check (sale_percent between 0 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
revoke all on public.products from public, anon, authenticated;
grant select on public.products to anon, authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Public active catalogue"
on public.products for select to anon using (active);
create policy "Active catalogue or staff"
on public.products for select to authenticated
using (active or (select public.has_role((select auth.uid()), 'admin')));

-- LIVE STOCK — intentionally EMPTY until current quantities are transferred.
-- No browser stock writes. Only the trusted order function handles deductions.
-- adjust_stock and the order function are a later transfer step, not here.
create table public.product_stock (
  product_id text primary key,
  stock integer not null default 0 check (stock >= 0),
  updated_at timestamptz not null default now()
);
revoke all on public.product_stock from public, anon, authenticated;
grant select on public.product_stock to anon, authenticated;
grant all on public.product_stock to service_role;
alter table public.product_stock enable row level security;
create policy "Public stock quantities"
on public.product_stock for select to anon, authenticated using (true);

-- ORDERS — all writes remain server-only until validated operations exist.
-- An order request is NOT proof of payment. Order/payment statuses are separate.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null,
  order_status text not null default 'Awaiting Payment' check (
    order_status in ('Awaiting Payment', 'Processing', 'Shipped', 'Delivered', 'Received', 'Cancelled')
  ),
  payment_status text not null default 'Pending' check (
    payment_status in ('Pending', 'Paid', 'Failed', 'Refunded')
  ),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  contact_for_shipping boolean not null default false,
  total_minor bigint not null check (total_minor = subtotal_minor + shipping_minor),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  delivery_address jsonb not null check (jsonb_typeof(delivery_address) = 'object'),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not contact_for_shipping or shipping_minor = 0)
);
revoke all on public.orders from public, anon, authenticated;
grant select on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Own orders or staff"
on public.orders for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create index orders_user_created_idx on public.orders (user_id, created_at desc);

-- PURCHASE SNAPSHOTS — names and prices remain as they were when ordered.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  product_name text not null,
  quantity integer not null check (quantity between 1 and 999),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  line_total_minor bigint generated always as (quantity::bigint * unit_price_minor) stored
);
revoke all on public.order_items from public, anon, authenticated;
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Items of accessible orders"
on public.order_items for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id));
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

-- PAYMENTS — records only, no API keys, card details or raw secret payloads.
-- Only future trusted gateway verification may mark an order/payment Paid.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  gateway_reference text not null unique,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'Pending' check (status in ('Pending', 'Paid', 'Failed', 'Refunded')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'Paid' or verified_at is not null)
);
revoke all on public.payments from public, anon, authenticated;
grant select on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "Payments of accessible orders"
on public.payments for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id));
create index payments_order_idx on public.payments (order_id);

-- STATUS HISTORY — written by future validated order-status operations.
-- Receipt confirmation will need an ownership + Delivered check on the server.
-- This script grants NO customer status changes or receipt-confirmation action.
create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  previous_status text check (
    previous_status in ('Awaiting Payment', 'Processing', 'Shipped', 'Delivered', 'Received', 'Cancelled')
  ),
  status text not null check (
    status in ('Awaiting Payment', 'Processing', 'Shipped', 'Delivered', 'Received', 'Cancelled')
  ),
  changed_by uuid,
  created_at timestamptz not null default now()
);
revoke all on public.order_status_history from public, anon, authenticated;
grant select on public.order_status_history to authenticated;
grant all on public.order_status_history to service_role;
alter table public.order_status_history enable row level security;
create policy "History of accessible orders"
on public.order_status_history for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id));
create index order_history_order_created_idx on public.order_status_history (order_id, created_at);
create index order_history_actor_idx on public.order_status_history (changed_by);

commit;

-- Expected result: eight tables, all showing row_security_enabled = true.
select tablename as table_name, rowsecurity as row_security_enabled
from pg_catalog.pg_tables
where schemaname = 'public' and tablename in (
  'profiles', 'user_roles', 'products', 'product_stock',
  'orders', 'order_items', 'payments', 'order_status_history'
)
order by tablename;
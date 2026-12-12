-- JELILAT DECOR — SEPARATE DATABASE, STEP 3
-- Run this ENTIRE file alone in a NEW query in your separate project's SQL Editor.
-- Never run in Cloud. Replace the two IDs below with your TEST account IDs.
-- Temporary fictional records are inserted in existing application tables.
-- The final ROLLBACK removes ALL test changes; there is deliberately NO COMMIT.
-- No authentication records, stock, permissions or website connection are changed.
-- This exercises database policies with simulated customer identity claims.
-- It does NOT test real sign-in, API tokens, administrator access or checkout.
-- Expect ONE result table with twelve rows (six per customer), all *_ok true.
-- If an error occurs, run ROLLBACK; alone before retrying the entire file.

begin;
set local jelilat.test_customer_a = '11111111-1111-4111-8111-111111111111';
set local jelilat.test_customer_b = '22222222-2222-4222-8222-222222222222';

do $$
declare
  a uuid := current_setting('jelilat.test_customer_a')::uuid;
  b uuid := current_setting('jelilat.test_customer_b')::uuid;
begin
  if a = b or (select count(*) from auth.users where id in (a,b)) <> 2 then
    raise exception 'Two different existing test account IDs are required.';
  end if;
  if exists (select 1 from public.user_roles where user_id in (a,b) and role = 'admin') then
    raise exception 'Use ordinary test customers, not administrator accounts.';
  end if;
end;
$$;

insert into public.profiles (id, display_name)
values (current_setting('jelilat.test_customer_a')::uuid, 'Privacy test A'),
       (current_setting('jelilat.test_customer_b')::uuid, 'Privacy test B')
on conflict (id) do nothing;
insert into public.user_roles (user_id, role)
values (current_setting('jelilat.test_customer_a')::uuid, 'user'),
       (current_setting('jelilat.test_customer_b')::uuid, 'user')
on conflict (user_id, role) do nothing;
insert into public.products (id, name, price_minor, currency, active)
values ('privacy-check-only', 'Temporary privacy test item', 10000, 'NGN', false);
insert into public.orders
  (id, reference, user_id, currency, subtotal_minor, total_minor,
   customer_name, customer_email, customer_phone, delivery_address)
values
  ('10000000-0000-4000-8000-000000000001', 'PRIVACY-CHECK-A',
   current_setting('jelilat.test_customer_a')::uuid, 'NGN', 10000, 10000,
   'Privacy test A', 'a@example.invalid', '', '{}'),
  ('10000000-0000-4000-8000-000000000002', 'PRIVACY-CHECK-B',
   current_setting('jelilat.test_customer_b')::uuid, 'NGN', 10000, 10000,
   'Privacy test B', 'b@example.invalid', '', '{}');
insert into public.order_items (order_id, product_id, product_name, quantity, unit_price_minor)
select id, 'privacy-check-only', 'Temporary privacy test item', 1, 10000
from public.orders where reference in ('PRIVACY-CHECK-A', 'PRIVACY-CHECK-B');
insert into public.payments (order_id, provider, gateway_reference, amount_minor, currency)
select id, 'privacy-test-only', reference, 10000, 'NGN'
from public.orders where reference in ('PRIVACY-CHECK-A', 'PRIVACY-CHECK-B');
insert into public.order_status_history (order_id, status)
select id, 'Awaiting Payment'
from public.orders where reference in ('PRIVACY-CHECK-A', 'PRIVACY-CHECK-B');

-- Customer A: switch to the actual restricted database role.
do $$ begin
  perform set_config('request.jwt.claim.sub', current_setting('jelilat.test_customer_a'), true);
  perform set_config('request.jwt.claims', json_build_object('sub', current_setting('jelilat.test_customer_a'), 'role', 'authenticated')::text, true);
end $$;
set local role authenticated;
do $$ begin
  perform set_config('jelilat.privacy_result_a', (
    select json_agg(result)::text from (
select 'Customer A' as test_account, 'profiles' as table_name,
  count(*) filter (where id = (select auth.uid())) = 1 as own_record_visible_ok,
  count(*) filter (where id <> (select auth.uid())) = 0 as other_customer_hidden_ok
from public.profiles
where id in (current_setting('jelilat.test_customer_a')::uuid, current_setting('jelilat.test_customer_b')::uuid)
union all
select 'Customer A' as test_account, 'user_roles' as table_name,
  count(*) filter (where user_id = (select auth.uid())) = 1 as own_record_visible_ok,
  count(*) filter (where user_id <> (select auth.uid())) = 0 as other_customer_hidden_ok
from public.user_roles
where user_id in (current_setting('jelilat.test_customer_a')::uuid, current_setting('jelilat.test_customer_b')::uuid) and role = 'user'
union all
select 'Customer A' as test_account, 'orders' as table_name,
  count(*) filter (where user_id = (select auth.uid())) = 1 as own_record_visible_ok,
  count(*) filter (where user_id <> (select auth.uid())) = 0 as other_customer_hidden_ok
from public.orders
where user_id in (current_setting('jelilat.test_customer_a')::uuid, current_setting('jelilat.test_customer_b')::uuid) and reference in ('PRIVACY-CHECK-A', 'PRIVACY-CHECK-B')
union all
select 'Customer A', 'order_items',
  count(*) filter (where order_id = '10000000-0000-4000-8000-000000000001'::uuid) = 1,
  count(*) filter (where order_id <> '10000000-0000-4000-8000-000000000001'::uuid) = 0
from public.order_items
where order_id in ('10000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000002'::uuid)
union all
select 'Customer A', 'payments',
  count(*) filter (where order_id = '10000000-0000-4000-8000-000000000001'::uuid) = 1,
  count(*) filter (where order_id <> '10000000-0000-4000-8000-000000000001'::uuid) = 0
from public.payments
where order_id in ('10000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000002'::uuid)
union all
select 'Customer A', 'order_status_history',
  count(*) filter (where order_id = '10000000-0000-4000-8000-000000000001'::uuid) = 1,
  count(*) filter (where order_id <> '10000000-0000-4000-8000-000000000001'::uuid) = 0
from public.order_status_history
where order_id in ('10000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000002'::uuid)
    ) result
  ), true);
end $$;
reset role;

-- Customer B: switch to the actual restricted database role.
do $$ begin
  perform set_config('request.jwt.claim.sub', current_setting('jelilat.test_customer_b'), true);
  perform set_config('request.jwt.claims', json_build_object('sub', current_setting('jelilat.test_customer_b'), 'role', 'authenticated')::text, true);
end $$;
set local role authenticated;
-- Return both customers together: editors may display only the final result.
select * from json_to_recordset(current_setting('jelilat.privacy_result_a')::json)
  as result(test_account text, table_name text, own_record_visible_ok boolean, other_customer_hidden_ok boolean)
union all
select 'Customer B' as test_account, 'profiles' as table_name,
  count(*) filter (where id = (select auth.uid())) = 1 as own_record_visible_ok,
  count(*) filter (where id <> (select auth.uid())) = 0 as other_customer_hidden_ok
from public.profiles
where id in (current_setting('jelilat.test_customer_a')::uuid, current_setting('jelilat.test_customer_b')::uuid)
union all
select 'Customer B' as test_account, 'user_roles' as table_name,
  count(*) filter (where user_id = (select auth.uid())) = 1 as own_record_visible_ok,
  count(*) filter (where user_id <> (select auth.uid())) = 0 as other_customer_hidden_ok
from public.user_roles
where user_id in (current_setting('jelilat.test_customer_a')::uuid, current_setting('jelilat.test_customer_b')::uuid) and role = 'user'
union all
select 'Customer B' as test_account, 'orders' as table_name,
  count(*) filter (where user_id = (select auth.uid())) = 1 as own_record_visible_ok,
  count(*) filter (where user_id <> (select auth.uid())) = 0 as other_customer_hidden_ok
from public.orders
where user_id in (current_setting('jelilat.test_customer_a')::uuid, current_setting('jelilat.test_customer_b')::uuid) and reference in ('PRIVACY-CHECK-A', 'PRIVACY-CHECK-B')
union all
select 'Customer B', 'order_items',
  count(*) filter (where order_id = '10000000-0000-4000-8000-000000000002'::uuid) = 1,
  count(*) filter (where order_id <> '10000000-0000-4000-8000-000000000002'::uuid) = 0
from public.order_items
where order_id in ('10000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000002'::uuid)
union all
select 'Customer B', 'payments',
  count(*) filter (where order_id = '10000000-0000-4000-8000-000000000002'::uuid) = 1,
  count(*) filter (where order_id <> '10000000-0000-4000-8000-000000000002'::uuid) = 0
from public.payments
where order_id in ('10000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000002'::uuid)
union all
select 'Customer B', 'order_status_history',
  count(*) filter (where order_id = '10000000-0000-4000-8000-000000000002'::uuid) = 1,
  count(*) filter (where order_id <> '10000000-0000-4000-8000-000000000002'::uuid) = 0
from public.order_status_history
where order_id in ('10000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000002'::uuid);
reset role;

-- Always undo all fictional records and role/claim settings.
rollback;

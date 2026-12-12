-- JELILAT DECOR — SEPARATE DATABASE, STEP 2
-- Run in the SAME separate project where Step 1 succeeded, NOT in Cloud.
-- Read-only: no records, tables, permissions or website connections change.
-- Share the results of BOTH queries; do not share keys or passwords.
-- Query 1 should show eight rows with every *_ok column true.
-- These catalogue checks do not replace later two-customer/API tests.

begin transaction read only;

with expected(table_name, policy_count, public_read) as (
  values ('profiles', 2, false), ('user_roles', 1, false),
         ('products', 2, true), ('product_stock', 1, true),
         ('orders', 1, false), ('order_items', 1, false),
         ('payments', 1, false), ('order_status_history', 1, false)
)
select e.table_name,
  coalesce(c.relrowsecurity, false) as row_security_ok,
  (select count(*) from pg_catalog.pg_policies p
   where p.schemaname = 'public' and p.tablename = e.table_name
  ) = e.policy_count as policy_count_ok,
  coalesce(has_table_privilege('anon', c.oid, 'SELECT') = e.public_read, false)
    as anonymous_read_grant_ok,
  coalesce(has_table_privilege('authenticated', c.oid, 'SELECT'), false)
    as customer_read_grant_ok,
  coalesce(not (
    has_any_column_privilege('anon', c.oid, 'INSERT') or
    has_any_column_privilege('anon', c.oid, 'UPDATE') or
    has_table_privilege('anon', c.oid, 'DELETE') or
    has_table_privilege('anon', c.oid, 'TRUNCATE')
  ), false) as anonymous_writes_blocked_ok,
  coalesce(not (
    has_any_column_privilege('authenticated', c.oid, 'INSERT') or
    has_table_privilege('authenticated', c.oid, 'DELETE') or
    has_table_privilege('authenticated', c.oid, 'TRUNCATE') or
    exists (
      select 1 from pg_catalog.pg_attribute a
      where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
        and not (e.table_name = 'profiles' and a.attname in ('display_name', 'phone'))
        and has_column_privilege('authenticated', c.oid, a.attnum, 'UPDATE')
    )
  ), false) as customer_protected_writes_blocked_ok,
  coalesce(has_table_privilege('service_role', c.oid, 'SELECT') and
    has_table_privilege('service_role', c.oid, 'INSERT') and
    has_table_privilege('service_role', c.oid, 'UPDATE') and
    has_table_privilege('service_role', c.oid, 'DELETE'), false)
    as trusted_server_grants_ok
from expected e
left join pg_catalog.pg_namespace n on n.nspname = 'public'
left join pg_catalog.pg_class c on c.relnamespace = n.oid
  and c.relname = e.table_name and c.relkind = 'r'
order by e.table_name;

-- Query 2: share these policy definitions for review.
select tablename as table_name, policyname, roles, cmd, qual, with_check
from pg_catalog.pg_policies
where schemaname = 'public' and tablename in (
  'profiles', 'user_roles', 'products', 'product_stock',
  'orders', 'order_items', 'payments', 'order_status_history'
)
order by tablename, policyname;

commit;
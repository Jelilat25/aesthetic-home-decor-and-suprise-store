-- JELILAT DECOR — SEPARATE DATABASE, STEP 10
-- Lets a signed-in customer create their OWN account record (name and phone).
--
-- Run this ENTIRE file alone in your separate project's SQL Editor.
-- NEVER run it in the working shop's Cloud database.
-- It changes no products, no stock, no orders and no authentication records.
--
-- Why it is needed: the account screens create a customer's own profile row the
-- first time they sign in. Until this is applied, a new customer can sign in but
-- has no account record of their own.
--
-- What it deliberately does NOT do: it gives nobody access to another customer's
-- records, it does not make anyone an administrator, and it does not allow
-- anonymous visitors to create anything.
--
-- Expect ONE result row with four values true.
-- If an error occurs, run ROLLBACK; alone before retrying the entire file.

begin;

-- Stop rather than apply the same step twice.
do $$
begin
  if exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Insert own account record'
  ) then
    raise exception 'Step 10 is already applied. Stop and inspect; do not delete anything.';
  end if;
end;
$$;

-- A customer may add a record, but only for themselves (checked below).
grant insert on public.profiles to authenticated;

create policy "Insert own account record"
on public.profiles for insert to authenticated
with check (id = (select auth.uid()));

-- Read-only confirmation of what this step changed.
select
  has_table_privilege('authenticated', 'public.profiles', 'insert')
    as customer_can_create_own_record_ok,
  exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Insert own account record'
  ) as own_record_policy_exists_ok,
  not has_table_privilege('anon', 'public.profiles', 'insert')
    as anonymous_cannot_create_ok,
  (
    select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and cmd = 'INSERT'
  ) = 1 as only_own_record_insert_rule_ok;

commit;

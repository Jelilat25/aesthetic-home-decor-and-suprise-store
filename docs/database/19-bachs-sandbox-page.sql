-- =============================================================================
-- STEP 19 — SEPARATE PROJECT ONLY. Run once, after Step 18.
-- Lets the shop save Bachs TEST payment pages (sandbox-checkout.bachs.io) as
-- well as live ones (checkout.bachs.io). Nothing else changes: no order, stock,
-- price or payment record is touched. Safe to run again.
-- =============================================================================
begin;
do $$ begin
 if to_regclass('public.shop_payments') is null then raise exception 'Install Step 18 first.'; end if;
end $$;
create or replace function public.save_shop_payment_checkout(
 p_request_id uuid, p_attempt integer, p_checkout_id text, p_checkout_url text, p_expires_at timestamptz
) returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
 if p_checkout_id is null or p_checkout_id !~ '^chk_[A-Za-z0-9]+$'
    or p_checkout_url is null or p_checkout_url !~ '^https://(sandbox-)?checkout\.bachs\.io/'
    or p_expires_at is null or p_expires_at <= now() then raise exception 'bad_checkout_response'; end if;
 update public.shop_payments set checkout_id=p_checkout_id,checkout_url=p_checkout_url,
  expires_at=p_expires_at,updated_at=now()
 where request_id=p_request_id and attempt=p_attempt and checkout_id is null and status in ('Pending','Failed');
 if not found then raise exception 'payment_save_conflict'; end if;
end $$;
revoke all on function public.save_shop_payment_checkout(uuid,integer,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.save_shop_payment_checkout(uuid,integer,text,text,timestamptz) to service_role;
commit;
-- Expect one row: true
select pg_get_functiondef('public.save_shop_payment_checkout(uuid,integer,text,text,timestamptz)'::regprocedure) like '%(sandbox-)?checkout%' as test_pages_allowed;

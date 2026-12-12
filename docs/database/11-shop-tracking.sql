-- SEPARATE PROJECT ONLY. Run once, as one complete transaction.
-- Extends Step 7 without taking stock, sending email or changing old ownership.
begin;
do $$ begin
 if to_regclass('public.order_requests') is null then raise exception 'Complete Step 7 first'; end if;
 if to_regclass('public.external_shop_customers') is not null then raise exception 'Step 11 already exists. Stop; do not delete it.'; end if;
end $$;
create table public.external_shop_customers (
 email text primary key check(email = lower(trim(email))),
 display_name text not null,
 created_at timestamptz not null default now()
);
grant all on public.external_shop_customers to service_role;
revoke all on public.external_shop_customers from public, anon, authenticated;
alter table public.external_shop_customers enable row level security;
alter table public.order_requests
 add column account_user_id uuid,
 add column tracking_hash text check(tracking_hash ~ '^[a-f0-9]{64}$'),
 add column order_status text not null default 'Awaiting Payment'
 check(order_status in ('Awaiting Payment','Processing','Shipped','Delivered','Received','Cancelled'));
create index external_request_account_idx on public.order_requests(account_user_id,created_at desc);
create index external_request_capability_idx on public.order_requests(tracking_hash) where tracking_hash is not null;
create function public.reserve_tracked_order_request(
 p_request_id uuid,p_fingerprint text,p_items jsonb,p_customer jsonb,p_shipping jsonb,
 p_tracking_hash text,p_account_user_id uuid default null
) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r jsonb; normalized text;
begin
 if p_tracking_hash is null or p_tracking_hash !~ '^[a-f0-9]{64}$' then raise exception 'bad_capability'; end if;
 normalized := lower(trim(p_customer->>'email'));
 if normalized is null or normalized='' then raise exception 'email_required'; end if;
 r := public.reserve_order_request(p_request_id,p_fingerprint,p_items,p_customer,p_shipping);
 if (r->>'claimed')::boolean then
  insert into public.external_shop_customers(email,display_name) values(normalized,p_customer->>'name')
  on conflict(email) do nothing;
  update public.order_requests set account_user_id=p_account_user_id,tracking_hash=p_tracking_hash
  where request_id=p_request_id;
 end if;
 return r;
end $$;
revoke all on function public.reserve_tracked_order_request(uuid,text,jsonb,jsonb,jsonb,text,uuid) from public,anon,authenticated;
grant execute on function public.reserve_tracked_order_request(uuid,text,jsonb,jsonb,jsonb,text,uuid) to service_role;
create function public.claim_external_guest_orders(p_user_id uuid,p_email text)
returns void language sql security definer set search_path=pg_catalog as $$
 update public.order_requests set account_user_id=p_user_id,updated_at=now()
 where account_user_id is null and lower(trim(customer->>'email'))=lower(trim(p_email))
 and status in ('sent','sending','uncertain');
$$;
revoke all on function public.claim_external_guest_orders(uuid,text) from public,anon,authenticated;
grant execute on function public.claim_external_guest_orders(uuid,text) to service_role;
commit;
select
 (select rowsecurity from pg_tables where schemaname='public' and tablename='external_shop_customers') as customer_privacy_ok,
 not has_table_privilege('anon','public.order_requests','select,insert,update,delete')
 and not has_table_privilege('authenticated','public.order_requests','select,insert,update,delete') as request_privacy_ok,
 not has_function_privilege('authenticated','public.reserve_tracked_order_request(uuid,text,jsonb,jsonb,jsonb,text,uuid)','execute')
 and not has_function_privilege('anon','public.claim_external_guest_orders(uuid,text)','execute') as browser_operations_blocked_ok,
 has_function_privilege('service_role','public.reserve_tracked_order_request(uuid,text,jsonb,jsonb,jsonb,text,uuid)','execute') as server_operations_ok;
-- STEP 7 — run this ENTIRE file ALONE in your SEPARATE SQL Editor.
-- Adds private guest-compatible request storage and server-only operations.
-- Does not change existing stock, accounts, order tables or website connection.
-- Request/email status is NOT payment status. No payments are enabled.
-- Run once; never delete existing objects to bypass the guard.
begin;
do $$ begin
  if to_regclass('public.order_requests') is not null then
    raise exception 'Order request setup already exists. Stop; do not delete it.';
  end if;
  if to_regprocedure('public.adjust_stock(jsonb,boolean)') is null then
    raise exception 'Complete Step 5 first.';
  end if;
end $$;

create table public.order_requests (
  request_id uuid primary key,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  reference text not null unique,
  status text not null check (status in ('sending','sent','failed','uncertain')),
  payment_status text not null default 'Pending' check (payment_status = 'Pending'),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  customer jsonb not null check (jsonb_typeof(customer) = 'object'),
  currency text not null check (currency = 'USD'),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  shipping_minor bigint not null check (shipping_minor >= 0),
  contact_for_shipping boolean not null,
  total_minor bigint not null check (total_minor = subtotal_minor + shipping_minor),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not contact_for_shipping or shipping_minor = 0)
);
revoke all on public.order_requests from public, anon, authenticated;
grant all on public.order_requests to service_role;
alter table public.order_requests enable row level security;
-- Intentionally no browser policies: all customer details remain locked.
create index order_requests_status_created_idx on public.order_requests(status, created_at);

create function public.reserve_order_request(
  p_request_id uuid, p_fingerprint text, p_items jsonb,
  p_customer jsonb, p_shipping jsonb
) returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
  v_existing public.order_requests%rowtype;
  v_items jsonb := '[]';
  v_line record;
  v_product public.products%rowtype;
  v_price bigint;
  v_subtotal bigint := 0;
  v_shipping bigint := 0;
  v_extra bigint := 0;
  v_base bigint;
  v_threshold bigint;
  v_contact boolean;
  v_reference text;
begin
  if p_request_id is null or p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$'
     or jsonb_typeof(p_customer) is distinct from 'object'
     or jsonb_typeof(p_shipping) is distinct from 'object' then raise exception 'bad_request'; end if;
  -- Same request ID is serialized across workers; retries never deduct twice.
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));
  select * into v_existing from public.order_requests where request_id = p_request_id;
  if found then
    if v_existing.fingerprint <> p_fingerprint then raise exception 'request_conflict'; end if;
    return to_jsonb(v_existing) - 'fingerprint' || jsonb_build_object('claimed',false);
  end if;
  -- Validates quantities, aggregates duplicates and takes the whole bag or none.
  perform public.adjust_stock(p_items, true);
  for v_line in
    select trim(value->>'product_id') as id, sum((value->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) group by trim(value->>'product_id') order by trim(value->>'product_id')
  loop
    select * into v_product from public.products where id = v_line.id for share;
    if not found or not v_product.active or v_product.currency <> 'USD' then
      raise exception 'not_available: %', v_line.id;
    end if;
    -- Exact minor-unit rounding, using authoritative database prices/discounts.
    v_price := round(v_product.price_minor::numeric * (100-v_product.sale_percent)/100)::bigint;
    v_subtotal := v_subtotal + v_price*v_line.quantity;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'product_id',v_line.id,'quantity',v_line.quantity,'name',v_product.name,
      'unit_price_minor',v_price,'line_total_minor',v_price*v_line.quantity));
    v_extra := v_extra + coalesce((p_shipping->'extras'->>v_line.id)::bigint,0)*v_line.quantity;
  end loop;
  v_contact := (p_shipping->>'contact')::boolean;
  v_base := (p_shipping->>'base_minor')::bigint;
  v_threshold := (p_shipping->>'free_over_minor')::bigint;
  if v_contact is null or v_base is null or v_threshold is null
     or least(v_base,v_threshold,v_extra) < 0 then raise exception 'bad_shipping'; end if;
  if not v_contact then
    v_shipping := (case when v_threshold > 0 and v_subtotal >= v_threshold then 0 else v_base end) + v_extra;
  end if;
  v_reference := 'JD-' || to_char(now() at time zone 'UTC','YYMMDD') || '-' || upper(replace(gen_random_uuid()::text,'-',''));
  insert into public.order_requests(request_id,fingerprint,reference,status,items,customer,
    currency,subtotal_minor,shipping_minor,contact_for_shipping,total_minor)
  values(p_request_id,p_fingerprint,v_reference,'sending',v_items,p_customer,
    'USD',v_subtotal,v_shipping,v_contact,v_subtotal+v_shipping)
  returning * into v_existing;
  return to_jsonb(v_existing) - 'fingerprint' || jsonb_build_object('claimed',true);
end $$;
revoke all on function public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb) to service_role;

create function public.finish_order_request(p_request_id uuid, p_outcome text)
returns void language plpgsql security definer set search_path = pg_catalog as $$
declare v_request public.order_requests%rowtype;
begin
  if p_outcome is null or p_outcome not in ('sent','failed','uncertain') then raise exception 'bad_outcome'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select * into v_request from public.order_requests where request_id = p_request_id for update;
  if not found then raise exception 'request_missing'; end if;
  if v_request.status in ('sent','failed') then
    if v_request.status <> p_outcome then raise exception 'outcome_conflict'; end if;
    return;
  end if;
  if p_outcome = 'failed' then
    -- Exact restoration and failure status commit together, at most once.
    perform public.adjust_stock(v_request.items,false);
  end if;
  update public.order_requests set status=p_outcome, updated_at=now() where request_id=p_request_id;
  -- Timeouts are uncertain: do not resend or release stock until reconciled.
end $$;
revoke all on function public.finish_order_request(uuid,text) from public, anon, authenticated;
grant execute on function public.finish_order_request(uuid,text) to service_role;
commit;

select
  (select rowsecurity from pg_tables where schemaname='public' and tablename='order_requests') as request_privacy_enabled_ok,
  not has_table_privilege('anon','public.order_requests','select,insert,update,delete')
    and not has_table_privilege('authenticated','public.order_requests','select,insert,update,delete') as browser_access_blocked_ok,
  not has_function_privilege('anon','public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb)','execute')
    and not has_function_privilege('authenticated','public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb)','execute')
    and not has_function_privilege('anon','public.finish_order_request(uuid,text)','execute')
    and not has_function_privilege('authenticated','public.finish_order_request(uuid,text)','execute') as browser_operations_blocked_ok,
  has_function_privilege('service_role','public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb)','execute')
    and has_function_privilege('service_role','public.finish_order_request(uuid,text)','execute') as trusted_server_operations_allowed_ok;
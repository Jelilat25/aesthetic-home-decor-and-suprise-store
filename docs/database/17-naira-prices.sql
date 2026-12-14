-- STEP 17 — SEPARATE PROJECT ONLY. Run this ENTIRE file once in your SQL Editor.
-- Moves the shop from dollars to naira: 1 dollar = 1,450 naira, each price
-- rounded to the nearest 500 naira. Amounts are stored in kobo (naira x 100).
-- Does NOT change stock, accounts, sale percentages or any past order: orders
-- already placed stay recorded in dollars.
-- One price: edit only price_minor for that product (naira x 100).
-- The website reads it; products.ts is only a fallback while loading/offline.
begin;
do $$ begin
 if to_regclass('public.order_requests') is null then raise exception 'Complete Step 7 first.'; end if;
 if exists(select 1 from public.products where currency = 'NGN') then
  raise exception 'Naira prices are already installed. Stop; nothing was changed.'; end if;
end $$;

create temporary table naira_prices(id text primary key, price_minor bigint not null check(price_minor > 0)) on commit drop;
insert into naira_prices(id, price_minor) values
  ('arc-pendant', 70300000),
  ('orb-table-lamp', 42800000),
  ('vessel-collection', 46400000),
  ('serving-bowl', 21000000),
  ('oak-dining-table', 413250000),
  ('woven-lounge-chair', 210250000),
  ('linen-throw', 28300000),
  ('wool-cushion', 23900000),
  ('sculptural-vase', 12300000),
  ('brass-candleholder', 35500000),
  ('winter-candle', 9400000),
  ('marble-tray', 25400000),
  ('gift-box', 32600000),
  ('rattan-accent-chair', 92800000),
  ('velvet-dining-chair', 55100000),
  ('jute-floor-cushion', 12900000);

do $$ declare c record; missing text;
begin
 select string_agg(n.id, ', ') into missing from naira_prices n left join public.products p on p.id = n.id where p.id is null;
 if missing is not null then raise exception 'These products are missing from your database: %', missing; end if;
 -- Allow naira beside the dollars already recorded on earlier orders.
 for c in select conname from pg_constraint where conrelid = 'public.order_requests'::regclass
   and contype = 'c' and pg_get_constraintdef(oid) ilike '%currency%' loop
  execute format('alter table public.order_requests drop constraint %I', c.conname);
 end loop;
 alter table public.order_requests add constraint order_requests_currency_check check (currency in ('USD','NGN'));
end $$;

update public.products p set price_minor = n.price_minor, currency = 'NGN'
from naira_prices n where n.id = p.id;

-- Same order rules as Step 7; the only change is that the order is recorded in
-- the products' own currency, and a bag mixing currencies is refused.
create or replace function public.reserve_order_request(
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
  v_currency text;
begin
  if p_request_id is null or p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$'
     or jsonb_typeof(p_customer) is distinct from 'object'
     or jsonb_typeof(p_shipping) is distinct from 'object' then raise exception 'bad_request'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));
  select * into v_existing from public.order_requests where request_id = p_request_id;
  if found then
    if v_existing.fingerprint <> p_fingerprint then raise exception 'request_conflict'; end if;
    return to_jsonb(v_existing) - 'fingerprint' || jsonb_build_object('claimed',false);
  end if;
  perform public.adjust_stock(p_items, true);
  for v_line in
    select trim(value->>'product_id') as id, sum((value->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) group by trim(value->>'product_id') order by trim(value->>'product_id')
  loop
    select * into v_product from public.products where id = v_line.id for share;
    if not found or not v_product.active or v_product.currency not in ('USD','NGN')
       or v_product.currency <> coalesce(v_currency, v_product.currency) then
      raise exception 'not_available: %', v_line.id;
    end if;
    v_currency := v_product.currency;
    v_price := round(v_product.price_minor::numeric * (100-v_product.sale_percent)/100)::bigint;
    v_subtotal := v_subtotal + v_price*v_line.quantity;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'product_id',v_line.id,'quantity',v_line.quantity,'name',v_product.name,
      'unit_price_minor',v_price,'line_total_minor',v_price*v_line.quantity));
    v_extra := v_extra + coalesce((p_shipping->'extras'->>v_line.id)::bigint,0)*v_line.quantity;
  end loop;
  if v_currency is null then raise exception 'bad_request'; end if;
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
    v_currency,v_subtotal,v_shipping,v_contact,v_subtotal+v_shipping)
  returning * into v_existing;
  return to_jsonb(v_existing) - 'fingerprint' || jsonb_build_object('claimed',true);
end $$;
revoke all on function public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb) to service_role;
commit;

-- Expect: products_in_naira = 16, products_still_in_dollars = 0, and both checks true.
select
 (select count(*) from public.products where currency = 'NGN') as products_in_naira,
 (select count(*) from public.products where currency <> 'NGN') as products_still_in_dollars,
 (select price_minor from public.products where id = 'linen-throw') = 28300000 as linen_throw_price_ok,
 not has_function_privilege('anon','public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb)','execute')
 and not has_function_privilege('authenticated','public.reserve_order_request(uuid,text,jsonb,jsonb,jsonb)','execute') as browser_blocked_ok;

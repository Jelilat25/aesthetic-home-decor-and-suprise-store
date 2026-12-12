-- JELILAT DECOR — SEPARATE DATABASE, STEP 5
-- Replace ALL editor text with this entire file in your SEPARATE project.
-- Installs the server-only stock helper; does not deploy place-order or switch
-- the website. No stock quantities, accounts, orders or payments are changed.
-- Refuses an existing helper: report the error rather than deleting anything.
-- Browser roles cannot execute this helper. Only the trusted server can.
-- starting_stock sent by old clients is deliberately ignored: never seed stock.
-- Compensation is for the trusted order function only, not a public operation.
-- Retry/idempotency and email recovery still need end-to-end order testing.

begin;
do $$
begin
  if to_regprocedure('public.adjust_stock(jsonb,boolean)') is not null then
    raise exception 'Stock helper already exists. Stop and inspect; do not delete it.';
  end if;
  if (select count(*) from public.products) <> 16
     or (select count(*) from public.product_stock) <> 16
     or exists (select 1 from public.products p left join public.product_stock s
                on s.product_id = p.id where s.product_id is null) then
    raise exception 'Expected the sixteen copied products and stock rows. Stop and inspect.';
  end if;
end;
$$;

create function public.adjust_stock(p_items jsonb, p_take boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_item jsonb;
  v_id text;
  v_quantity numeric;
  v_line record;
  v_stock integer;
begin
  if p_take is null then raise exception 'bad_line'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'no_items';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'no_items';
  end if;

  -- Validate every line before any stock change. Quantities must be JSON numbers.
  for v_item in select jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) <> 'object'
       or jsonb_typeof(v_item->'product_id') is distinct from 'string'
       or jsonb_typeof(v_item->'quantity') is distinct from 'number' then
      raise exception 'bad_line';
    end if;
    v_id := trim(v_item->>'product_id');
    v_quantity := (v_item->>'quantity')::numeric;
    if length(v_id) < 1 or length(v_id) > 64
       or v_quantity <> trunc(v_quantity) or v_quantity < 1 or v_quantity > 999 then
      raise exception 'bad_line';
    end if;
  end loop;

  -- Sum duplicates without silently reducing the requested quantity.
  -- Lock in product-ID order to prevent opposite-order checkout deadlocks.
  for v_line in
    select trim(value->>'product_id') as id,
           sum((value->>'quantity')::numeric) as quantity
    from jsonb_array_elements(p_items)
    group by trim(value->>'product_id') order by trim(value->>'product_id')
  loop
    if v_line.quantity > 999 then raise exception 'bad_line'; end if;
    select s.stock into v_stock from public.product_stock s
      where s.product_id = v_line.id for update;
    if not found then raise exception 'not_available: %', v_line.id; end if;
    if p_take then
      if not exists (select 1 from public.products p where p.id = v_line.id and p.active)
         or v_stock < v_line.quantity then
        raise exception 'not_available: %', v_line.id;
      end if;
      update public.product_stock set stock = stock - v_line.quantity::integer,
        updated_at = now() where product_id = v_line.id;
    else
      -- No arbitrary cap: a failed email must restore the exact amount taken.
      update public.product_stock set stock = stock + v_line.quantity::integer,
        updated_at = now() where product_id = v_line.id;
    end if;
  end loop;
  -- Any exception rolls back all changes from this function call.
end;
$$;

revoke all on function public.adjust_stock(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.adjust_stock(jsonb, boolean) to service_role;
commit;

-- Expect one row with all four checks true. This is a permission inspection,
-- not a real order/email test. Do not call the helper on actual stock manually.
select
  to_regprocedure('public.adjust_stock(jsonb,boolean)') is not null as stock_helper_exists_ok,
  not has_function_privilege('anon', 'public.adjust_stock(jsonb,boolean)', 'execute') as anonymous_execution_blocked_ok,
  not has_function_privilege('authenticated', 'public.adjust_stock(jsonb,boolean)', 'execute') as customer_execution_blocked_ok,
  has_function_privilege('service_role', 'public.adjust_stock(jsonb,boolean)', 'execute') as trusted_server_execution_allowed_ok;
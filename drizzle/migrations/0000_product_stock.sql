-- =============================================================================
--  STOCK — how many of each product are left
-- =============================================================================
--  This table is the LIVE count. It changes by itself when an order is
--  confirmed, so every customer sees the same numbers.
--
--  product_id   the "id" of a product in src/data/products.ts
--  stock        how many can still be bought. 0 = shows "Not available".
--  updated_at   when the number last changed
--
--  The `stock:` line on a product in src/data/products.ts is only the
--  STARTING number: it is used the first time a product is ever ordered
--  (and for the starting values seeded below). After that, this table wins.
--
--  Customers can READ this table (so the site can show "Not available"),
--  but nothing a visitor does can CHANGE it — only the order function can.
-- =============================================================================

create table if not exists public.product_stock (
  product_id text primary key,
  stock integer not null default 0,
  updated_at timestamptz not null default now()
);

grant select on public.product_stock to anon, authenticated;
grant all on public.product_stock to service_role;

alter table public.product_stock enable row level security;

create policy "Anyone can see how many are left"
  on public.product_stock
  for select
  to anon, authenticated
  using (true);

-- =============================================================================
--  adjust_stock(items, take) — take stock out, or put it back
-- =============================================================================
--  items is a list like:
--    [{ "product_id": "arc-pendant", "quantity": 2, "starting_stock": 4 }]
--
--  take = true  → remove the quantities. If ANY item has too few left, the
--                 whole thing is refused and NOTHING is removed. Two people
--                 ordering the last item at the same moment: one gets it.
--  take = false → put the quantities back (used when an order could not be
--                 sent, so the stock is not lost by mistake).
--
--  A product with no row yet gets one created from "starting_stock" first,
--  so a product you just added to src/data/products.ts works straight away.
--
--  Only the order function (server side) may run this. A visitor's browser
--  is not allowed to call it.
-- =============================================================================

create or replace function public.adjust_stock(p_items jsonb, p_take boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_id text;
  v_qty integer;
  v_start integer;
  v_rows integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'no_items';
  end if;

  for v_item in select jsonb_array_elements(p_items)
  loop
    v_id := nullif(trim(coalesce(v_item ->> 'product_id', '')), '');
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);
    v_start := coalesce((v_item ->> 'starting_stock')::integer, 0);

    if v_id is null or length(v_id) > 64 or v_qty < 1 or v_qty > 999 then
      raise exception 'bad_line';
    end if;
    if v_start < 0 or v_start > 999 then
      v_start := 0;
    end if;

    insert into public.product_stock (product_id, stock)
      values (v_id, v_start)
      on conflict (product_id) do nothing;

    if p_take then
      update public.product_stock
         set stock = stock - v_qty, updated_at = now()
       where product_id = v_id and stock >= v_qty;
      get diagnostics v_rows = row_count;
      if v_rows = 0 then
        raise exception 'not_available: %', v_id;
      end if;
    else
      update public.product_stock
         set stock = least(999, stock + v_qty), updated_at = now()
       where product_id = v_id;
    end if;
  end loop;
end;
$$;

revoke all on function public.adjust_stock(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.adjust_stock(jsonb, boolean) to service_role;

-- =============================================================================
--  Starting numbers — one row per product, from the stock lines in
--  src/data/products.ts on 2026-12-11. Change these in the data table.
-- =============================================================================

insert into public.product_stock (product_id, stock) values
  ('arc-pendant', 4),
  ('orb-table-lamp', 6),
  ('vessel-collection', 3),
  ('serving-bowl', 8),
  ('oak-dining-table', 2),
  ('woven-lounge-chair', 1),
  ('linen-throw', 5),
  ('wool-cushion', 7),
  ('sculptural-vase', 12),
  ('brass-candleholder', 3),
  ('winter-candle', 15),
  ('marble-tray', 6),
  ('gift-box', 4),
  ('rattan-accent-chair', 0),
  ('velvet-dining-chair', 2),
  ('jute-floor-cushion', 1)
on conflict (product_id) do nothing;

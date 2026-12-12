-- JELILAT DECOR — SEPARATE DATABASE, STEP 4
-- Run the ENTIRE file ALONE in your separate project's SQL Editor, NOT Cloud.
-- Prepared 2026-12-12T01:49:12Z from current Cloud stock and the code catalogue.
-- This is a PREPARATION SNAPSHOT, not a final go-live stock synchronisation.
-- Current quantities differ from starting stock: table 1, orb lamp 4, candle 14.
-- Existing dollar prices remain USD; no currency conversion is performed.
-- Adds 16 catalogue records and 16 stock records to EMPTY destination tables.
-- Refuses to overwrite ANY existing catalogue or stock, even on a repeat run.
-- Does not change grants, policies, accounts, orders, functions or website settings.
-- The working Cloud shop remains unchanged and continues taking orders.
-- Before go-live, refresh current stock under a controlled checkout pause;
-- never switch connections using this old snapshot after further Cloud orders.
-- Expect one result table with 16 matching product/stock rows.
-- If it fails, run ROLLBACK; alone, share the error, and do not delete records.

begin;
lock table public.products, public.product_stock in share row exclusive mode;
do $$
begin
  if exists (select 1 from public.products) or exists (select 1 from public.product_stock) then
    raise exception 'Destination catalogue or stock already contains records. Stop; do not overwrite or delete them.';
  end if;
end;
$$;

-- Base price in whole minor units; sale_percent is applied separately.
insert into public.products (id, name, price_minor, currency, sale_percent, active)
values
  ('arc-pendant', 'Arc Pendant Light', 48500, 'USD', 0, true),
  ('orb-table-lamp', 'Orb Table Lamp', 29500, 'USD', 20, true),
  ('vessel-collection', 'Large Sculptural Vessel', 32000, 'USD', 0, true),
  ('serving-bowl', 'Everyday Serving Bowl', 14500, 'USD', 0, true),
  ('oak-dining-table', 'Harvest Dining Table', 285000, 'USD', 0, true),
  ('woven-lounge-chair', 'Woven Lounge Chair', 145000, 'USD', 0, true),
  ('linen-throw', 'Heritage Linen Throw', 19500, 'USD', 0, true),
  ('wool-cushion', 'Hand-Felted Wool Cushion', 16500, 'USD', 0, true),
  ('sculptural-vase', 'Sculptural Bud Vase', 8500, 'USD', 0, true),
  ('brass-candleholder', 'Forge Candleholder Set', 24500, 'USD', 0, true),
  ('winter-candle', 'Winter Hearth Candle', 6500, 'USD', 0, true),
  ('marble-tray', 'Honed Marble Tray', 17500, 'USD', 0, true),
  ('gift-box', 'Curated Gift Box', 22500, 'USD', 0, true),
  ('rattan-accent-chair', 'Rattan Accent Chair', 64000, 'USD', 0, true),
  ('velvet-dining-chair', 'Velvet Dining Chair', 38000, 'USD', 25, true),
  ('jute-floor-cushion', 'Jute Floor Cushion', 8900, 'USD', 10, true);

-- Verified remaining stock, NOT the starting stock in the product file.
insert into public.product_stock (product_id, stock)
values
  ('arc-pendant', 4),
  ('brass-candleholder', 3),
  ('gift-box', 4),
  ('jute-floor-cushion', 1),
  ('linen-throw', 5),
  ('marble-tray', 6),
  ('oak-dining-table', 1),
  ('orb-table-lamp', 4),
  ('rattan-accent-chair', 0),
  ('sculptural-vase', 12),
  ('serving-bowl', 8),
  ('velvet-dining-chair', 2),
  ('vessel-collection', 3),
  ('winter-candle', 14),
  ('wool-cushion', 7),
  ('woven-lounge-chair', 1);

commit;

select p.id as product_id, p.name, p.price_minor, p.currency, p.sale_percent,
       s.stock as stock_remaining
from public.products p
join public.product_stock s on s.product_id = p.id
order by p.id;

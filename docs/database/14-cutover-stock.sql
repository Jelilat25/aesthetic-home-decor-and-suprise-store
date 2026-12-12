-- STEP 14 — cutover: separate project only. One transaction.
-- 1. Marks the four Step 13 test orders as Cancelled (they are never fulfilled).
-- 2. Sets stock to the CURRENT live shop numbers, read 2026-12-12 04:57 UTC.
--    If anyone orders on the current shop before you switch, get fresh numbers first.
begin;
do $$
declare n int;
begin
  update public.order_requests set order_status = 'Cancelled', updated_at = now()
   where request_id in ('10a90b05-727b-4574-a00a-42998631c806','f7d60117-c233-4133-a66d-564d6aecae69',
                        '9cfa48b7-558b-4484-a9b9-4a2f17d3a8e6','f79f98c4-ba4f-40ff-a8b0-a182753d5211');
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Expected 4 test orders, found %', n; end if;

  update public.product_stock s set stock = v.stock
    from (values ('arc-pendant',2),('brass-candleholder',1),('gift-box',4),('jute-floor-cushion',1),
                 ('linen-throw',3),('marble-tray',6),('oak-dining-table',1),('orb-table-lamp',0),
                 ('rattan-accent-chair',0),('sculptural-vase',12),('serving-bowl',7),('velvet-dining-chair',2),
                 ('vessel-collection',2),('winter-candle',13),('wool-cushion',7),('woven-lounge-chair',1)) v(product_id,stock)
   where s.product_id = v.product_id;
  get diagnostics n = row_count;
  if n <> 16 or (select count(*) from public.product_stock) <> 16 then
    raise exception 'Stock rows do not match the 16 products (updated %)', n;
  end if;
end $$;
commit;
select (select count(*) from public.order_requests where order_status='Cancelled') as test_orders_cancelled,
       (select sum(stock) from public.product_stock) as total_stock_should_be_62;

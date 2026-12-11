-- Visitors must only ever be able to READ the stock numbers.
-- Supabase gives new public tables wide rights to every role by default, so
-- the extra rights are taken back here and only SELECT is kept.
revoke all on public.product_stock from public, anon, authenticated;
grant select on public.product_stock to anon, authenticated;
grant all on public.product_stock to service_role;
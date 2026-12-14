-- SEPARATE PROJECT ONLY. Read-only: no stock, order or email setting is changed.
-- Run after replacing BREVO_API_KEY and redeploying place-order.
-- Copy the retry_body value for the order you want, then paste it into
-- retry-failed-order-email.html. If sign_in_required is true, that page also
-- needs the original customer's sign-in so the saved order fingerprint matches.
with selected as (
  select r.*
  from public.order_requests as r
  join public.order_emails as e on e.request_id = r.request_id
  where e.kind = 'order_confirmed'
    and e.status = 'failed'
    and e.attempts < 3
    and r.status = 'sent'
  order by e.updated_at desc
  limit 1
)
select
  reference,
  (account_user_id is not null) as sign_in_required,
  jsonb_pretty(jsonb_build_object(
    'request_id', request_id,
    'order', jsonb_build_object(
      'name', customer->>'name',
      'email', customer->>'email',
      'phone', customer->>'phone',
      'address', customer->>'address',
      'city', customer->>'city',
      'state', customer->>'state',
      'postalCode', customer->>'postalCode',
      'country', customer->>'country',
      'notes', customer->>'notes'
    ),
    'items', (
      select jsonb_agg(
        jsonb_build_object('product_id', item.product_id, 'quantity', item.quantity)
        order by item.product_id
      )
      from jsonb_to_recordset(items) as item(product_id text, quantity integer)
    )
  )) as retry_body
from selected;

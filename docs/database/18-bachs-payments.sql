-- STEP 18 — SEPARATE PROJECT ONLY. Run this ENTIRE file once, as one transaction.
-- Adds private Bachs payment attempts and signed-webhook processing.
-- Takes no stock, creates no payment and changes no existing order's status.
-- Orders remain unpaid until a verified collection.succeeded event arrives.
begin;
do $$ begin
 if to_regclass('public.order_requests') is null or to_regclass('public.order_emails') is null then
  raise exception 'Complete Steps 7, 11 and 15 first';
 end if;
 if not exists(select 1 from public.products where currency = 'NGN') then
  raise exception 'Complete Step 17 first';
 end if;
 if to_regclass('public.shop_payments') is not null then
  raise exception 'Step 18 already exists. Stop; do not delete it.';
 end if;
end $$;

-- Earlier request rows were allowed only Pending. Payment and delivery statuses
-- remain separate: a failed payment never cancels or ships the order.
do $$ declare c record;
begin
 for c in select conname from pg_constraint where conrelid = 'public.order_requests'::regclass
  and contype = 'c' and pg_get_constraintdef(oid) ilike '%payment_status%' loop
  execute format('alter table public.order_requests drop constraint %I', c.conname);
 end loop;
 alter table public.order_requests add constraint order_requests_payment_status_check
  check (payment_status in ('Pending','Paid','Failed','Refunded'));
end $$;

create table public.shop_payments (
 request_id uuid not null references public.order_requests(request_id) on delete cascade,
 attempt integer not null check(attempt > 0),
 provider text not null default 'bachs' check(provider = 'bachs'),
 gateway_reference text not null unique check(length(gateway_reference) <= 128),
 checkout_id text unique,
 checkout_url text,
 charge_id text,
 amount_minor bigint not null check(amount_minor > 0),
 currency text not null check(currency in ('USD','NGN')),
 status text not null default 'Pending' check(status in ('Pending','Paid','Failed','Refunded')),
 idempotency_key text not null unique check(length(idempotency_key) <= 128),
 expires_at timestamptz,
 verified_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(request_id, attempt),
 check(status <> 'Paid' or verified_at is not null)
);
grant all on public.shop_payments to service_role;
revoke all on public.shop_payments from public, anon, authenticated;
alter table public.shop_payments enable row level security;
create index shop_payments_checkout_idx on public.shop_payments(checkout_id) where checkout_id is not null;

-- Only the event ID and safe processing result are kept, never the raw payload
-- or card/bank details. Repeating an event cannot mark an order paid twice.
create table public.shop_payment_events (
 id text primary key check(id ~ '^evt_[A-Za-z0-9]+$' and length(id) <= 100),
 event_type text not null check(event_type in ('collection.succeeded','collection.failed')),
 checkout_id text,
 result text not null,
 event_created_at timestamptz,
 received_at timestamptz not null default now()
);
grant all on public.shop_payment_events to service_role;
revoke all on public.shop_payment_events from public, anon, authenticated;
alter table public.shop_payment_events enable row level security;

-- Validates private order access and starts (or resumes) one payment attempt.
-- The browser supplies no amount, currency, customer record or return address.
create function public.begin_shop_payment(
 p_request_id uuid, p_account_user_id uuid default null, p_tracking_hash text default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
 o public.order_requests%rowtype;
 p public.shop_payments%rowtype;
 v_attempt integer;
 v_allowed boolean;
 v_started boolean := false;
begin
 if p_request_id is null or (p_account_user_id is null and p_tracking_hash is null)
    or (p_tracking_hash is not null and p_tracking_hash !~ '^[a-f0-9]{64}$') then
  raise exception 'bad_payment_request';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('shop-payment:' || p_request_id::text,0));
 select * into o from public.order_requests where request_id = p_request_id for update;
 if not found then raise exception 'payment_access_denied'; end if;
 v_allowed := (p_account_user_id is not null and o.account_user_id = p_account_user_id)
  or (p_tracking_hash is not null and o.tracking_hash = p_tracking_hash);
 if not v_allowed then raise exception 'payment_access_denied'; end if;
 if o.status <> 'sent' then raise exception 'payment_unavailable'; end if;
 if o.contact_for_shipping or o.total_minor <= 0 or o.currency not in ('USD','NGN') then
  raise exception 'payment_unavailable';
 end if;
 select * into p from public.shop_payments where request_id = p_request_id order by attempt desc limit 1;
 if o.payment_status = 'Paid' then
  return (to_jsonb(o) - 'fingerprint') || jsonb_build_object(
   'payment_attempt',p.attempt,'gateway_reference',p.gateway_reference,'idempotency_key',p.idempotency_key,
   'checkout_id',p.checkout_id,'checkout_url',p.checkout_url,'expires_at',p.expires_at,'payment_started',false);
 end if;
 -- A live hosted page can be reused after a declined attempt. An expired or
 -- nearly expired page gets a new provider reference, never another stock hold.
 if p.request_id is not null and p.status in ('Pending','Failed')
    and p.checkout_url is not null and p.expires_at > now() + interval '2 minutes' then
  return (to_jsonb(o) - 'fingerprint') || jsonb_build_object(
   'payment_attempt',p.attempt,'gateway_reference',p.gateway_reference,'idempotency_key',p.idempotency_key,
   'checkout_id',p.checkout_id,'checkout_url',p.checkout_url,'expires_at',p.expires_at,'payment_started',false);
 end if;
 -- A lost provider response is retried with the SAME idempotency key and body.
 -- After Bachs' 24-hour idempotency window, require reconciliation instead of
 -- risking a second session for the same attempt.
 if p.request_id is not null and p.checkout_id is null then
  if p.created_at < now() - interval '24 hours' then raise exception 'payment_needs_review'; end if;
  v_attempt := p.attempt;
 else
  v_attempt := coalesce(p.attempt,0) + 1;
  insert into public.shop_payments(request_id,attempt,gateway_reference,amount_minor,currency,idempotency_key)
  values(o.request_id,v_attempt,
   case when v_attempt = 1 then o.reference else left(o.reference,110) || '-' || v_attempt end,
   o.total_minor,o.currency,'checkout-' || o.request_id::text || '-' || v_attempt)
  returning * into p;
  v_started := true;
 end if;
 return (to_jsonb(o) - 'fingerprint') || jsonb_build_object(
  'payment_attempt',v_attempt,'gateway_reference',p.gateway_reference,'idempotency_key',p.idempotency_key,
  'checkout_id',p.checkout_id,'checkout_url',p.checkout_url,'expires_at',p.expires_at,'payment_started',v_started);
end $$;
revoke all on function public.begin_shop_payment(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.begin_shop_payment(uuid,uuid,text) to service_role;

create function public.save_shop_payment_checkout(
 p_request_id uuid, p_attempt integer, p_checkout_id text, p_checkout_url text, p_expires_at timestamptz
) returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
 if p_checkout_id is null or p_checkout_id !~ '^chk_[A-Za-z0-9]+$'
    or p_checkout_url is null or p_checkout_url !~ '^https://checkout\.bachs\.io/'
    or p_expires_at is null or p_expires_at <= now() then raise exception 'bad_checkout_response'; end if;
 update public.shop_payments set checkout_id=p_checkout_id,checkout_url=p_checkout_url,
  expires_at=p_expires_at,updated_at=now()
 where request_id=p_request_id and attempt=p_attempt and checkout_id is null and status in ('Pending','Failed');
 if not found then raise exception 'payment_save_conflict'; end if;
end $$;
revoke all on function public.save_shop_payment_checkout(uuid,integer,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.save_shop_payment_checkout(uuid,integer,text,text,timestamptz) to service_role;

-- Records a verified webhook and atomically updates payment + order. Amount,
-- currency and the shop's own reference must match the saved server quote.
create function public.record_shop_payment_event(
 p_event_id text, p_event_type text, p_event_created_at timestamptz,
 p_checkout_id text, p_reference text, p_charge_id text,
 p_gateway_status text, p_amount_minor bigint, p_currency text
) returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
 e public.shop_payment_events%rowtype;
 p public.shop_payments%rowtype;
 o public.order_requests%rowtype;
 v_result text;
begin
 if p_event_id is null or p_event_id !~ '^evt_[A-Za-z0-9]+$'
    or p_event_type not in ('collection.succeeded','collection.failed') then raise exception 'bad_payment_event'; end if;
 insert into public.shop_payment_events(id,event_type,checkout_id,result,event_created_at)
 values(p_event_id,p_event_type,p_checkout_id,'processing',p_event_created_at)
 on conflict(id) do nothing returning * into e;
 if e.id is null then
  select ord.* into o from public.order_requests ord join public.shop_payments pay on pay.request_id=ord.request_id
   where pay.checkout_id=p_checkout_id;
  return case when o.request_id is null then '{"result":"duplicate"}'::jsonb
   else (to_jsonb(o)-'fingerprint') || '{"result":"duplicate"}'::jsonb end;
 end if;
 select * into p from public.shop_payments where checkout_id=p_checkout_id for update;
 if p.request_id is null then v_result := 'unmatched';
 elsif p.gateway_reference is distinct from p_reference or p.amount_minor is distinct from p_amount_minor
    or p.currency is distinct from p_currency then v_result := 'mismatch';
 else
  select * into o from public.order_requests where request_id=p.request_id for update;
  if p_event_type = 'collection.succeeded' then
   if p_gateway_status <> 'SUCCEEDED' then v_result := 'ignored';
   elsif o.payment_status = 'Refunded' then v_result := 'needs_review';
   else
    update public.shop_payments set status='Paid',charge_id=p_charge_id,
     verified_at=coalesce(verified_at,now()),updated_at=now() where request_id=p.request_id and attempt=p.attempt;
    update public.order_requests set payment_status='Paid',
     order_status=case when order_status='Awaiting Payment' then 'Processing' else order_status end,
     updated_at=now() where request_id=o.request_id returning * into o;
    v_result := 'paid';
   end if;
  else
   -- A declined card is not final and never cancels the order. The same Bachs
   -- checkout remains open so the customer can try another payment method.
   if o.payment_status <> 'Paid' then
    update public.shop_payments set status='Failed',charge_id=p_charge_id,updated_at=now()
     where request_id=p.request_id and attempt=p.attempt;
    update public.order_requests set payment_status='Failed',updated_at=now()
     where request_id=o.request_id returning * into o;
   end if;
   v_result := 'failed';
  end if;
 end if;
 update public.shop_payment_events set result=v_result where id=p_event_id;
 if o.request_id is null then return jsonb_build_object('result',v_result); end if;
 return (to_jsonb(o)-'fingerprint') || jsonb_build_object('result',v_result);
end $$;
revoke all on function public.record_shop_payment_event(text,text,timestamptz,text,text,text,text,bigint,text) from public, anon, authenticated;
grant execute on function public.record_shop_payment_event(text,text,timestamptz,text,text,text,text,bigint,text) to service_role;
commit;

-- Expect every check to be true.
select
 (select bool_and(rowsecurity) from pg_tables where schemaname='public' and tablename in ('shop_payments','shop_payment_events')) as privacy_ok,
 not has_table_privilege('anon','public.shop_payments','select,insert,update,delete')
 and not has_table_privilege('authenticated','public.shop_payment_events','select,insert,update,delete') as browser_tables_blocked_ok,
 not has_function_privilege('anon','public.begin_shop_payment(uuid,uuid,text)','execute')
 and not has_function_privilege('authenticated','public.save_shop_payment_checkout(uuid,integer,text,text,timestamptz)','execute')
 and not has_function_privilege('anon','public.record_shop_payment_event(text,text,timestamptz,text,text,text,text,bigint,text)','execute') as browser_operations_blocked_ok,
 has_function_privilege('service_role','public.begin_shop_payment(uuid,uuid,text)','execute')
 and has_function_privilege('service_role','public.record_shop_payment_event(text,text,timestamptz,text,text,text,text,bigint,text)','execute') as server_operations_ok;

-- STEP 15 — SEPARATE PROJECT ONLY. Run this ENTIRE file once, as one transaction.
-- Adds (a) limits on how many orders one visitor / one email can send, and
-- (b) a private log so each customer email is sent at most once per order.
-- Takes no stock, sends no email, changes no existing order.
begin;
do $$ begin
 if to_regclass('public.external_shop_customers') is null then raise exception 'Complete Step 11 first'; end if;
 if to_regclass('public.order_attempts') is not null then raise exception 'Step 15 already exists. Stop; do not delete it.'; end if;
end $$;

-- OWNER-EDITABLE LIMITS (one row). Change later with, for example:
--   update public.shop_order_limits set per_email_hour = 3;
create table public.shop_order_limits (
 id boolean primary key default true check(id),
 per_visitor_10_minutes integer not null default 8 check(per_visitor_10_minutes > 0),
 per_visitor_day integer not null default 30 check(per_visitor_day > 0),
 per_email_hour integer not null default 5 check(per_email_hour > 0),
 whole_shop_hour integer not null default 60 check(whole_shop_hour > 0)
);
insert into public.shop_order_limits default values;
grant all on public.shop_order_limits to service_role;
revoke all on public.shop_order_limits from public, anon, authenticated;
alter table public.shop_order_limits enable row level security;

-- One row per new order attempt. The visitor is stored only as a keyed hash.
create table public.order_attempts (
 request_id uuid primary key,
 source_hash text not null check(source_hash ~ '^[a-f0-9]{64}$'),
 email text not null check(email = lower(trim(email)) and length(email) <= 254),
 created_at timestamptz not null default now()
);
grant all on public.order_attempts to service_role;
revoke all on public.order_attempts from public, anon, authenticated;
alter table public.order_attempts enable row level security;
create index order_attempts_source_idx on public.order_attempts(source_hash, created_at);
create index order_attempts_email_idx on public.order_attempts(email, created_at);
create index order_attempts_created_idx on public.order_attempts(created_at);

-- Returns 'ok', or which limit refused: 'visitor', 'email' or 'shop'.
-- A repeat of an already-counted request ID is always 'ok' and never counted twice.
create function public.register_order_attempt(p_request_id uuid, p_source_hash text, p_email text)
returns text language plpgsql security definer set search_path = pg_catalog as $$
declare l public.shop_order_limits%rowtype; v_email text := lower(trim(p_email));
begin
 if p_request_id is null or p_source_hash is null or p_source_hash !~ '^[a-f0-9]{64}$'
    or v_email is null or v_email = '' or length(v_email) > 254 then raise exception 'bad_attempt'; end if;
 perform pg_advisory_xact_lock(hashtextextended('shop-order-attempt-gate', 0));
 if exists(select 1 from public.order_attempts where request_id = p_request_id) then return 'ok'; end if;
 delete from public.order_attempts where created_at < now() - interval '2 days';
 select * into l from public.shop_order_limits;
 if (select count(*) from public.order_attempts where source_hash = p_source_hash and created_at > now() - interval '10 minutes') >= l.per_visitor_10_minutes
    or (select count(*) from public.order_attempts where source_hash = p_source_hash and created_at > now() - interval '1 day') >= l.per_visitor_day then return 'visitor'; end if;
 if (select count(*) from public.order_attempts where email = v_email and created_at > now() - interval '1 hour') >= l.per_email_hour then return 'email'; end if;
 if (select count(*) from public.order_attempts where created_at > now() - interval '1 hour') >= l.whole_shop_hour then return 'shop'; end if;
 insert into public.order_attempts(request_id, source_hash, email) values(p_request_id, p_source_hash, v_email);
 return 'ok';
end $$;
revoke all on function public.register_order_attempt(uuid,text,text) from public, anon, authenticated;
grant execute on function public.register_order_attempt(uuid,text,text) to service_role;

-- Customer email log: one row per order and kind of email.
create table public.order_emails (
 request_id uuid not null references public.order_requests(request_id) on delete cascade,
 kind text not null check(kind in ('order_confirmed','payment_confirmed','order_shipped','order_delivered','review_request')),
 status text not null check(status in ('sending','sent','failed','uncertain')),
 attempts integer not null default 1,
 provider_message_id text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(request_id, kind)
);
grant all on public.order_emails to service_role;
revoke all on public.order_emails from public, anon, authenticated;
alter table public.order_emails enable row level security;

-- True only for the single caller allowed to send now. A clearly rejected
-- email may be tried again (three attempts at most); an uncertain one never is.
create function public.claim_order_email(p_request_id uuid, p_kind text)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare v_claimed boolean;
begin
 insert into public.order_emails(request_id, kind, status) values(p_request_id, p_kind, 'sending')
 on conflict(request_id, kind) do update set status = 'sending', attempts = public.order_emails.attempts + 1, updated_at = now()
  where public.order_emails.status = 'failed' and public.order_emails.attempts < 3
 returning true into v_claimed;
 return coalesce(v_claimed, false);
end $$;
revoke all on function public.claim_order_email(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_order_email(uuid,text) to service_role;

create function public.finish_order_email(p_request_id uuid, p_kind text, p_status text, p_message_id text default null)
returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
 if p_status is null or p_status not in ('sent','failed','uncertain') then raise exception 'bad_status'; end if;
 update public.order_emails set status = p_status, provider_message_id = left(p_message_id, 200), updated_at = now()
  where request_id = p_request_id and kind = p_kind and status = 'sending';
end $$;
revoke all on function public.finish_order_email(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.finish_order_email(uuid,text,text,text) to service_role;
commit;

select
 (select bool_and(rowsecurity) from pg_tables where schemaname='public' and tablename in ('order_attempts','order_emails','shop_order_limits')) as privacy_ok,
 not has_table_privilege('anon','public.order_attempts','select,insert,update,delete')
  and not has_table_privilege('authenticated','public.order_emails','select,insert,update,delete')
  and not has_table_privilege('anon','public.shop_order_limits','select,insert,update,delete') as browser_access_blocked_ok,
 not has_function_privilege('anon','public.register_order_attempt(uuid,text,text)','execute')
  and not has_function_privilege('authenticated','public.claim_order_email(uuid,text)','execute')
  and not has_function_privilege('anon','public.finish_order_email(uuid,text,text,text)','execute') as browser_operations_blocked_ok,
 has_function_privilege('service_role','public.register_order_attempt(uuid,text,text)','execute')
  and has_function_privilege('service_role','public.claim_order_email(uuid,text)','execute') as server_operations_ok;

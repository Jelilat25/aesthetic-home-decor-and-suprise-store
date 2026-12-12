CREATE TABLE public.shop_customers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 email text NOT NULL UNIQUE CHECK (email = lower(trim(email))),
 display_name text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.shop_customers TO service_role;
REVOKE ALL ON public.shop_customers FROM anon, authenticated;
ALTER TABLE public.shop_customers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.shop_order_tracking (
 id uuid PRIMARY KEY,
 reference text NOT NULL UNIQUE,
 customer_id uuid NOT NULL REFERENCES public.shop_customers(id),
 account_user_id uuid,
 fingerprint text NOT NULL,
 tracking_hash text NOT NULL,
 snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
 stock_lines jsonb NOT NULL CHECK (jsonb_typeof(stock_lines) = 'array'),
 request_status text NOT NULL DEFAULT 'sending' CHECK (request_status IN ('sending','sent','failed','uncertain')),
 order_status text NOT NULL DEFAULT 'Awaiting Payment' CHECK (order_status IN ('Awaiting Payment','Processing','Shipped','Delivered','Received','Cancelled')),
 payment_status text NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending','Paid','Failed','Refunded')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.shop_order_tracking TO service_role;
REVOKE ALL ON public.shop_order_tracking FROM anon, authenticated;
ALTER TABLE public.shop_order_tracking ENABLE ROW LEVEL SECURITY;
CREATE INDEX shop_tracking_account_created_idx ON public.shop_order_tracking(account_user_id, created_at DESC);
CREATE INDEX shop_tracking_customer_idx ON public.shop_order_tracking(customer_id);

CREATE FUNCTION public.reserve_shop_tracking(p_id uuid, p_reference text, p_fingerprint text, p_tracking_hash text, p_snapshot jsonb, p_lines jsonb, p_account_user_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.shop_order_tracking%ROWTYPE; cid uuid; email_value text;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 SELECT * INTO r FROM public.shop_order_tracking WHERE id=p_id FOR UPDATE;
 IF FOUND THEN
  IF r.fingerprint <> p_fingerprint THEN RAISE EXCEPTION 'request_conflict'; END IF;
  RETURN jsonb_build_object('claimed',false,'reference',r.reference,'status',r.request_status);
 END IF;
 email_value := lower(trim(p_snapshot->>'email'));
 IF email_value IS NULL OR email_value='' THEN RAISE EXCEPTION 'email_required'; END IF;
 INSERT INTO public.shop_customers(email,display_name) VALUES(email_value,coalesce(p_snapshot->>'name',''))
 ON CONFLICT(email) DO UPDATE SET email=excluded.email RETURNING id INTO cid;
 PERFORM public.adjust_stock(p_lines,true);
 INSERT INTO public.shop_order_tracking(id,reference,customer_id,account_user_id,fingerprint,tracking_hash,snapshot,stock_lines)
 VALUES(p_id,p_reference,cid,p_account_user_id,p_fingerprint,p_tracking_hash,p_snapshot,p_lines);
 RETURN jsonb_build_object('claimed',true,'reference',p_reference,'status','sending');
END $$;
REVOKE ALL ON FUNCTION public.reserve_shop_tracking(uuid,text,text,text,jsonb,jsonb,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_shop_tracking(uuid,text,text,text,jsonb,jsonb,uuid) TO service_role;

CREATE FUNCTION public.finish_shop_tracking(p_id uuid, p_outcome text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.shop_order_tracking%ROWTYPE;
BEGIN
 IF p_outcome NOT IN ('sent','failed','uncertain') THEN RAISE EXCEPTION 'invalid_outcome'; END IF;
 SELECT * INTO r FROM public.shop_order_tracking WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'request_missing'; END IF;
 IF r.request_status<>'sending' THEN RETURN; END IF;
 IF p_outcome='failed' THEN PERFORM public.adjust_stock(r.stock_lines,false); END IF;
 UPDATE public.shop_order_tracking SET request_status=p_outcome,updated_at=now() WHERE id=p_id;
END $$;
REVOKE ALL ON FUNCTION public.finish_shop_tracking(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_shop_tracking(uuid,text) TO service_role;

CREATE FUNCTION public.claim_shop_guest_orders(p_user_id uuid, p_email text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 UPDATE public.shop_order_tracking o SET account_user_id=p_user_id,updated_at=now()
 FROM public.shop_customers c WHERE o.customer_id=c.id AND c.email=lower(trim(p_email))
 AND o.account_user_id IS NULL AND o.request_status IN ('sent','uncertain','sending');
$$;
REVOKE ALL ON FUNCTION public.claim_shop_guest_orders(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_shop_guest_orders(uuid,text) TO service_role;
"""Disposable LOCAL Step 18 tests; never connects to a real shop or Bachs."""
import json
import unittest
from pathlib import Path
import foundation_database_test as foundation
ROOT=Path(__file__).resolve().parents[2]
ID="44444444-4444-4444-8444-444444444444"
HASH="b"*64

class BachsPaymentsDatabaseTests(unittest.TestCase):
    setUpClass=classmethod(foundation.FoundationDatabaseTests.setUpClass.__func__)
    cleanup=classmethod(foundation.FoundationDatabaseTests.cleanup.__func__)
    sql=classmethod(foundation.FoundationDatabaseTests.sql.__func__)

    def setUp(self):
        self.db="bachs_payments"
        self.sql(f"create database {self.db}")
        self.sql("""create schema auth; create table auth.users(id uuid primary key);
        create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
        grant usage on schema auth to anon,authenticated,service_role;
        grant execute on function auth.uid() to anon,authenticated,service_role;""",database=self.db)
        for name in ("01-foundation.sql","04-copy-catalogue-and-stock.sql","05-protected-stock-function.sql","07-order-request-processing.sql","11-shop-tracking.sql","15-order-protection-and-emails.sql","17-naira-prices.sql","18-bachs-payments.sql","19-bachs-sandbox-page.sql"):
            self.sql((ROOT/"docs/database"/name).read_text(),database=self.db)

    def tearDown(self): self.sql(f"drop database {self.db}")

    def reserve(self,id=ID,contact=False,status="sent"):
        customer=json.dumps({"name":"Fictional Customer","email":"guest@example.invalid","address":"Fictional address"})
        items=json.dumps([{"product_id":"orb-table-lamp","quantity":1}])
        shipping=json.dumps({"contact":contact,"base_minor":1000,"free_over_minor":50000,"extras":{}})
        result=json.loads(self.sql(f"select reserve_tracked_order_request('{id}','{'a'*64}','{items}','{customer}','{shipping}','{HASH}',null)",database=self.db))
        self.sql(f"select finish_order_request('{id}','{status}')",database=self.db,role="service_role")
        return result

    def begin(self,id=ID,role="service_role",fails=False):
        return self.sql(f"select begin_shop_payment('{id}',null,'{HASH}')",database=self.db,role=role,fails=fails)

    def save(self,checkout="chk_Test",attempt=1):
        self.sql(f"select save_shop_payment_checkout('{ID}',{attempt},'{checkout}','https://checkout.bachs.io/c/{checkout}',now()+interval '1 hour')",database=self.db,role="service_role")

    def event(self,event_id="evt_Test",kind="collection.succeeded",status="SUCCEEDED",amount=None,currency="NGN",reference=None,checkout="chk_Test"):
        payment=json.loads(self.begin())
        reference=reference or payment["gateway_reference"]
        amount=payment["total_minor"] if amount is None else amount
        return self.sql(f"select record_shop_payment_event('{event_id}','{kind}',now(),'{checkout}','{reference}','ch_Test','{status}',{amount},'{currency}')",database=self.db,role="service_role")

    def test_server_quote_has_saved_naira_total_and_no_stock_change(self):
        reserved=self.reserve(); payment=json.loads(self.begin())
        self.assertEqual(payment["total_minor"],reserved["total_minor"])
        self.assertEqual((payment["currency"],payment["payment_attempt"],payment["payment_started"]),("NGN",1,True))
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"3")
        self.assertEqual(self.sql("select amount_minor,currency from shop_payments",database=self.db),f"{reserved['total_minor']}|NGN")

    def test_exact_signed_success_marks_paid_and_processing_once(self):
        self.reserve(); self.begin(); self.save()
        first=json.loads(self.event()); second=json.loads(self.event())
        self.assertEqual(first["result"],"paid"); self.assertEqual(second["result"],"duplicate")
        self.assertEqual(self.sql("select payment_status,order_status from order_requests",database=self.db),"Paid|Processing")
        self.assertEqual(self.sql("select status,verified_at is not null from shop_payments",database=self.db),"Paid|t")
        self.assertEqual(self.sql("select count(*) from shop_payment_events",database=self.db),"1")

    def test_wrong_amount_currency_or_reference_never_marks_paid(self):
        for n,(amount,currency,reference) in enumerate(((1,"NGN",None),(None,"USD",None),(None,"NGN","OTHER"))):
            self.reserve(); self.begin(); self.save()
            result=json.loads(self.event(event_id=f"evt_Bad{n}",amount=amount,currency=currency,reference=reference))
            self.assertEqual(result["result"],"mismatch")
            self.assertEqual(self.sql("select payment_status,order_status from order_requests",database=self.db),"Pending|Awaiting Payment")
            self.sql("delete from shop_payment_events; delete from shop_payments; delete from order_requests",database=self.db)
            self.sql("update product_stock set stock=4 where product_id='orb-table-lamp'",database=self.db)

    def test_decline_keeps_order_open_and_same_page_can_later_succeed(self):
        self.reserve(); first=json.loads(self.begin()); self.save()
        failed=json.loads(self.event(kind="collection.failed",status="FAILED"))
        self.assertEqual(failed["result"],"failed")
        self.assertEqual(self.sql("select payment_status,order_status from order_requests",database=self.db),"Failed|Awaiting Payment")
        resumed=json.loads(self.begin())
        self.assertEqual((resumed["payment_attempt"],resumed["checkout_id"],resumed["payment_started"]),(1,"chk_Test",False))
        paid=json.loads(self.event(event_id="evt_Success"))
        self.assertEqual(paid["payment_status"],"Paid"); self.assertEqual(paid["order_status"],"Processing")

    def test_expired_page_gets_new_attempt_without_another_stock_hold(self):
        self.reserve(); self.begin(); self.save()
        self.sql("update shop_payments set expires_at=now()-interval '1 minute'",database=self.db)
        second=json.loads(self.begin())
        self.assertEqual((second["payment_attempt"],second["payment_started"]),(2,True))
        self.assertNotEqual(second["gateway_reference"],json.loads(self.sql("select to_jsonb(t) from (select reference as gateway_reference from order_requests)t",database=self.db))["gateway_reference"])
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"3")

    def test_private_access_and_contact_shipping_are_enforced(self):
        self.reserve()
        self.assertIn("payment_access_denied",self.sql(f"select begin_shop_payment('{ID}',null,'{'c'*64}')",database=self.db,fails=True))
        self.assertIn("bad_payment_request",self.sql(f"select begin_shop_payment('{ID}',null,null)",database=self.db,fails=True))
        contact="55555555-5555-4555-8555-555555555555"; self.reserve(id=contact,contact=True)
        self.assertIn("payment_unavailable",self.begin(id=contact,fails=True))

    def test_unaccepted_or_uncertain_order_cannot_be_paid(self):
        self.reserve(status="uncertain")
        self.assertIn("payment_unavailable",self.begin(fails=True))

    def test_browser_roles_cannot_read_or_write_payments(self):
        self.reserve(); self.begin()
        for role in ("anon","authenticated"):
            for table in ("shop_payments","shop_payment_events"):
                self.assertIn("permission denied",self.sql(f"select * from {table}",database=self.db,role=role,fails=True))
            self.assertIn("permission denied",self.begin(role=role,fails=True))
            self.assertIn("permission denied",self.sql(f"update order_requests set payment_status='Paid'",database=self.db,role=role,fails=True))

    def test_sandbox_page_saved_and_lookalike_address_refused(self):
        self.reserve(); self.begin()
        bad="select save_shop_payment_checkout('%s',1,'chk_Test','https://sandbox-checkout.bachs.io.evil.invalid/c/x',now()+interval '1 hour')" % ID
        self.assertIn("bad_checkout_response",self.sql(bad,database=self.db,role="service_role",fails=True))
        self.sql("select save_shop_payment_checkout('%s',1,'chk_Test','https://sandbox-checkout.bachs.io/c/chk_Test',now()+interval '1 hour')" % ID,database=self.db,role="service_role")
        payment=json.loads(self.begin())
        self.assertEqual((payment["checkout_url"],payment["payment_started"]),("https://sandbox-checkout.bachs.io/c/chk_Test",False))

    def test_reinstall_refuses_and_preserves_records(self):
        self.reserve(); self.begin()
        self.assertIn("Step 18 already exists",self.sql((ROOT/"docs/database/18-bachs-payments.sql").read_text(),database=self.db,fails=True))
        self.assertEqual(self.sql("select count(*) from shop_payments",database=self.db),"1")

if __name__=="__main__": unittest.main()

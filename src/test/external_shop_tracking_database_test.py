"""Disposable LOCAL tests only; no destination writes, accounts or emails."""
import json
import os
import subprocess
import unittest
from pathlib import Path
import foundation_database_test as foundation
ROOT=Path(__file__).resolve().parents[2]
ID="44444444-4444-4444-8444-444444444444"
USER="11111111-1111-4111-8111-111111111111"

class ExternalShopTrackingTests(unittest.TestCase):
    setUpClass=classmethod(foundation.FoundationDatabaseTests.setUpClass.__func__)
    cleanup=classmethod(foundation.FoundationDatabaseTests.cleanup.__func__)
    sql=classmethod(foundation.FoundationDatabaseTests.sql.__func__)

    def setUp(self):
        self.db="external_tracking"
        self.sql(f"create database {self.db}")
        self.sql("""create schema auth; create table auth.users(id uuid primary key);
        create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
        grant usage on schema auth to anon,authenticated,service_role;
        grant execute on function auth.uid() to anon,authenticated,service_role;""",database=self.db)
        for name in ("01-foundation.sql","04-copy-catalogue-and-stock.sql","05-protected-stock-function.sql","07-order-request-processing.sql","11-shop-tracking.sql","15-order-protection-and-emails.sql"):
            self.sql((ROOT/"docs/database"/name).read_text(),database=self.db)

    def tearDown(self):
        self.sql(f"drop database {self.db}")

    def reserve(self,id=ID,email="guest@example.invalid",user=None,fingerprint="a"*64,quantity=1,fails=False,role="service_role"):
        customer=json.dumps({"name":"Fictional Customer","email":email,"address":"Fictional address"})
        items=json.dumps([{"product_id":"orb-table-lamp","quantity":quantity,"starting_stock":999}])
        shipping=json.dumps({"contact":False,"base_minor":1000,"free_over_minor":50000,"extras":{}})
        owner=f"'{user}'::uuid" if user else "null"
        return self.sql(f"select reserve_tracked_order_request('{id}','{fingerprint}','{items}','{customer}','{shipping}','{'b'*64}',{owner})",database=self.db,role=role,fails=fails)

    def test_guest_has_automatic_customer_and_trusted_price(self):
        result=json.loads(self.reserve())
        self.assertEqual(result["total_minor"],24600)
        self.assertEqual(self.sql("select email from external_shop_customers",database=self.db),"guest@example.invalid")
        self.assertEqual(self.sql("select account_user_id is null,order_status,payment_status from order_requests",database=self.db),"t|Awaiting Payment|Pending")

    def test_identical_retry_preserves_reference_and_one_deduction(self):
        first=json.loads(self.reserve()); second=json.loads(self.reserve())
        self.assertEqual(first["reference"],second["reference"])
        self.assertFalse(second["claimed"])
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"3")

    def test_failure_restores_exactly_once(self):
        self.reserve()
        for _ in range(2): self.sql(f"select finish_order_request('{ID}','failed')",database=self.db,role="service_role")
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"4")

    def test_uncertain_delivery_retains_reservation(self):
        self.reserve(); self.sql(f"select finish_order_request('{ID}','uncertain')",database=self.db,role="service_role")
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"3")

    def test_sold_out_rolls_back_everything(self):
        self.assertIn("not_available",self.reserve(quantity=5,fails=True))
        self.assertEqual(self.sql("select count(*) from external_shop_customers",database=self.db),"0")
        self.assertEqual(self.sql("select count(*) from order_requests",database=self.db),"0")

    def test_changed_retry_cannot_reassign_or_deduct(self):
        self.reserve(user=USER)
        self.assertIn("request_conflict",self.reserve(fingerprint="c"*64,fails=True))
        self.assertEqual(self.sql("select account_user_id from order_requests",database=self.db),USER)
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"3")

    def test_claim_is_email_scoped_and_preserves_existing_ownership(self):
        self.reserve(user=USER)
        other="55555555-5555-4555-8555-555555555555"
        self.reserve(id=other,email="other@example.invalid")
        self.sql("select claim_external_guest_orders('22222222-2222-4222-8222-222222222222','guest@example.invalid')",database=self.db,role="service_role")
        self.assertEqual(self.sql(f"select account_user_id from order_requests where request_id='{ID}'",database=self.db),USER)
        self.assertEqual(self.sql(f"select account_user_id is null from order_requests where request_id='{other}'",database=self.db),"t")

    def test_browser_roles_cannot_read_or_run_private_operations(self):
        for role in ("anon","authenticated"):
            for table in ("external_shop_customers","order_requests"):
                self.assertIn("permission denied",self.sql(f"select * from {table}",database=self.db,role=role,fails=True))
            self.assertIn("permission denied",self.reserve(role=role,fails=True))
            self.assertIn("permission denied",self.sql(f"select claim_external_guest_orders('{USER}','guest@example.invalid')",database=self.db,role=role,fails=True))

    def test_reinstall_refuses_and_preserves_stock(self):
        self.reserve()
        self.assertIn("Step 11 already exists",self.sql((ROOT/"docs/database/11-shop-tracking.sql").read_text(),database=self.db,fails=True))
        self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=self.db),"3")

    def attempt(self,n,source="a"*64,email="guest@example.invalid",role="service_role",fails=False):
        return self.sql(f"select register_order_attempt('00000000-0000-4000-8000-{n:012d}','{source}','{email}')",database=self.db,role=role,fails=fails)

    def test_visitor_limit_refuses_the_ninth_order_and_repeats_are_free(self):
        for n in range(8): self.assertEqual(self.attempt(n,email=f"c{n}@example.invalid"),"ok")
        self.assertEqual(self.attempt(8,email="c8@example.invalid"),"visitor")
        self.assertEqual(self.attempt(3,email="c3@example.invalid"),"ok")
        self.assertEqual(self.attempt(9,source="c"*64,email="c9@example.invalid"),"ok")
        self.assertEqual(self.sql("select count(*) from order_attempts",database=self.db),"9")

    def test_email_limit_refuses_the_sixth_order_from_any_visitor(self):
        for n in range(5): self.assertEqual(self.attempt(n,source=f"{n:064x}"),"ok")
        self.assertEqual(self.attempt(5,source="f"*64),"email")
        self.assertEqual(self.attempt(6,source="f"*64,email=" Other@Example.invalid "),"ok")

    def test_owner_can_change_limits_and_whole_shop_cap_applies(self):
        self.sql("update shop_order_limits set whole_shop_hour=2",database=self.db)
        self.assertEqual(self.attempt(1,source="1"*64,email="a@example.invalid"),"ok")
        self.assertEqual(self.attempt(2,source="2"*64,email="b@example.invalid"),"ok")
        self.assertEqual(self.attempt(3,source="3"*64,email="c@example.invalid"),"shop")

    def test_old_attempts_stop_counting(self):
        for n in range(8): self.attempt(n,email=f"c{n}@example.invalid")
        self.sql("update order_attempts set created_at=now()-interval '11 minutes'",database=self.db)
        self.assertEqual(self.attempt(20,email="later@example.invalid"),"ok")

    def test_customer_email_is_claimed_once_and_retried_only_after_clear_rejection(self):
        self.reserve()
        claim=lambda: self.sql(f"select claim_order_email('{ID}','order_confirmed')",database=self.db,role="service_role")
        finish=lambda status: self.sql(f"select finish_order_email('{ID}','order_confirmed','{status}','m1')",database=self.db,role="service_role")
        self.assertEqual(claim(),"t"); self.assertEqual(claim(),"f")
        finish("failed"); self.assertEqual(claim(),"t")
        finish("failed"); self.assertEqual(claim(),"t")
        finish("failed"); self.assertEqual(claim(),"f")
        self.sql("update order_emails set status='sending',attempts=1",database=self.db)
        finish("uncertain"); self.assertEqual(claim(),"f")
        self.sql("update order_emails set status='sending'",database=self.db)
        finish("sent"); self.assertEqual(claim(),"f")
        self.assertEqual(self.sql("select status,provider_message_id from order_emails",database=self.db),"sent|m1")

    def test_browser_roles_cannot_touch_limits_or_email_log(self):
        self.reserve()
        for role in ("anon","authenticated"):
            for table in ("order_attempts","order_emails","shop_order_limits"):
                self.assertIn("permission denied",self.sql(f"select * from {table}",database=self.db,role=role,fails=True))
            self.assertIn("permission denied",self.attempt(1,role=role,fails=True))
            self.assertIn("permission denied",self.sql(f"select claim_order_email('{ID}','order_confirmed')",database=self.db,role=role,fails=True))
            self.assertIn("permission denied",self.sql(f"select finish_order_email('{ID}','order_confirmed','sent')",database=self.db,role=role,fails=True))

    def test_step_15_reinstall_refuses(self):
        self.assertIn("Step 15 already exists",self.sql((ROOT/"docs/database/15-order-protection-and-emails.sql").read_text(),database=self.db,fails=True))

    def test_complete_editor_bundles_with_real_local_database(self):
        self.sql((ROOT/"docs/database/17-naira-prices.sql").read_text(),database=self.db)
        subprocess.run(["bun","scripts/prepare-external-shop.ts"],cwd=ROOT,check=True,capture_output=True,text=True)
        environment=os.environ.copy()
        environment.update(TEST_SOCKET=str(self.folder),TEST_PORT=self.sql("show port",database=self.db),SUPABASE_URL="http://127.0.0.1:1",SUPABASE_SERVICE_ROLE_KEY="fictional-local-key")
        environment.pop("SHOP_ORDERS_ENABLED",None); environment.pop("BREVO_API_KEY",None)
        result=subprocess.run(["deno","test","--no-check","--allow-run=psql",
          "--allow-read=/tmp/external-shop","--allow-env=TEST_SOCKET,TEST_PORT,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,SHOP_ORDERS_ENABLED,BREVO_API_KEY",
          str(ROOT/"docs/database/tests/external-shop.integration.ts")],env=environment,capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stdout+result.stderr)

if __name__=="__main__": unittest.main()
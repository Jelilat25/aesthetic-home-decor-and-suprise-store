"""LOCAL disposable database tests only. No live stock, accounts or emails."""
import json
import unittest
from pathlib import Path
import foundation_database_test as foundation

ROOT = Path(__file__).resolve().parents[2]
ID = "44444444-4444-4444-8444-444444444444"
USER = "11111111-1111-4111-8111-111111111111"

class ShopTrackingDatabaseTests(unittest.TestCase):
    setUpClass = classmethod(foundation.FoundationDatabaseTests.setUpClass.__func__)
    cleanup = classmethod(foundation.FoundationDatabaseTests.cleanup.__func__)
    sql = classmethod(foundation.FoundationDatabaseTests.sql.__func__)

    def setUp(self):
        self.db = "cloud_tracking_test"
        self.sql(f"create database {self.db}")
        self.sql("""
          grant usage on schema public to anon, authenticated, service_role;
          create table public.product_stock(product_id text primary key, stock integer not null check(stock>=0));
          create function public.adjust_stock(p_items jsonb,p_take boolean) returns void
          language plpgsql security definer set search_path=public as $$
          declare line jsonb; qty integer; available integer;
          begin
            for line in select value from jsonb_array_elements(p_items) loop
              qty := (line->>'quantity')::integer;
              select stock into available from product_stock where product_id=line->>'product_id' for update;
              if available is null or (p_take and available<qty) then raise exception 'not_available'; end if;
              update product_stock set stock=stock+case when p_take then -qty else qty end where product_id=line->>'product_id';
            end loop;
          end $$;
          revoke all on function public.adjust_stock(jsonb,boolean) from public, anon, authenticated;
          grant execute on function public.adjust_stock(jsonb,boolean) to service_role;
          insert into product_stock values('fictional-lamp',4),('fictional-sold-out',0);
        """, database=self.db)
        self.sql((ROOT/'drizzle/migrations/0002_save_shop_order_tracking.sql').read_text(),database=self.db)

    def tearDown(self):
        self.sql(f"drop database {self.db}")

    def reserve(self, id=ID, email="guest@example.invalid", user=None, fingerprint="same", lines=None, fails=False, role="service_role"):
        snapshot=json.dumps({"name":"Fictional Customer","email":email,"total":"$246","items":"Fictional lamp x 1"})
        stock=json.dumps(lines or [{"product_id":"fictional-lamp","quantity":1,"starting_stock":4}])
        owner=f"'{user}'::uuid" if user else "null"
        return self.sql(f"select reserve_shop_tracking('{id}','TEST-{id}','{fingerprint}','{'a'*64}','{snapshot}'::jsonb,'{stock}'::jsonb,{owner})",database=self.db,role=role,fails=fails)

    def test_guest_record_is_automatic_and_default_statuses_are_separate(self):
        self.reserve()
        self.assertEqual(self.sql("select c.email,o.account_user_id is null,o.order_status,o.payment_status from shop_order_tracking o join shop_customers c on c.id=o.customer_id",database=self.db),"guest@example.invalid|t|Awaiting Payment|Pending")

    def test_identical_repeat_deducts_stock_once_and_reuses_reference(self):
        first=json.loads(self.reserve())
        second=json.loads(self.reserve())
        self.assertTrue(first["claimed"])
        self.assertFalse(second["claimed"])
        self.assertEqual(first["reference"],second["reference"])
        self.assertEqual(self.sql("select stock from product_stock where product_id='fictional-lamp'",database=self.db),"3")

    def test_failed_email_restores_stock_once(self):
        self.reserve()
        for _ in range(2): self.sql(f"select finish_shop_tracking('{ID}','failed')",database=self.db,role="service_role")
        self.assertEqual(self.sql("select stock from product_stock where product_id='fictional-lamp'",database=self.db),"4")
        self.assertEqual(self.sql("select request_status from shop_order_tracking",database=self.db),"failed")

    def test_uncertain_email_keeps_stock_for_reconciliation(self):
        self.reserve()
        self.sql(f"select finish_shop_tracking('{ID}','uncertain')",database=self.db,role="service_role")
        self.assertEqual(self.sql("select stock from product_stock where product_id='fictional-lamp'",database=self.db),"3")

    def test_sold_out_order_rolls_back_customer_record_and_all_stock(self):
        result=self.reserve(lines=[{"product_id":"fictional-lamp","quantity":1},{"product_id":"fictional-sold-out","quantity":1}],fails=True)
        self.assertIn("not_available",result)
        self.assertEqual(self.sql("select count(*) from shop_customers",database=self.db),"0")
        self.assertEqual(self.sql("select count(*) from shop_order_tracking",database=self.db),"0")
        self.assertEqual(self.sql("select stock from product_stock where product_id='fictional-lamp'",database=self.db),"4")

    def test_customer_reuse_does_not_reveal_or_reassign_previous_signed_in_order(self):
        self.reserve(user=USER)
        self.reserve(id="55555555-5555-4555-8555-555555555555")
        self.assertEqual(self.sql("select count(*) from shop_customers",database=self.db),"1")
        self.sql("select claim_shop_guest_orders('22222222-2222-4222-8222-222222222222','guest@example.invalid')",database=self.db,role="service_role")
        self.assertEqual(self.sql(f"select account_user_id from shop_order_tracking where id='{ID}'",database=self.db),USER)
        self.assertEqual(self.sql("select account_user_id from shop_order_tracking where id='55555555-5555-4555-8555-555555555555'",database=self.db),"22222222-2222-4222-8222-222222222222")

    def test_browser_roles_cannot_read_or_write_customers_orders_or_execute_helpers(self):
        self.reserve()
        for role in ("anon","authenticated"):
            for table in ("shop_customers","shop_order_tracking"):
                self.assertIn("permission denied",self.sql(f"select * from {table}",database=self.db,role=role,fails=True))
                self.assertIn("permission denied",self.sql(f"delete from {table} where false",database=self.db,role=role,fails=True))
            self.assertIn("permission denied",self.reserve(role=role,fails=True))
            self.assertIn("permission denied",self.sql(f"select claim_shop_guest_orders('{USER}','guest@example.invalid')",database=self.db,role=role,fails=True))

    def test_conflicting_retry_cannot_change_details_or_take_more_stock(self):
        self.reserve()
        self.assertIn("request_conflict",self.reserve(fingerprint="different",fails=True))
        self.assertEqual(self.sql("select stock from product_stock where product_id='fictional-lamp'",database=self.db),"3")

if __name__ == "__main__": unittest.main()
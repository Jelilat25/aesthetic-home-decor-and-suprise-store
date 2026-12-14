"""Disposable LOCAL tests only; no destination writes, accounts or emails."""
import json
import unittest
from pathlib import Path
import foundation_database_test as foundation
import external_shop_tracking_database_test as shop
ROOT=Path(__file__).resolve().parents[2]
STEP=ROOT/"docs/database/17-naira-prices.sql"
NEW="55555555-5555-4555-8555-555555555555"

class NairaPriceTests(unittest.TestCase):
    setUpClass=classmethod(foundation.FoundationDatabaseTests.setUpClass.__func__)
    cleanup=classmethod(foundation.FoundationDatabaseTests.cleanup.__func__)
    sql=classmethod(foundation.FoundationDatabaseTests.sql.__func__)
    setUp=shop.ExternalShopTrackingTests.setUp
    tearDown=shop.ExternalShopTrackingTests.tearDown

    def reserve(self,id,fails=False):
        customer=json.dumps({"name":"Fictional Customer","email":"guest@example.invalid","address":"Fictional address"})
        items=json.dumps([{"product_id":"orb-table-lamp","quantity":1}])
        shipping=json.dumps({"contact":False,"base_minor":1450000,"free_over_minor":72500000,"extras":{}})
        return self.sql(f"select reserve_tracked_order_request('{id}','{'a'*64}','{items}','{customer}','{shipping}','{'b'*64}',null)",database=self.db,role="service_role",fails=fails)

    def test_naira_install_keeps_old_dollar_order_and_prices_new_orders_in_naira(self):
        before=self.sql("select product_id,stock from product_stock order by 1",database=self.db)
        old=json.loads(self.reserve(shop.ID))
        self.assertEqual(old["currency"],"USD")
        out=self.sql(STEP.read_text(),database=self.db)
        self.assertIn("16|0|t|t",out)
        self.assertEqual(self.sql(f"select currency,subtotal_minor from order_requests where request_id='{shop.ID}'",database=self.db),"USD|23600")
        new=json.loads(self.reserve(NEW))
        # Orb lamp: 428,000 naira less its 20% sale = 342,400; Lagos delivery 14,500.
        self.assertEqual((new["currency"],new["subtotal_minor"],new["shipping_minor"],new["total_minor"]),("NGN",34240000,1450000,35690000))
        after=self.sql("select product_id,stock from product_stock order by 1",database=self.db)
        self.assertEqual(after,before.replace("orb-table-lamp|4","orb-table-lamp|2"))
        self.assertEqual(self.sql("select count(*) from products where sale_percent>0",database=self.db),"3")

    def test_naira_install_refuses_a_second_run(self):
        self.sql(STEP.read_text(),database=self.db)
        self.assertIn("already installed",self.sql(STEP.read_text(),database=self.db,fails=True))
        self.assertEqual(self.sql("select price_minor from products where id='linen-throw'",database=self.db),"28300000")

    def test_mixed_currency_bag_is_refused_and_takes_no_stock(self):
        self.sql(STEP.read_text(),database=self.db)
        self.sql("update products set currency='USD' where id='orb-table-lamp'",database=self.db)
        customer=json.dumps({"name":"F","email":"guest@example.invalid"})
        items=json.dumps([{"product_id":"orb-table-lamp","quantity":1},{"product_id":"linen-throw","quantity":1}])
        shipping=json.dumps({"contact":False,"base_minor":0,"free_over_minor":0,"extras":{}})
        before=self.sql("select sum(stock) from product_stock",database=self.db)
        self.assertIn("not_available",self.sql(f"select reserve_tracked_order_request('{NEW}','{'a'*64}','{items}','{customer}','{shipping}','{'b'*64}',null)",database=self.db,role="service_role",fails=True))
        self.assertEqual(self.sql("select sum(stock) from product_stock",database=self.db),before)

    def test_browser_roles_still_cannot_reserve(self):
        self.sql(STEP.read_text(),database=self.db)
        for role in ("anon","authenticated"):
            self.assertIn("permission denied",self.sql("select reserve_order_request(null,null,null,null,null)",database=self.db,role=role,fails=True))

if __name__=="__main__": unittest.main()

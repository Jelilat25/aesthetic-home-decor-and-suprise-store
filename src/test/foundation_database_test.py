"""Run: python3 src/test/foundation_database_test.py

Integration tests for the owner-applied SQL, using a disposable LOCAL PostgreSQL
cluster under /tmp. Never connects to Cloud or the owner's external account.
Requires PostgreSQL binaries; root uses the existing unprivileged nobody user.
The minimal auth schema below is a LOCAL test fixture, not a migration.
"""
import csv
import io
import os
from contextlib import contextmanager
from pathlib import Path
import pwd
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]
CUSTOMER_A = "11111111-1111-4111-8111-111111111111"
CUSTOMER_B = "22222222-2222-4222-8222-222222222222"
ADMIN = "33333333-3333-4333-8333-333333333333"
ORDER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
ORDER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"


class FoundationDatabaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        for binary in ("initdb", "pg_ctl", "psql"):
            if not shutil.which(binary):
                raise RuntimeError(f"Local integration tests require {binary}")
        cls.folder = Path(tempfile.mkdtemp(prefix="jelilat-foundation-"))
        cls.data = cls.folder / "data"
        cls.prefix = []
        if os.geteuid() == 0:
            account = pwd.getpwnam("nobody")
            os.chown(cls.folder, account.pw_uid, account.pw_gid)
            cls.prefix = ["runuser", "-u", "nobody", "--"]
        cls.started = False
        cls.addClassCleanup(cls.cleanup)
        subprocess.run(cls.prefix + ["initdb", "-D", str(cls.data), "-U", "foundation_owner", "-A", "trust", "--no-locale"], check=True, capture_output=True, text=True)
        subprocess.run(cls.prefix + ["pg_ctl", "-D", str(cls.data), "-l", str(cls.folder / "server.log"), "-o", f"-k {cls.folder} -c listen_addresses=''", "-w", "start"], check=True, capture_output=True, text=True)
        cls.started = True
        cls.sql("""
          create role anon nologin;
          create role authenticated nologin;
          create role service_role nologin bypassrls;
          create schema auth;
          create table auth.users (id uuid primary key);
          create function auth.uid() returns uuid language sql stable as $$
            select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
          $$;
          grant usage on schema auth to anon, authenticated, service_role;
          grant execute on function auth.uid() to anon, authenticated, service_role;
        """)
        cls.sql((ROOT / "docs/database/01-foundation.sql").read_text())
        cls.sql(f"""
          insert into auth.users values ('{CUSTOMER_A}'), ('{CUSTOMER_B}'), ('{ADMIN}');
          insert into public.profiles (id, display_name) values
            ('{CUSTOMER_A}', 'Customer A'), ('{CUSTOMER_B}', 'Customer B'), ('{ADMIN}', 'Staff');
          insert into public.user_roles (user_id, role) values ('{ADMIN}', 'admin');
          insert into public.products (id, name, price_minor, currency, active) values
            ('test-active', 'Active test item', 10000, 'USD', true),
            ('test-hidden', 'Hidden test item', 10000, 'USD', false);
          insert into public.product_stock (product_id, stock) values ('test-active', 2);
          insert into public.orders
            (id, reference, user_id, currency, subtotal_minor, total_minor,
             customer_name, customer_email, customer_phone, delivery_address) values
            ('{ORDER_A}', 'TEST-A', '{CUSTOMER_A}', 'USD', 20000, 20000,
             'Customer A', 'a@example.invalid', '', '{{}}'),
            ('{ORDER_B}', 'TEST-B', '{CUSTOMER_B}', 'USD', 10000, 10000,
             'Customer B', 'b@example.invalid', '', '{{}}');
          insert into public.order_items (order_id, product_id, product_name, quantity, unit_price_minor) values
            ('{ORDER_A}', 'test-active', 'Active test item', 2, 10000),
            ('{ORDER_B}', 'test-active', 'Active test item', 1, 10000);
          insert into public.payments (order_id, provider, gateway_reference, amount_minor, currency) values
            ('{ORDER_A}', 'test', 'TEST-PAY-A', 20000, 'USD'),
            ('{ORDER_B}', 'test', 'TEST-PAY-B', 10000, 'USD');
          insert into public.order_status_history (order_id, status) values
            ('{ORDER_A}', 'Awaiting Payment'), ('{ORDER_B}', 'Awaiting Payment');
        """)

    @classmethod
    def cleanup(cls):
        if cls.started:
            subprocess.run(cls.prefix + ["pg_ctl", "-D", str(cls.data), "-m", "immediate", "-w", "stop"], capture_output=True)
        shutil.rmtree(cls.folder)

    @classmethod
    def sql(cls, query, role=None, user=None, fails=False, database="postgres"):
        preamble = f"set role {role};" if role else ""
        if user:
            preamble += f"set request.jwt.claim.sub = '{user}';"
        result = subprocess.run(
            ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-h", str(cls.folder), "-U", "foundation_owner", "-d", database],
            input=preamble + query, capture_output=True, text=True,
        )
        if fails:
            if result.returncode == 0:
                raise AssertionError("Expected database rejection, but operation succeeded")
            return result.stderr
        if result.returncode:
            raise AssertionError(result.stderr)
        return result.stdout.strip()

    @contextmanager
    def empty_transfer_database(self):
        database = "catalogue_transfer_test"
        self.sql(f"create database {database}")
        try:
            self.sql("""
              create schema auth;
              create table auth.users (id uuid primary key);
              create function auth.uid() returns uuid language sql stable as $$
                select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
              $$;
              grant usage on schema auth to anon, authenticated, service_role;
              grant execute on function auth.uid() to anon, authenticated, service_role;
            """, database=database)
            self.sql((ROOT / "docs/database/01-foundation.sql").read_text(), database=database)
            yield database
        finally:
            self.sql(f"drop database {database}")

    def test_catalogue_transfer_preserves_all_current_stock_not_starting_stock(self):
        with self.empty_transfer_database() as database:
            self.sql((ROOT / "docs/database/04-copy-catalogue-and-stock.sql").read_text(), database=database)
            actual = self.sql("select product_id, stock from product_stock order by product_id", database=database)
            self.assertEqual(dict(line.split("|") for line in actual.splitlines()), {
                "arc-pendant": "4", "brass-candleholder": "3", "gift-box": "4",
                "jute-floor-cushion": "1", "linen-throw": "5", "marble-tray": "6",
                "oak-dining-table": "1", "orb-table-lamp": "4", "rattan-accent-chair": "0",
                "sculptural-vase": "12", "serving-bowl": "8", "velvet-dining-chair": "2",
                "vessel-collection": "3", "winter-candle": "14", "wool-cushion": "7",
                "woven-lounge-chair": "1",
            })
            self.assertEqual(self.sql("select count(*) from products", database=database), "16")

    def test_catalogue_transfer_preserves_dollar_prices_and_discounts(self):
        with self.empty_transfer_database() as database:
            self.sql((ROOT / "docs/database/04-copy-catalogue-and-stock.sql").read_text(), database=database)
            self.assertEqual(self.sql("""
              select id, price_minor, currency, sale_percent from products
              where id in ('orb-table-lamp','velvet-dining-chair','jute-floor-cushion') order by id
            """, database=database),
                "jute-floor-cushion|8900|USD|10\norb-table-lamp|29500|USD|20\nvelvet-dining-chair|38000|USD|25")
            self.assertEqual(self.sql("select count(*) from products where currency <> 'USD'", database=database), "0")

    def test_catalogue_transfer_cannot_reset_stock_on_repeat(self):
        with self.empty_transfer_database() as database:
            script = (ROOT / "docs/database/04-copy-catalogue-and-stock.sql").read_text()
            self.sql(script, database=database)
            self.sql("update product_stock set stock=2 where product_id='orb-table-lamp'", database=database)
            self.assertIn("already contains records", self.sql(script, database=database, fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), "2")

    def test_catalogue_transfer_refuses_nonempty_destination_without_partial_insert(self):
        with self.empty_transfer_database() as database:
            self.sql("insert into products (id,name,price_minor,currency) values ('existing','Existing item',12300,'USD')", database=database)
            self.assertIn("already contains records", self.sql(
                (ROOT / "docs/database/04-copy-catalogue-and-stock.sql").read_text(), database=database, fails=True))
            self.assertEqual(self.sql("select id from products", database=database), "existing")
            self.assertEqual(self.sql("select count(*) from product_stock", database=database), "0")

    @contextmanager
    def protected_stock_database(self):
        with self.empty_transfer_database() as database:
            self.sql((ROOT / 'docs/database/04-copy-catalogue-and-stock.sql').read_text(), database=database)
            self.sql((ROOT / 'docs/database/05-protected-stock-function.sql').read_text(), database=database)
            yield database

    def stock_call(self, items, take=True):
        import json
        return f"select public.adjust_stock('{json.dumps(items)}'::jsonb, {'true' if take else 'false'});"

    def test_readiness_empty_stock_probe_cannot_change_quantities(self):
        with self.protected_stock_database() as database:
            before = self.sql('select product_id, stock, updated_at from product_stock order by product_id', database=database)
            error = self.sql(self.stock_call([]), role='service_role', database=database, fails=True)
            self.assertIn('ERROR:  no_items', error)
            self.assertEqual(self.sql('select product_id, stock, updated_at from product_stock order by product_id', database=database), before)

    def test_stock_helper_blocks_browser_execution(self):
        with self.protected_stock_database() as database:
            for role in ('anon', 'authenticated'):
                error = self.sql(self.stock_call([{'product_id': 'orb-table-lamp', 'quantity': 1}]), role=role, database=database, fails=True)
                self.assertIn('permission denied', error)
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), '4')

    def test_stock_helper_takes_and_restores_exact_quantity(self):
        with self.protected_stock_database() as database:
            items = [{'product_id': 'winter-candle', 'quantity': 3}]
            self.sql(self.stock_call(items), role='service_role', database=database)
            self.assertEqual(self.sql("select stock from product_stock where product_id='winter-candle'", database=database), '11')
            self.sql(self.stock_call(items, False), role='service_role', database=database)
            self.assertEqual(self.sql("select stock from product_stock where product_id='winter-candle'", database=database), '14')

    def test_stock_helper_sold_out_rolls_back_whole_bag(self):
        with self.protected_stock_database() as database:
            items = [{'product_id': 'arc-pendant', 'quantity': 1}, {'product_id': 'rattan-accent-chair', 'quantity': 1}]
            self.assertIn('not_available', self.sql(self.stock_call(items), role='service_role', database=database, fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='arc-pendant'", database=database), '4')

    def test_stock_helper_never_seeds_browser_starting_stock(self):
        with self.protected_stock_database() as database:
            items = [{'product_id': 'unknown', 'quantity': 1, 'starting_stock': 999}]
            self.assertIn('not_available', self.sql(self.stock_call(items), role='service_role', database=database, fails=True))
            self.assertEqual(self.sql("select count(*) from product_stock where product_id='unknown'", database=database), '0')

    def test_stock_helper_sums_duplicate_lines(self):
        with self.protected_stock_database() as database:
            items = [{'product_id': 'orb-table-lamp', 'quantity': 2}, {'product_id': 'orb-table-lamp', 'quantity': 3}]
            self.assertIn('not_available', self.sql(self.stock_call(items), role='service_role', database=database, fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), '4')
            items[1]['quantity'] = 1
            self.sql(self.stock_call(items), role='service_role', database=database)
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), '1')

    def test_stock_helper_rejects_invalid_quantity_without_change(self):
        with self.protected_stock_database() as database:
            for quantity in (0, -1, 1.5, 1000, '2', None):
                self.assertIn('bad_line', self.sql(self.stock_call([{'product_id': 'orb-table-lamp', 'quantity': quantity}]), database=database, fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), '4')

    def test_stock_helper_installation_preserves_stock_and_refuses_repeat(self):
        with self.protected_stock_database() as database:
            script = (ROOT / 'docs/database/05-protected-stock-function.sql').read_text()
            self.assertIn('already exists', self.sql(script, database=database, fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='winter-candle'", database=database), '14')
            self.assertEqual(self.sql('select count(*) from product_stock', database=database), '16')

    @contextmanager
    def order_request_database(self):
        with self.protected_stock_database() as database:
            self.sql((ROOT / 'docs/database/07-order-request-processing.sql').read_text(), database=database)
            yield database

    def reserve_request_sql(self, request_id=CUSTOMER_A, fingerprint='a' * 64, items=None, contact=False, base=1000):
        import json
        if items is None:
            items = [{'product_id': 'orb-table-lamp', 'quantity': 1}]
        customer = {'name': 'Fictional Test Customer', 'email': 'fictional@example.invalid', 'country': 'Nigeria'}
        shipping = {'contact': contact, 'base_minor': base, 'free_over_minor': 50000, 'extras': {'oak-dining-table': 4000}}
        quote = lambda value: json.dumps(value).replace("'", "''")
        return f"select public.reserve_order_request('{request_id}', '{fingerprint}', '{quote(items)}'::jsonb, '{quote(customer)}'::jsonb, '{quote(shipping)}'::jsonb);"

    def test_order_request_install_preserves_stock_and_locks_browser_access(self):
        with self.order_request_database() as database:
            self.assertEqual(self.sql('select count(*) from order_requests', database=database), '0')
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), '4')
            for role in ('anon','authenticated'):
                self.assertIn('permission denied', self.sql('select * from order_requests', role=role, database=database, fails=True))
                self.assertIn('permission denied', self.sql(self.reserve_request_sql(), role=role, database=database, fails=True))
                self.assertIn('permission denied', self.sql(f"select finish_order_request('{CUSTOMER_A}','sent')", role=role, database=database, fails=True))

    def test_order_request_uses_trusted_prices_and_deducts_once_on_retry(self):
        import json
        with self.order_request_database() as database:
            first=json.loads(self.sql(self.reserve_request_sql(), role='service_role', database=database))
            second=json.loads(self.sql(self.reserve_request_sql(), role='service_role', database=database))
            self.assertTrue(first['claimed']); self.assertFalse(second['claimed'])
            self.assertEqual(first['reference'],second['reference'])
            self.assertRegex(first['reference'], r'^JD-\d{6}-[A-F0-9]{32}$')
            self.assertEqual(first['subtotal_minor'],23600)
            self.assertEqual(first['shipping_minor'],1000)
            self.assertEqual(first['total_minor'],24600)
            self.assertEqual(first['payment_status'],'Pending')
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'", database=database), '3')
            self.assertEqual(self.sql('select count(*) from order_requests',database=database),'1')

    def test_order_request_fingerprint_conflict_cannot_take_stock_twice(self):
        with self.order_request_database() as database:
            self.sql(self.reserve_request_sql(),role='service_role',database=database)
            self.assertIn('request_conflict',self.sql(self.reserve_request_sql(fingerprint='b'*64),role='service_role',database=database,fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=database),'3')

    def test_order_request_confirmed_failure_restores_exactly_once(self):
        with self.order_request_database() as database:
            self.sql(self.reserve_request_sql(),role='service_role',database=database)
            for _ in range(2): self.sql(f"select finish_order_request('{CUSTOMER_A}','failed')",role='service_role',database=database)
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=database),'4')
            self.assertEqual(self.sql('select status from order_requests',database=database),'failed')

    def test_order_request_sent_outcome_cannot_later_restore_stock(self):
        with self.order_request_database() as database:
            self.sql(self.reserve_request_sql(),role='service_role',database=database)
            self.sql(f"select finish_order_request('{CUSTOMER_A}','sent')",role='service_role',database=database)
            self.assertIn('outcome_conflict',self.sql(f"select finish_order_request('{CUSTOMER_A}','failed')",role='service_role',database=database,fails=True))
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=database),'3')
            self.assertEqual(self.sql('select payment_status from order_requests',database=database),'Pending')
            self.assertIn('check constraint',self.sql("update order_requests set payment_status='Paid'",database=database,fails=True))

    def test_order_request_ambiguous_email_holds_stock_and_no_new_claim(self):
        import json
        with self.order_request_database() as database:
            self.sql(self.reserve_request_sql(),role='service_role',database=database)
            self.sql(f"select finish_order_request('{CUSTOMER_A}','uncertain')",role='service_role',database=database)
            retry=json.loads(self.sql(self.reserve_request_sql(),role='service_role',database=database))
            self.assertFalse(retry['claimed']);self.assertEqual(retry['status'],'uncertain')
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=database),'3')

    def test_order_request_sold_out_bag_creates_no_request_or_partial_deduction(self):
        with self.order_request_database() as database:
            items=[{'product_id':'arc-pendant','quantity':1},{'product_id':'rattan-accent-chair','quantity':1}]
            self.assertIn('not_available',self.sql(self.reserve_request_sql(items=items),role='service_role',database=database,fails=True))
            self.assertEqual(self.sql('select count(*) from order_requests',database=database),'0')
            self.assertEqual(self.sql("select stock from product_stock where product_id='arc-pendant'",database=database),'4')

    def test_order_request_free_shipping_keeps_heavy_extra(self):
        import json
        with self.order_request_database() as database:
            result=json.loads(self.sql(self.reserve_request_sql(items=[{'product_id':'oak-dining-table','quantity':1}]),role='service_role',database=database))
            self.assertEqual(result['subtotal_minor'],285000)
            self.assertEqual(result['shipping_minor'],4000)
            self.assertEqual(result['total_minor'],289000)

    def test_order_request_contact_shipping_adds_no_fee(self):
        import json
        with self.order_request_database() as database:
            result=json.loads(self.sql(self.reserve_request_sql(contact=True),role='service_role',database=database))
            self.assertTrue(result['contact_for_shipping']);self.assertEqual(result['shipping_minor'],0)
            self.assertEqual(result['total_minor'],23600)

    def test_order_request_concurrent_duplicate_deducts_once(self):
        import json
        with self.order_request_database() as database:
            command=['psql','-X','-qAt','-v','ON_ERROR_STOP=1','-h',str(self.folder),'-U','foundation_owner','-d',database]
            first=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
            first.stdin.write('begin;'+self.reserve_request_sql()+'select pg_sleep(0.2);commit;')
            first.stdin.close()
            second=self.sql(self.reserve_request_sql(),role='service_role',database=database)
            first_output=first.stdout.read();error=first.stderr.read();first.stdout.close();first.stderr.close();self.assertEqual(first.wait(),0,error)
            result_a=json.loads(next(line for line in first_output.splitlines() if line.startswith('{')))
            result_b=json.loads(second)
            self.assertEqual(sorted([result_a['claimed'],result_b['claimed']]),[False,True])
            self.assertEqual(self.sql("select stock from product_stock where product_id='orb-table-lamp'",database=database),'3')

    def test_all_eight_tables_have_rls(self):
        self.assertEqual(self.sql("select count(*) from pg_tables where schemaname='public' and rowsecurity"), "8")

    def test_owner_privacy_script_checks_both_customers_and_rolls_back(self):
        before = self.sql("select count(*) from orders")
        result = self.sql((ROOT / "docs/database/03-test-customer-privacy.sql").read_text())
        rows = [line.split("|") for line in result.splitlines() if line.startswith("Customer ")]
        self.assertEqual(len(rows), 12)
        for customer in ("Customer A", "Customer B"):
            customer_rows = [row for row in rows if row[0] == customer]
            self.assertEqual({row[1] for row in customer_rows}, {
                "profiles", "user_roles", "orders", "order_items", "payments", "order_status_history"
            })
            for row in customer_rows:
                self.assertEqual(row[2:], ["t", "t"], row)
        self.assertEqual(self.sql("select count(*) from orders"), before)
        self.assertEqual(self.sql("select count(*) from products where id='privacy-check-only'"), "0")
        self.assertEqual(self.sql("select count(*) from orders where reference like 'PRIVACY-CHECK-%'"), "0")

    def test_privacy_script_returns_both_customers_in_one_result(self):
        result = subprocess.run(
            ["psql", "-X", "-q", "--csv", "-v", "ON_ERROR_STOP=1", "-h", str(self.folder),
             "-U", "foundation_owner", "-d", "postgres"],
            input=(ROOT / "docs/database/03-test-customer-privacy.sql").read_text(),
            capture_output=True, text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        rows = list(csv.DictReader(io.StringIO(result.stdout)))
        self.assertEqual(len(rows), 12)
        self.assertEqual([row["test_account"] for row in rows].count("Customer A"), 6)
        self.assertEqual([row["test_account"] for row in rows].count("Customer B"), 6)
        for row in rows:
            self.assertEqual(row["own_record_visible_ok"], "t")
            self.assertEqual(row["other_customer_hidden_ok"], "t")

    def test_anonymous_only_sees_active_catalogue_and_stock(self):
        self.assertEqual(self.sql("select id from products order by id", role="anon"), "test-active")
        self.assertEqual(self.sql("select stock from product_stock", role="anon"), "2")

    def test_anonymous_cannot_read_private_tables(self):
        for table in ("profiles", "user_roles", "orders", "order_items", "payments", "order_status_history"):
            with self.subTest(table=table):
                self.assertIn("permission denied", self.sql(f"select * from {table}", role="anon", fails=True))

    def test_two_customers_are_isolated_in_every_private_table(self):
        for user, order in ((CUSTOMER_A, ORDER_A), (CUSTOMER_B, ORDER_B)):
            with self.subTest(user=user):
                self.assertEqual(self.sql("select id from profiles", role="authenticated", user=user), user)
                self.assertEqual(self.sql("select id from orders", role="authenticated", user=user), order)
                for table in ("order_items", "payments", "order_status_history"):
                    self.assertEqual(self.sql(f"select order_id from {table}", role="authenticated", user=user), order)

    def test_explicit_admin_reads_all_orders_and_children(self):
        for table in ("orders", "order_items", "payments", "order_status_history"):
            self.assertEqual(self.sql(f"select count(*) from {table}", role="authenticated", user=ADMIN), "2")

    def test_customers_cannot_assign_or_change_roles(self):
        self.assertIn("permission denied", self.sql(f"insert into user_roles (user_id, role) values ('{CUSTOMER_A}', 'admin')", role="authenticated", user=CUSTOMER_A, fails=True))
        self.assertIn("permission denied", self.sql("update user_roles set role='admin'", role="authenticated", user=CUSTOMER_A, fails=True))
        self.assertEqual(self.sql(f"select has_role('{CUSTOMER_A}', 'admin')", role="authenticated", user=CUSTOMER_A), "f")

    def test_customers_can_only_edit_their_own_allowed_profile_fields(self):
        self.sql(f"update profiles set phone='test-phone' where id='{CUSTOMER_A}'", role="authenticated", user=CUSTOMER_A)
        self.assertEqual(self.sql(f"select phone from profiles where id='{CUSTOMER_A}'"), "test-phone")
        self.sql(f"update profiles set phone='wrong' where id='{CUSTOMER_B}'", role="authenticated", user=CUSTOMER_A)
        self.assertEqual(self.sql(f"select phone from profiles where id='{CUSTOMER_B}'"), "")
        self.assertIn("permission denied", self.sql("update profiles set created_at=now()", role="authenticated", user=CUSTOMER_A, fails=True))

    def test_account_profile_insert_is_own_row_only(self):
        new_customer = "44444444-4444-4444-8444-444444444444"
        script = (ROOT / "docs/database/10-account-profile-access.sql").read_text()
        self.sql(f"insert into auth.users values ('{new_customer}')")
        try:
            self.assertEqual(self.sql(script), "t|t|t|t")
            self.sql(
                f"insert into profiles (id, display_name) values ('{new_customer}', 'New customer')",
                role="authenticated", user=new_customer,
            )
            self.assertEqual(
                self.sql(f"select display_name from profiles where id='{new_customer}'"),
                "New customer",
            )
            self.assertIn(
                "row-level security",
                self.sql(
                    f"insert into profiles (id) values ('{CUSTOMER_B}')",
                    role="authenticated", user=new_customer, fails=True,
                ),
            )
            self.assertIn("already applied", self.sql(script, fails=True))
        finally:
            self.sql(f"delete from profiles where id='{new_customer}'")
            self.sql(f"delete from auth.users where id='{new_customer}'")

    def test_browser_cannot_write_stock(self):
        for role in ("anon", "authenticated"):
            self.assertIn("permission denied", self.sql("update product_stock set stock=999", role=role, user=CUSTOMER_A, fails=True))
        self.assertEqual(self.sql("select stock from product_stock"), "2")

    def test_browser_cannot_write_order_prices(self):
        self.assertIn("permission denied", self.sql("update orders set subtotal_minor=0, total_minor=0", role="authenticated", user=CUSTOMER_A, fails=True))
        self.assertIn("permission denied", self.sql("update order_items set unit_price_minor=0", role="authenticated", user=CUSTOMER_A, fails=True))

    def test_browser_cannot_mark_payments_paid(self):
        self.assertIn("permission denied", self.sql("update orders set payment_status='Paid'", role="authenticated", user=CUSTOMER_A, fails=True))
        self.assertIn("permission denied", self.sql("update payments set status='Paid', verified_at=now()", role="authenticated", user=CUSTOMER_A, fails=True))

    def test_browser_cannot_confirm_receipt_or_change_status(self):
        self.assertIn("permission denied", self.sql("update orders set order_status='Received'", role="authenticated", user=CUSTOMER_A, fails=True))
        self.assertIn("permission denied", self.sql(f"insert into order_status_history (order_id, status) values ('{ORDER_A}', 'Received')", role="authenticated", user=CUSTOMER_A, fails=True))

    def test_order_and_payment_status_sets_are_separate(self):
        for status in ("Awaiting Payment", "Processing", "Shipped", "Delivered", "Received", "Cancelled"):
            self.sql(f"update orders set order_status='{status}' where id='{ORDER_A}'")
        self.sql(f"update orders set order_status='Awaiting Payment' where id='{ORDER_A}'")
        for status in ("Pending", "Paid", "Failed", "Refunded"):
            self.sql(f"update orders set payment_status='{status}' where id='{ORDER_A}'")
        self.sql(f"update orders set payment_status='Pending' where id='{ORDER_A}'")
        self.assertIn("check constraint", self.sql("update orders set order_status='Paid'", fails=True))
        self.assertIn("check constraint", self.sql("update orders set payment_status='Delivered'", fails=True))

    def test_paid_payment_requires_verification_timestamp(self):
        self.assertIn("check constraint", self.sql("update payments set status='Paid', verified_at=null", fails=True))

    def test_contact_shipping_does_not_add_a_shipping_fee(self):
        self.assertIn("check constraint", self.sql("update orders set contact_for_shipping=true, shipping_minor=500, total_minor=subtotal_minor+500", fails=True))

    def test_line_and_order_totals_use_minor_units(self):
        self.assertEqual(self.sql(f"select line_total_minor from order_items where order_id='{ORDER_A}'"), "20000")
        self.assertIn("check constraint", self.sql("update orders set total_minor=subtotal_minor+1", fails=True))


if __name__ == "__main__":
    unittest.main(verbosity=2)
"""Local-only combined handler/SQL test; no external email or Cloud access."""
import os
import subprocess
import unittest
from foundation_database_test import FoundationDatabaseTests, ROOT

class ExternalOrderFlowTests(FoundationDatabaseTests):
    def test_combined_external_flow(self):
        subprocess.run(['bun','scripts/prepare-external-order.ts'],cwd=ROOT,check=True,capture_output=True,text=True)
        with self.order_request_database() as database:
            environment=os.environ.copy()
            environment.update(TEST_SOCKET=str(self.folder),TEST_DATABASE=database,
                               TEST_PORT=self.sql('show port',database=database),
                               TEST_BUNDLE='file:///tmp/external-order/Jelilat-Decor-Database-Step-8.ts')
            result=subprocess.run(['deno','test','--no-check','--allow-run=psql',
              '--allow-read=/tmp/external-order',
              '--allow-env=TEST_SOCKET,TEST_DATABASE,TEST_BUNDLE,TEST_PORT',
              str(ROOT/'docs/database/tests/order-flow.integration.ts')],
              env=environment,capture_output=True,text=True)
            self.assertEqual(result.returncode,0,result.stdout+result.stderr)
            print(result.stdout)

if __name__=='__main__':
    unittest.main(defaultTest='ExternalOrderFlowTests.test_combined_external_flow',verbosity=2)
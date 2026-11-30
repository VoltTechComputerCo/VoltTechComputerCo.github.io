"""Regression checks for LunaTech's current feed and unavailable SKUs."""
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('luna', Path(__file__).with_name('refresh-lunatech-snapshot.py'))
luna = importlib.util.module_from_spec(spec)
spec.loader.exec_module(luna)

def feed(count=238):
    return ('<products>' + ''.join(
        f'<product><Model>SKU-{i}</Model><Qty>{i-1}</Qty><image_link>https://lunatechit.co.za/item.jpg</image_link></product>'
        for i in range(count)) + '</products>').encode()

class FeedChecks(unittest.TestCase):
    def test_current_range(self):
        rows = luna.parse_feed(feed())
        self.assertEqual(len(rows), 238)
        self.assertEqual(rows['sku-0'][0], 0)
        self.assertEqual(rows['sku-2'][0], 1)

    def test_incomplete_and_duplicate_feeds(self):
        for data in [feed(20), feed(150), feed().replace(b'SKU-149', b'SKU-1'),
                     feed().replace(b'<Qty>1</Qty>', b'<Qty>invalid</Qty>')]:
            with self.assertRaises(ValueError):
                luna.parse_feed(data)

    def test_missing_stock_never_reuses_old_quantity(self):
        payload = {'generatedAt':'2026-11-30T00:00:00Z','products':[
            {'id':'lunatech-sku-2','stock_qty':99,'retail_price':100},
            {'id':'lunatech-removed','stock_qty':99,'retail_price':200},
            {'id':'other-supplier','stock_qty':12,'retail_price':300}]}
        self.assertEqual(luna.refresh(payload, luna.parse_feed(feed())), (1,1,2))
        self.assertEqual(payload['products'][0]['stock_qty'], 1)
        self.assertIsNone(payload['products'][1]['stock_qty'])
        self.assertEqual(payload['products'][1]['stock_status'], 'unknown')
        self.assertEqual(payload['products'][1]['retail_price'], 200)
        self.assertEqual(payload['products'][2]['stock_qty'], 12)

if __name__ == '__main__':
    unittest.main()

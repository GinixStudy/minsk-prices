"""Offline tests. No requests leave the test process."""
import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

import indexnow as ix


class IndexNowTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.site = root / 'public'
        self.report = root / 'summary'
        self.code = 'products/4605246005817/'
        self.key = 'local-test-only'
        self.paths = sorted(ix.SECTIONS) + [self.code]
        for path in self.paths:
            target = self.site / path / 'index.html'
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text('<time datetime="2026-12-30">30.12.2026</time> 10,99 BYN')
        (self.site / 'api/daily.json').write_text('{}')
        self.sitemap()
        self.status = 200
        self.posts = []
        self.reads = []
        self.stale = None
        self.enterContext(patch.object(ix, 'STATE', root / 'state.json'))
        self.enterContext(patch.object(ix, 'fetch', self.fetch))
        self.enterContext(patch.object(ix.time, 'sleep'))
        self.enterContext(patch.dict(os.environ, INDEXNOW_KEY=self.key, GITHUB_STEP_SUMMARY=str(self.report)))
        self.enterContext(redirect_stdout(io.StringIO()))

    def sitemap(self):
        xml = ''.join(f'<url><loc>{ix.BASE}{path}</loc></url>' for path in self.paths)
        (self.site / 'sitemap.xml').write_text(f'<urlset>{xml}</urlset>')

    def fetch(self, url, data=None):
        if data is not None:
            self.assertEqual(url, ix.INDEXNOW)
            self.posts.append(json.loads(data))
            if self.status == 429:
                raise HTTPError(url, self.status, self.key, {}, None)
            return self.status, b''
        self.assertTrue(url.startswith(ix.BASE))
        path = url[len(ix.BASE):].split('?')[0]
        self.reads.append(path)
        if path == self.stale:
            return 200, b'outdated'
        if path == self.key + '.txt':
            return 200, self.key.encode()
        target = self.site / path
        return 200, (target / 'index.html' if target.is_dir() else target).read_bytes()

    def test_accepted_first_batch_refresh_price_and_removal(self):
        self.status = 202
        release = ix.build(self.site)
        self.assertNotIn(self.key, json.dumps(release))
        ix.notify(release)
        self.assertIn('key validation pending', self.report.read_text())
        self.assertEqual(self.posts[0], dict(host=ix.HOST, key=self.key,
            keyLocation=ix.BASE+self.key+'.txt', urlList=sorted(ix.BASE+p for p in self.paths)))
        self.assertNotIn(self.key, ix.STATE.read_text())
        product = self.site / self.code / 'index.html'
        product.write_text('<time>31.12.2026</time> 10,99 BYN')
        self.reads.clear()
        ix.notify(ix.build(self.site))
        self.assertEqual(len(self.posts), 1)
        self.assertEqual(set(self.reads), {'', self.code, 'api/daily.json', 'sitemap.xml', self.key+'.txt'})
        self.status = 200
        product.write_text('<time>31.12.2026</time> 9,99 BYN')
        ix.notify(ix.build(self.site))
        self.assertEqual(self.posts[-1]['urlList'], [ix.BASE+self.code])
        self.paths.remove(self.code)
        self.sitemap()
        ix.notify(ix.build(self.site))
        self.assertEqual(len(self.posts), 3)
        self.assertEqual(self.posts[-1]['urlList'], [ix.BASE+self.code])

    def test_expiries_survive_date_normalization(self):
        for text in ('{"priceValidUntil":"2027-01-03"}', 'по 03.01.2027'):
            self.assertNotEqual(ix.fingerprint(text), ix.fingerprint(text.replace('03', '04')))
        self.assertEqual(ix.fingerprint('Минск · 2026-12-30'), ix.fingerprint('Минск · 2026-12-31'))

    def test_foreign_or_private_urls_rejected_in_sitemap_and_cache(self):
        ix.check_paths(self.paths)
        ix.check_paths([*self.paths,'products/coca-cola/'])
        ix.check_paths([*self.paths,'products/baskets/','products/history/','products/history-food-10/','products/price-check/'])
        ix.check_paths([*self.paths,'products/stability-7/','products/deals-30/','products/basket-90/'])
        with self.assertRaises(ValueError):
            ix.check_paths([*self.paths,'products/basket-91/'])
        for invalid in ('products/history-secret-2/','products/history-coffee-0/','products/history/../'):
            with self.assertRaises(ValueError):
                ix.check_paths([*self.paths,invalid])
        for path in ('../', 'https://example.org/', 'products/12345678/?private', 'feed/', 'products/coca-cola/x/'):
            self.paths.append(path)
            self.sitemap()
            with self.assertRaises(ValueError):
                ix.build(self.site)
            self.paths.pop()
            self.sitemap()
            ix.STATE.write_text(json.dumps(dict.fromkeys([*self.paths, path], 'hash')))
            with self.assertRaises(ValueError):
                ix.notify(ix.build(self.site))
        self.assertFalse(self.posts)

    def test_dry_run_and_stale_release_never_post(self):
        release = ix.build(self.site)
        ix.notify(release, dry_run=True)
        self.assertFalse(self.reads)
        for stale in (self.key+'.txt', self.code, 'api/daily.json', 'sitemap.xml'):
            self.stale = stale
            with self.assertRaises(RuntimeError):
                ix.notify(release)
        self.assertFalse(ix.STATE.exists())
        self.assertFalse(self.posts)

    def test_failed_batch_retried_and_report_redacted(self):
        self.status = 429
        os.environ['INDEXNOW_RELEASE'] = json.dumps(ix.build(self.site))
        with patch('sys.argv', ['indexnow.py', 'notify']):
            with self.assertRaises(SystemExit):
                ix.main()
            self.assertFalse(ix.STATE.exists())
            self.status = 200
            ix.main()
        self.assertEqual(len(self.posts), 2)
        report = self.report.read_text('utf-8')
        for phrase in ('HTTP 429', 'HTTP 200', 'Google Search Console', 'AI Performance', 'sitemap.xml'):
            self.assertIn(phrase, report)
        self.assertNotIn(self.key, report)


if __name__ == '__main__':
    unittest.main()

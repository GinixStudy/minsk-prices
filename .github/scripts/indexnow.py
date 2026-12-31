"""Send only changed public HTML URLs to IndexNow after a verified Pages deploy."""
import argparse
import hashlib
import json
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree as ET

HOST = 'ginixstudy.github.io'
BASE = 'https://' + HOST + '/minsk-prices/'
INDEXNOW = 'https://api.indexnow.org/indexnow'
SECTIONS = {'', 'api/', 'products/', 'products/drops/', 'products/stores/'}
STATE = Path('.indexnow-state.json')


def check_paths(paths):
    if not SECTIONS.issubset(paths) or any(
        p not in SECTIONS and not re.fullmatch(
            r'products/(?:stability-7|deals-30|basket-90|price-check|coca-cola|baskets|history(?:-(?:food|coffee|home|pets|kids|tech)-[1-9][0-9]{0,4})?|[0-9]{8}|[0-9]{12,13})/', p)
        for p in paths
    ):
        raise ValueError('Invalid sitemap or cache paths')


def digest(data):
    return hashlib.sha256(data.replace(b'\r\n', b'\n')).hexdigest()


def fingerprint(html):
    # Ignore daily observation dates, but keep expiry terms and JSON-LD priceValidUntil.
    text = re.sub(r'<time\b[^>]*>.*?</time>', '', html, flags=re.S)
    text = re.sub(r'(?<![Пп]о )\b[0-9]{2}\.[0-9]{2}\.[0-9]{4}\b', '', text)
    text = re.sub(r'(?<= )[0-9]{4}-[0-9]{2}-[0-9]{2}\b', '', text)
    return digest(text.encode())


def build(site):
    sitemap = (site / 'sitemap.xml').read_bytes()
    urls = [loc.text for loc in ET.fromstring(sitemap).findall('.//{*}loc')]
    if len(set(urls)) != len(urls) or any(not url.startswith(BASE) for url in urls):
        raise ValueError('Noncanonical sitemap')
    paths = [url[len(BASE):] for url in urls]
    check_paths(paths)
    pages = {}
    for path in paths:
        html = (site / path / 'index.html').read_bytes()
        pages[path] = [fingerprint(html.decode()), digest(html)]
    return dict(pages=pages, sitemap=digest(sitemap), daily=digest((site / 'api/daily.json').read_bytes()))


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url, data=None):
    headers = {'User-Agent': 'Cenopad-IndexNow/1.0', 'Cache-Control': 'no-cache'}
    if data is not None:
        headers['Content-Type'] = 'application/json; charset=utf-8'
    with build_opener(NoRedirect).open(Request(url, data, headers), timeout=12) as response:
        return response.status, response.read(2_000_000)


def verify(release, changed, location, key):
    pages = release['pages']
    pending = {'sitemap.xml': release['sitemap'], 'api/daily.json': release['daily']}
    sample = next((p for p in pages if p not in SECTIONS), 'products/')
    pending.update({p: pages[p][1] for p in {'', sample, *changed} if p in pages})
    total = len(pending)

    def ready(path):
        try:
            url = BASE + path + '?verify=' + probe
            return digest(fetch(url)[1]) == pending[path]
        except OSError:
            return False

    for delay in (0, 5, 10, 20, 40):
        if delay:
            time.sleep(delay)
        probe = str(time.time_ns())
        # Check the deployment before probing dozens of product pages.
        markers = {'sitemap.xml', 'api/daily.json'} & pending.keys()
        if markers and not all(map(ready, markers)):
            print('Waiting for the deployed sitemap and daily snapshot', flush=True)
            continue
        for path in markers:
            del pending[path]
        paths = list(pending)
        with ThreadPoolExecutor(4) as pool:
            for n, (path, ok) in enumerate(zip(paths, pool.map(ready, paths)), 1):
                if ok:
                    del pending[path]
                if n % 20 == 0:
                    print(f'Pages checked · {total - len(pending)}/{total}', flush=True)
        done = total - len(pending)
        print(f'Pages [{"#" * (done * 20 // total):20}] {done}/{total}', flush=True)
        if not pending:
            try:
                if fetch(location)[1].strip() == key.encode():
                    summary(f'Pages verified · {total} files and the ownership check passed.')
                    return
            except OSError:
                pass
    summary(f'Pages check failed · {len(pending)} outdated or unavailable files' if pending
            else 'Verification file unavailable or incorrect')
    raise RuntimeError('Pages check failed')


def summary(message):
    print(message, flush=True)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as out:
            print(message + '\n', file=out)


def notify(release, dry_run=False):
    pages = release['pages']
    check_paths(pages)
    current = {p: values[0] for p, values in pages.items()}
    old = json.loads(STATE.read_bytes()) if STATE.exists() else {}
    if old:
        check_paths(old)
    added = current.keys() - old.keys()
    removed = old.keys() - current.keys()
    updated = {p for p in current.keys() & old.keys() if current[p] != old[p]}
    changed = sorted(added | removed | updated)
    summary(f"## IndexNow · {len(current)} pages · {len(changed)} changes\n\n"
            f"Added {len(added)} · Updated {len(updated)} · Removed {len(removed)}")
    if dry_run:
        summary('Dry run · 0 URLs sent')
        return
    key = os.getenv('INDEXNOW_KEY', '')
    if not re.fullmatch('[a-zA-Z0-9-]{8,128}', key) or len(changed) > 10_000:
        raise ValueError('Invalid IndexNow configuration or batch size')
    location = BASE + key + '.txt'
    verify(release, changed, location, key)
    if not changed:
        summary('No changes · 0 URLs sent')
        return
    body = dict(host=HOST, key=key, keyLocation=location, urlList=[BASE + p for p in changed])
    status, _ = fetch(INDEXNOW, json.dumps(body).encode())
    if status not in (200, 202):
        raise RuntimeError('Unexpected IndexNow response')
    temp = STATE.with_suffix('.tmp')
    temp.write_text(json.dumps(current, sort_keys=True), encoding='utf-8')
    temp.replace(STATE)
    note = ' · key validation pending' if status == 202 else ''
    summary(f'HTTP {status} · {len(changed)} URLs received{note}.')


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('build').add_argument('site', type=Path)
    commands.add_parser('notify').add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    if args.command == 'build':
        print(json.dumps(build(args.site), separators=(',', ':')))
        return
    try:
        notify(json.loads(os.environ['INDEXNOW_RELEASE']), args.dry_run)
    except Exception as error:
        # Never include a verification URL, response body or secret in public logs.
        reason = f'HTTP {error.code}' if isinstance(error, HTTPError) else type(error).__name__
        summary(f'IndexNow failed ({reason}). Check the deployment, key and service. Retry on the next run.')
        raise SystemExit(1) from None
    finally:
        site = quote(BASE, safe='')
        summary(f'[Sitemap]({BASE}sitemap.xml) · '
                f'[Google Search Console](https://search.google.com/search-console?resource_id={site}) → Pages · '
                f'[Bing Webmaster Tools](https://www.bing.com/webmasters/) → AI Performance\n\n'
                'An IndexNow receipt does not guarantee indexing or an AI citation.')


if __name__ == '__main__':
    main()

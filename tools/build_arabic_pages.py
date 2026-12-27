"""Build the Arabic pages under /ar/ from the bilingual pages at the site root.

Each root page already contains its Arabic text (shown by the page's own scripts when the
language is Arabic). This script opens every page in a headless browser in Arabic, saves the
fully rendered Arabic HTML to ar/<page>, and fixes paths and SEO tags so search engines can
index the Arabic version on its own URL.

Run after any content change:  python3 tools/build_arabic_pages.py
Needs: pip install playwright && playwright install chromium   (or a local Chrome)
"""
import asyncio, http.server, os, re, socketserver, sys, threading
from functools import partial

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from ar_meta import AR_META  # noqa: E402

BASE = 'https://www.futuredimensionsco.com/'
PORT = 8799
CHROME = os.environ.get('CHROME_PATH', '/usr/bin/google-chrome')


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = partial(Quiet, directory=ROOT)
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


RES = re.compile(r'\b(src|href)="(?!https?:|mailto:|tel:|#|/|data:|javascript:|\.\./|\./)([^"]+)"')


def fix_paths(html):
    def rep(m):
        attr, url = m.group(1), m.group(2)
        path = url.split('#')[0].split('?')[0]
        if path.endswith('.html') or path == '':
            return m.group(0)          # page links stay inside /ar/
        return f'{attr}="../{url}"'     # images, css, js, icons live at the root
    html = RES.sub(rep, html)
    html = re.sub(r"url\((['\"]?)(?!https?:|data:|/|\.\./|#)([^)'\"]+)\1\)", r"url(\1../\2\1)", html)
    return html


def fix_seo(html, page):
    title, desc = AR_META[page]
    url = BASE + 'ar/' + ('' if page == 'index.html' else page)
    html = re.sub(r'<html[^>]*>', '<html lang="ar" dir="rtl">', html, count=1)
    html = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', html, count=1, flags=re.S)
    html = re.sub(r'(<meta[^>]*name="description"[^>]*content=")[^"]*(")', rf'\g<1>{desc}\2', html)
    html = re.sub(r'(<meta[^>]*content=")[^"]*("[^>]*name="description")', rf'\g<1>{desc}\2', html)
    for prop, val in (('og:title', title), ('og:description', desc), ('og:url', url),
                      ('twitter:title', title), ('twitter:description', desc)):
        html = re.sub(rf'(<meta[^>]*(?:property|name)="{prop}"[^>]*content=")[^"]*(")', rf'\g<1>{val}\2', html)
        html = re.sub(rf'(<meta[^>]*content=")[^"]*("[^>]*(?:property|name)="{prop}")', rf'\g<1>{val}\2', html)
    html = re.sub(r'<link[^>]*rel="canonical"[^>]*>', f'<link rel="canonical" href="{url}"/>', html, count=1)
    if 'og:locale' not in html:
        html = html.replace('</head>', '<meta property="og:locale" content="ar_AR"/>\n</head>', 1)
    return html


async def build(pages):
    from playwright.async_api import async_playwright
    os.makedirs(os.path.join(ROOT, 'ar'), exist_ok=True)
    async with async_playwright() as p:
        kw = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        browser = await p.chromium.launch(args=['--no-sandbox'], **kw)
        ctx = await browser.new_context(viewport={'width': 1440, 'height': 900})
        await ctx.route('**/*googletagmanager*', lambda r: r.abort())
        await ctx.add_init_script("try{localStorage.setItem('fd_lang','ar')}catch(e){}")
        page = await ctx.new_page()
        for name in pages:
            await page.goto(f'http://127.0.0.1:{PORT}/{name}?fdbuild=1', wait_until='load')
            await page.wait_for_timeout(700)
            assert await page.evaluate('document.documentElement.lang') == 'ar', name
            html = '<!DOCTYPE html>\n' + await page.evaluate('document.documentElement.outerHTML')
            html = fix_seo(fix_paths(html), name)
            with open(os.path.join(ROOT, 'ar', name), 'w', encoding='utf-8') as f:
                f.write(html)
            print('built ar/' + name)
        await browser.close()


if __name__ == '__main__':
    pages = sorted(AR_META)
    httpd = serve()
    try:
        asyncio.run(build(pages))
    finally:
        httpd.shutdown()

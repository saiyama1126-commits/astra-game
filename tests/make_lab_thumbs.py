"""ラボ一覧の縮小画像（UX_LAB_THUMB）を，各実験室の実際の画面から作り直す．
実験室の見た目を変えたときに手元で実行する（自動テストでは実行しない）．
必要なもの：playwright（chromium），Pillow（WebP の書き出し）．
使い方：python tests/make_lab_thumbs.py   → index.html の `const UX_LAB_THUMB = {...};` の1行を書きかえる．"""
import asyncio, base64, io, json, pathlib, re
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX = ROOT / 'index.html'
SITE = 'https://saiyama1126-commits.github.io/astra-game/'
# 動かしている途中のほうが様子がわかる実験室（▶ 再生してから 1.3 秒後の画面を使う）
MID = {'motion', 'proj', 'energy', 'rigid', 'mom', 'circ', 'grav', 'cycle', 'rad', 'temp', 'cap', 'drop', 'shm', 'tank', 'ripple', 'wform', 'joule', 'oildrop', 'rutherford', 'vthrow', 'cavendish', 'work', 'wavefn', 'selfind', 'ac'}
BIG = """() => { const cs = [...document.querySelectorAll('#studyBody canvas')].filter(c => c.offsetParent);
  cs.sort((a, b) => b.width * b.height - a.width * a.height); return cs[0] ? cs[0].toDataURL('image/png') : null; }"""


def encode(png):
    im = Image.open(io.BytesIO(png)).convert('RGB'); W, H = im.size
    tw = min(W, int(H * 1.6)); th = int(tw / 1.6); x = (W - tw) // 2; y = (H - th) // 2
    im = im.crop((x, y, x + tw, y + th)).resize((320, 200), Image.LANCZOS)
    out = io.BytesIO(); im.save(out, 'WEBP', quality=72, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(out.getvalue()).decode()


async def main():
    html = INDEX.read_bytes(); thumbs = {}
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        p = await (await b.new_context(viewport={'width': 1180, 'height': 900})).new_page()
        async def deny(route): await route.abort()
        async def site(route): await route.fulfill(status=200, body=html, headers={'content-type': 'text/html; charset=utf-8'})
        await p.route(lambda u: u.startswith('https://') and 'github.io' not in u, deny)
        await p.route(lambda u: 'github.io' in u, site)
        await p.goto(SITE, wait_until='load'); await p.wait_for_timeout(700)
        await p.evaluate("() => document.getElementById('uxOpGo')?.click()")  # はじめての人向けのオープニングを閉じる
        for lab in await p.evaluate('() => Object.keys(LABS)'):
            await p.evaluate(f"() => showStudyLab('{lab}', true)"); await p.wait_for_timeout(500)
            if lab in MID:
                btn = await p.query_selector('#studyBody button:has-text("再生")')
                if btn: await btn.click(); await p.wait_for_timeout(1300)
            data = await p.evaluate(BIG)
            if data: thumbs[lab] = encode(base64.b64decode(data.split(',')[1]))
        await b.close()
    text = INDEX.read_text(encoding='utf-8')
    line = 'const UX_LAB_THUMB = ' + json.dumps(thumbs, ensure_ascii=False, separators=(',', ':')) + ';'
    text, n = re.subn(r'^const UX_LAB_THUMB = \{.*\};$', lambda m: line, text, count=1, flags=re.M)
    assert n == 1, 'UX_LAB_THUMB の行が見つかりません'
    INDEX.write_text(text, encoding='utf-8')
    print(f'{len(thumbs)} 個の縮小画像を書きかえました（{sum(len(v) for v in thumbs.values())} 文字）')

asyncio.run(main())

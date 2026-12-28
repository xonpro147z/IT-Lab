# Chụp tranh minh hoạ các chế độ từ mô hình và nhân vật của IT Island. node tools/ui-studio/serve.js & ; python3 tools/ui-studio/art.py [tên…]
import sys, base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = 'src/ic3/art/'; os.makedirs(OUT, exist_ok=True); ALL = {'solo': (960, 620), 'mastery': (960, 620), 'play': (960, 620), 'test': (960, 560), 'group': (960, 560), 'classic': (960, 620), 'team': (960, 620)}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for n in sys.argv[1:] or ALL:
        w, h = ALL[n]; g = b.new_page(viewport={'width': w * 2, 'height': h * 2}); g.on('pageerror', lambda e: print(n, str(e)[:300])); g.on('console', lambda m: m.type == 'error' and print(n, m.text[:200])); g.goto('http://127.0.0.1:8790/tools/ui-studio/art.html?s=' + n); g.wait_for_function('window.ok', timeout=60000)
        for l in ('bg', 'ch'):
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate("(l)=>layer(l)", l).split(',')[1]))).resize((w, h), Image.LANCZOS); im = im.convert('RGBA' if l == 'ch' else 'RGB'); im.save(f'{OUT}{n}-{l}.webp', quality=84, method=6); print(n, l, os.path.getsize(f'{OUT}{n}-{l}.webp') // 1024, 'KB')
        g.close()
    b.close()

# Kiểm 31 dự án Scratch trong Chrome thật: mã mẫu của mỗi bước phải đạt, mã của bước trước phải chưa đạt.
# Chạy: python3 tools/duan/thu_scratch.py http://127.0.0.1:8123 [thư mục ảnh] [id]   (cần playwright và một máy chủ tĩnh trỏ vào src/)
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        g = await b.new_page(viewport={'width': 1600, 'height': 900}); loi = []; g.on('pageerror', lambda e: loi.append(str(e)[:200]))
        await g.goto(sys.argv[1] + '/scratch/scratch.html?locale=vi#tu-do'); await g.wait_for_function('window.__scratch && window.__scratch.vm && document.querySelector("#boot.gone")', timeout=60000); await g.wait_for_timeout(1500)
        anh = sys.argv[2] if len(sys.argv) > 2 else ''; chi = sys.argv[3] if len(sys.argv) > 3 else ''; dat = tong = 0
        for d in await g.evaluate('__scratch.DU_AN.map((d) => [d.id, d.buoc.length])'):
            if chi and d[0] not in chi.split(','): continue
            for i in range(d[1]):
                r = await g.evaluate('''async ([id, i]) => { const S = __scratch, d = S.DU_AN.find((x) => x.id === id), o = [];
                  for (const k of [i, i - 1]) { await S.nap(await S.dungDuAn(d, k)); o.push(await S.chamBuoc(d, i)); } const t = (r) => r.ok ? 'ok' : r.thieu.map((x) => x.nv + ':' + x.b.k).join(',') + (r.sai || []).join(';') + r.chuaCo; return [o[0].ok, !o[1].ok, t(o[0]), t(o[1])]; }''', [d[0], i])
                tong += 1; dat += r[0] and r[1]
                if not (r[0] and r[1]): print('HỎNG', d[0], 'bước', i + 1, '| mẫu:', r[2], '| bước trước:', r[3], flush=True)
            if anh:
                await g.evaluate('async (id) => { const S = __scratch, d = S.DU_AN.find((x) => x.id === id); await S.nap(await S.dungDuAn(d, d.buoc.length - 1)); S.vm.greenFlag(); }', d[0]); await g.wait_for_timeout(1800); await g.locator('[class*="stage-wrapper_stage-canvas-wrapper"]').first.screenshot(path=f'{anh}/{d[0]}.png')
        print(f'{dat}/{tong} bước đạt; lỗi trang: {loi}'); await b.close()
asyncio.run(main())

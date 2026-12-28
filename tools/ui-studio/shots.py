#!/usr/bin/env python3
"""Tự chụp mọi màn hình trong studio. Cần: pip install playwright, Chrome.
  node tools/ui-studio/serve.js &   python3 tools/ui-studio/shots.py thu-muc [--size "1366 × 768"] [--only HUD,Hồ sơ] [--state '{"n":48,"long":1}']"""
import argparse, json, pathlib
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('out'); A.add_argument('--size', default='1366 × 768'); A.add_argument('--only', default=''); A.add_argument('--state', default='{}'); A.add_argument('--port', default='8790'); a = A.parse_args()
out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True); bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); s = b.new_page(); s.goto(f'http://127.0.0.1:{a.port}/')
    names, (w, h) = s.evaluate("async(z)=>{const m=await import('/tools/ui-studio/studio.js');return [Object.keys(m.SCREENS),m.SIZES[z]]}", a.size); s.close()
    for n in names:
        if a.only and n not in a.only.split(','): continue
        g = b.new_page(viewport={'width': w, 'height': h}); err = []; g.on('pageerror', lambda e: err.append(str(e)[:160]))
        url = g.goto(f'http://127.0.0.1:{a.port}/tools/ui-studio/kit.html') and g.evaluate("async([n,o])=>{const m=await import('/tools/ui-studio/studio.js'),s=m.SCREENS[n];return m.urlOf(s[1],{...o,...s[3]})}", [n, json.loads(a.state)])
        g.goto(f'http://127.0.0.1:{a.port}{url}')
        g.evaluate("async(n)=>{const m=await import('/tools/ui-studio/studio.js'),s=m.SCREENS[n];await m.ready(window,s[3]&&s[3].hold);await new Promise(r=>setTimeout(r,800));if(s[2])s[2](document);await new Promise(r=>setTimeout(r,3500))}", n)
        over = g.evaluate('document.documentElement.scrollWidth-innerWidth'); g.screenshot(path=str(out / f"{n.replace(' ', '-')}.png"), timeout=120000); g.close(); bad += bool(err) or over > 0
        print(('LOI ' if err or over > 0 else 'ok  ') + n, f'tran {over}px' if over > 0 else '', *err, flush=True)
raise SystemExit(bad)

# Đo sân 3D của ba trò thi trên trình duyệt không có card đồ hoạ: lượt vẽ, tam giác, bộ nhớ, rò rỉ khi đổi trò liên tục. KHÔNG đo FPS.
# node tools/ui-studio/serve.js & ; python3 tools/ui-studio/measure.py [số vòng đổi trò]
import sys, json
from playwright.sync_api import sync_playwright
N = int(sys.argv[1]) if len(sys.argv) > 1 else 10; U = 'http://127.0.0.1:8790/tools/ui-studio/show.html?fix&n=48'; out = {'may': 'SwiftShader, không GPU: không dùng để kết luận FPS', 'tinh': [], 'doiTro': []}
A = "B.setRope&&0||B.set&&B.set('3'.repeat(48),{phase:'question',qi:0,total:10,q:'Câu thử',time:20,left:9})"
R = "B.set(seats.map((_,i)=>100+i%20),{phase:'reveal',qi:0,max:1400})"; T = "B.setRope(.4)"
STEP = '(n)=>{const S=B.show;for(let i=0;i<n;i++)S.step(0.05,i<n-1)}'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'])
    for tier in (2, 1, 0):
        for m, js in (('bell', A), ('race', R), ('tug', T)):
            g = b.new_page(viewport={'width': 1366, 'height': 768}); g.goto(f'{U}&mode={m}&view=stage&tier={tier}'); g.wait_for_function('window.ok', timeout=90000); g.evaluate(js); g.evaluate(STEP, 200); i = g.evaluate('B.info()'); out['tinh'].append({'tro': m, 'muc': tier, 'luotVe': i['calls'], 'tamGiac': i['tris'], 'hinhKhoi': i['geo'], 'anh': i['tex']}); print(out['tinh'][-1], flush=True); g.close()
    g = b.new_page(viewport={'width': 1024, 'height': 576}); g.goto(f'{U}&mode=bell&view=me&tier=1'); g.wait_for_function('window.ok', timeout=90000)
    LOOP = """async(k)=>{ if(window.B){B.dispose();window.B=null} const F=[(await import('/src/ic3/world/bell3d.js')).createBell3D,(await import('/src/ic3/world/race3d.js')).createRace3D,(await import('/src/ic3/world/tug3d.js')).createTug3D]; let i=null;
      for(let j=0;j<3;j++){ const B=F[j](document.querySelector('#h'),{view:'me',tier:1}); await B.show.ready; B.show.fix=true; if(j<2){B.setSeats(seats,'p0'); j?B.set(seats.map(()=>100),{phase:'reveal',qi:0,max:1400}):B.set('2'.repeat(48),{phase:'question',qi:0,total:5,q:'x',time:9,left:5})} else {B.setTeams(seats.filter((_,i)=>i%2).map(s=>({id:s[0],name:s[1],look:s[2]})),seats.filter((_,i)=>!(i%2)).map(s=>({id:s[0],name:s[1],look:s[2]})))} for(let q=0;q<4;q++)B.show.step(.05); const r=B.show.V.r; B.dispose(); i={hinh:r.info.memory.geometries,anh:r.info.memory.textures,ct:r.info.programs.length} }
      gc(); return {vong:k,...i,heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(1),canvas:document.querySelectorAll('canvas').length} }"""
    for k in range(N): r = g.evaluate(LOOP, k + 1); out['doiTro'].append(r); print(r, flush=True)
    b.close()
json.dump(out, open('docs/screenshots-2.20/measure.json', 'w'), ensure_ascii=False, indent=1)

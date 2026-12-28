# Đo năm sân Sân chơi 2.21.1 trên trình duyệt không có card đồ hoạ: lượt vẽ, tam giác, rò rỉ khi đổi trò liên tục. KHÔNG đo FPS.
# node tools/ui-studio/serve.js & ; python3 tools/ui-studio/measure5.py [số vòng đổi trò]
import sys, json
from playwright.sync_api import sync_playwright
N = int(sys.argv[1]) if len(sys.argv) > 1 else 10; U = 'http://127.0.0.1:8790/tools/ui-studio/play5.html?n=48'; out = {'may': 'SwiftShader, không GPU: không dùng để kết luận FPS', 'tinh': [], 'doiTro': []}
FEED = """(m)=>{const T=teams.slice(0,4); if(m==='grid')return B.set({n:6,c:Array.from({length:36},(_,i)=>[i%5-1,i%4?'':['guard','double','hard','help','again','mystery'][(i/4|0)%6],0]),ph:'pick',cell:-1,vote:{}},T,[]);
 if(m==='summit')return B.set(seats,seats.map((_,i)=>i*14),seats.map((_,i)=>i%5?'n':'v').join(''),V?{pid:'p5'}:null); if(m==='safe')return B.set(seats,V?{pid:'p5',aim:'vua',aimName:'x'}:null);
 if(m==='energy')return B.set(seats,{p:seats.map((s,i)=>[Math.cos(i*2.4)*(9+i%7*3),Math.sin(i*2.4)*(9+i%5*2),0,3,0,0]),b:[],ev:[],st:[['',0],['t0',9],['',0],['',0],['',0]]},V?{pid:'p5',team:1}:null,T)}"""
STEP = '(n)=>{const S=B.show;for(let i=0;i<n;i++)S.step(0.05,i<n-1)}'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'])
    for tier in (2, 1, 0):
        for m in ('grid', 'summit', 'safe', 'energy'):
            for v in ('stage', 'me'):
                g = b.new_page(viewport={'width': 1366, 'height': 768}); g.goto(f'{U}&mode={m}&view={v}&tier={tier}'); g.wait_for_function('window.ok', timeout=90000); g.evaluate(f"window.V={'true' if v == 'me' else 'false'}"); g.evaluate(FEED, m); g.evaluate(STEP, 40); i = g.evaluate('B.info()'); r = {'tro': m, 'man': v, 'muc': tier, 'luotVe': i['calls'], 'tamGiac': i['tris']}; out['tinh'].append(r); print(r, flush=True); g.close()
    g = b.new_page(viewport={'width': 1024, 'height': 576}); g.goto(f'{U}&mode=grid&view=me&tier=1'); g.wait_for_function('window.ok', timeout=90000); g.evaluate('window.V=true')
    LOOP = """async([k,F])=>{ const f=eval(F),L=[['grid','grid3d','createGrid3D'],['summit','summit3d','createSummit3D'],['safe','vault3d','createVault3D'],['energy','energy3d','createEnergy3D'],['duel','tug3d','createTug3D']]; if(window.B){B.dispose();window.B=null} let i;
      for(const [m,file,fn] of L){ const M=await import('/src/ic3/world/'+file+'.js'); window.B=M[fn](document.querySelector('#h'),{view:'me',tier:1,duo:true}); await B.show.ready; B.show.fix=true; if(m==='duel'){B.setTeams([{id:'a',name:'a',look:{},me:true}],[{id:'b',name:'b',look:{}}])} else f(m); for(let j=0;j<6;j++)B.show.step(.05,j<5); i=B.show.info(); B.dispose(); window.B=null }
      gc(); return {vong:k,hinh:i.geo,anh:i.tex,heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(1),canvas:document.querySelectorAll('canvas').length} }"""
    for k in range(N): r = g.evaluate(LOOP, [k + 1, '(' + FEED + ')']); out['doiTro'].append(r); print(r, flush=True)
    b.close()
json.dump(out, open('docs/screenshots-2.21.1/measure.json', 'w'), ensure_ascii=False, indent=1)

# Kiểm các dự án trang web trong Chrome: mã mẫu mỗi bước phải đạt, bước trước phải chưa đạt. Cần playwright và máy chủ tĩnh http://127.0.0.1:8123 trỏ vào src/.
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=await b.new_page(viewport={'width':1100,'height':700})
    await g.goto('http://127.0.0.1:8123/common.css')
    r=await g.evaluate('''async()=>{const {WEB}=await import('/duan/kho-web.js'),{tepWeb}=await import('/duan/ma.js'),{buildDoc}=await import('/space/run/web.js');const L=[];let n=0;
    const chay=(f,t)=>new Promise(ok=>{const fr=document.createElement('iframe');fr.sandbox='allow-scripts allow-modals allow-forms';fr.style.cssText='width:900px;height:600px';const on=e=>{if(e.source===fr.contentWindow&&e.data.thl==='web'){if(e.data.type==='tests'){removeEventListener('message',on);fr.remove();ok(e.data.results)}else if(e.data.type==='error')L.push('ERR '+e.data.text)}};addEventListener('message',on);fr.srcdoc=buildDoc(f,t);document.body.append(fr);setTimeout(()=>{fr.remove();ok(null)},5000)});
    for(const p of WEB)for(let i=0;i<p.b.length;i++){n++;const t=p.b[i].js.map(([name,js])=>({name,js}));const r=await chay(tepWeb(p,i+1),t);if(!r||!r.every(x=>x.ok))L.push('SAI '+p.id+' '+(i+1)+' '+JSON.stringify(r));const q=await chay(i?tepWeb(p,i):{},t);if(q&&q.every(x=>x.ok))L.push('LOT '+p.id+' '+(i+1))}return [n,L]}''')
    print(r[0]); print('\n'.join(r[1])); await b.close()
asyncio.run(main())

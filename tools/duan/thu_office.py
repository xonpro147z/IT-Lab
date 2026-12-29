# Kiểm các dự án Office trong Chrome: mã mẫu mỗi bước phải đạt, bước trước phải chưa đạt. Cần playwright và máy chủ tĩnh http://127.0.0.1:8123 trỏ vào src/.
import asyncio,sys
from playwright.async_api import async_playwright
PG={'excel':'excel','word':'word','ppt':'powerpoint'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for app,pg in PG.items():
      g=await b.new_page(viewport={'width':1366,'height':768}); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200])); g.on('console',lambda m:er.append(m.text[:200]) if m.type in('error','warning') else None)
      await g.goto(f'http://127.0.0.1:8123/office/{pg}.html?new=1'); await g.wait_for_timeout(1200)
      r=await g.evaluate('''()=>{const out=[];let n=0;for(const ex of runner.exercises.filter(e=>e.duan)){runner.load(ex);ex.tasks.forEach((t,i)=>{n++;let a,b;try{a=t.why(api)}catch(e){a='LỖI '+e.message}if(a===true)out.push('LỌT '+ex.id+' '+(i+1)+' '+t.ten);try{t.lam(api)}catch(e){out.push('LÀM '+ex.id+' '+(i+1)+' '+e.message);return}if(runner.app!=='word')renderAll();try{b=t.why(api)}catch(e){b='LỖI '+e.message}if(b!==true)out.push('SAI '+ex.id+' '+(i+1)+' '+b)});const z=ex.tasks.map(t=>t.why(api)).findIndex(v=>v!==true);if(z>=0)out.push('CUỐI '+ex.id+' '+(z+1)+' '+ex.tasks[z].why(api))}return [n,out]}''')
      print(app,r[0],er[:5]); print('\n'.join(r[1]))
    await b.close()
asyncio.run(main())

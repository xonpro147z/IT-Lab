import { parse } from '../../vendor/acorn/acorn.js';
// Ghép HTML + CSS + JS của học sinh thành một trang xem trước (iframe sandbox, không truy cập được ứng dụng).
// Ghi lại console.log / lỗi và chạy bài kiểm tra ngay trong trang xem trước, gửi kết quả về qua postMessage.
const HOOK = `<script>(function(){var P=function(t,a){try{parent.postMessage({thl:'web',type:t,text:Array.prototype.map.call(a,function(x){try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};
['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){P(k,arguments);o.apply(console,arguments)}});
window.addEventListener('error',function(e){P('error',[e.message+(e.lineno?' (dòng '+e.lineno+')':'')])});})();<\/script>`;
// Chặn vòng lặp vô hạn: chèn một lần đếm giờ vào đầu thân mỗi vòng lặp. Trang xem trước chạy chung luồng với app nên không có cách nào khác để dừng nó.
// Mã sai cú pháp thì giữ nguyên để trình duyệt báo lỗi đúng dòng. Chèn trên cùng một dòng nên số dòng không đổi.
export function chanLap(js) {
  let cay; try { cay = parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; }
  const chen = [];
  (function di(n) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(di);
    if (/^(For|While|DoWhile)/.test(n.type || '')) { if (n.body.type === 'BlockStatement') chen.push([n.body.start + 1, '__lap();']); else chen.push([n.body.start, '{__lap();'], [n.body.end, '}']); }
    for (const k of Object.keys(n)) if (k !== 'type' && k !== 'start' && k !== 'end') di(n[k]);
  })(cay);
  return chen.sort((a, b) => b[0] - a[0] || (a[1] === '}' ? 1 : -1)).reduce((s, [i, t]) => s.slice(0, i) + t + s.slice(i), js);
}
const LAP = `<meta http-equiv="Content-Security-Policy" content="form-action 'none'"><script>(function(){var t=performance.now(),n=0;setInterval(function(){t=performance.now()},100);window.__lap=function(){if(++n%500===0&&performance.now()-t>2500){t=performance.now();throw new Error('Vòng lặp chạy quá lâu nên đã bị dừng. Kiểm tra điều kiện dừng của vòng lặp.')}}})();<\/script>`;
export function buildDoc(files, tests) {
  let html = files['index.html'] || '';
  const css = files['style.css'] || '', js = files['script.js'] || '';
  // bỏ các thẻ link/script trỏ tới style.css, script.js (đã nhúng trực tiếp)
  html = html.replace(/<link[^>]+href=["']style\.css["'][^>]*>/gi, '').replace(/<script[^>]+src=["']script\.js["'][^>]*>\s*<\/script>/gi, '');
  html = html.replace(/(<script(?![^>]*\bsrc=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (m, a, b, c) => a + chanLap(b) + c);
  const testScript = tests && tests.length ? `<script>window.addEventListener('load',function(){setTimeout(async function(){var T=${JSON.stringify(tests.map((t) => t.js))},R=[];
for(var i=0;i<T.length;i++){try{var f=new Function('return (async function(){'+T[i]+'})()');var v=await f();R.push(v===true?{ok:true}:{ok:false,msg:typeof v==='string'?v:''})}catch(e){R.push({ok:false,msg:'Lỗi khi kiểm tra: '+e.message})}}
parent.postMessage({thl:'web',type:'tests',results:R},'*')},60)});<\/script>` : '';
  const head = `<meta charset="utf-8">${LAP}${HOOK}<style>${css}</style>`;
  const tail = `<script>${chanLap(js).replace(/<\/script/gi, '<\\/script')}<\/script>${testScript}`;
  if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + head); else html = head + html;
  if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, tail + '</body>'); else html += tail;
  return '<!DOCTYPE html>' + html.replace(/^\s*<!DOCTYPE[^>]*>/i, '');
}

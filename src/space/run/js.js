// Chạy JavaScript của học sinh: worker nằm trong iframe sandbox (nguồn gốc riêng), không đọc được dữ liệu của app, dừng được ngay cả khi lặp vô hạn.
import './khoa.js'; // chỉ lấy hàm khoaMay để gửi vào worker, không chạy ở trang này
const LOI = `(${(() => {
  const send = (m) => self.postMessage(m); let total = 0, cut = false, lines = [], li = 0;
  const fmt = (x) => { if (typeof x === 'string') return x; if (x instanceof Error) return x.name + ': ' + x.message; try { return typeof x === 'object' && x !== null ? JSON.stringify(x) : String(x); } catch { return String(x); } };
  const out = (k, a) => { if (cut) return; const t = a.map(fmt).join(' ') + '\n'; total += t.length; if (total > 200000) { cut = true; send({ type: 'err', text: '\n[Dừng: chương trình in ra quá nhiều]\n' }); return; } send({ type: k, text: t }); };
  const con = {}; for (const k of ['log', 'info', 'debug']) con[k] = (...a) => out('out', a); con.warn = con.error = (...a) => out('err', a); con.table = (x) => out('out', [x]);
  self.onmessage = async (e) => {
    self.onmessage = null; lines = String(e.data.stdin || '').replace(/\r\n/g, '\n').split('\n'); self.console = con;
    self.prompt = () => (li < lines.length && !(li === lines.length - 1 && lines[li] === '') ? lines[li++] : null); self.alert = (x) => out('out', [x]);
    const t0 = performance.now(), end = (o) => send({ type: 'done', ms: Math.round(performance.now() - t0), ...o });
    self.addEventListener('unhandledrejection', (ev) => { ev.preventDefault(); end({ ok: false, error: fmt(ev.reason) }); });
    const AF = Object.getPrototypeOf(async function () {}).constructor; let f;
    try { f = new AF(e.data.code + '\n//# sourceURL=main.js'); } catch (er) { return end({ ok: false, error: er.name + ': ' + er.message }); }
    try { await f(); end({ ok: true }); } catch (er) { const m = String(er && er.stack || '').match(/main\.js:(\d+)/); end({ ok: false, error: fmt(er), line: m ? +m[1] - 2 : 0 }); } // AsyncFunction thêm 2 dòng ở đầu
  };
}).toString()})()`;
export class JsRunner {
  constructor() { this.ready = true; }
  async run(code, stdin = '', { timeoutMs = 8000, onOut } = {}) {
    this.stop();
    return new Promise((resolve) => {
      const fr = document.createElement('iframe'); fr.setAttribute('sandbox', 'allow-scripts'); fr.hidden = true;
      const src = JSON.stringify(`(${globalThis.khoaMay})();${LOI}`).replace(/</g, '\\u003c');
      fr.srcdoc = `<script>onmessage=function(e){onmessage=null;var w=new Worker(URL.createObjectURL(new Blob([${src}],{type:'text/javascript'})));w.onmessage=function(m){parent.postMessage({js:e.data.id,m:m.data},'*')};w.onerror=function(x){parent.postMessage({js:e.data.id,m:{type:'done',ok:false,error:x.message}},'*')};w.postMessage(e.data)}<\/script>`;
      const id = Math.random().toString(36).slice(2); let out = '', err = '';
      const finish = (r) => { clearTimeout(t); removeEventListener('message', on); fr.remove(); this.fin = null; resolve({ out, err, ms: 0, ...r, error: r.error || '' }); };
      const on = (e) => { if (e.source !== fr.contentWindow || !e.data || e.data.js !== id) return; const m = e.data.m; if (m.type === 'out') { out += m.text; onOut && onOut(m.text, 'out'); } else if (m.type === 'err') { err += m.text; onOut && onOut(m.text, 'err'); } else if (m.type === 'done') finish(m); };
      const t = setTimeout(() => finish({ ok: false, timeout: true, ms: timeoutMs, error: `Quá thời gian (${timeoutMs / 1000} giây). Có thể chương trình bị lặp vô hạn.` }), timeoutMs);
      this.fin = finish; addEventListener('message', on); fr.onload = () => fr.contentWindow.postMessage({ id, code, stdin }, '*'); document.body.appendChild(fr);
    });
  }
  stop() { if (this.fin) this.fin({ ok: false, stopped: true, error: 'Đã dừng chương trình.' }); }
}

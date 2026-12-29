export const bangChu = (t) => [t.cols, ...t.rows].map((r) => r.map((x) => (x === null ? 'NULL' : String(x))).join(' | ')).join('\n') + '\n';
export class SqlRunner {
  constructor() { this.seq = 0; this.spawn(); }
  spawn() { if (this.w) this.w.terminate(); this.ready = false; this.w = new Worker(new URL('./sql-worker.js', import.meta.url)); this.w.onmessage = (e) => { this.ready = true; if (this.p && e.data.id === this.p.id) this.finish(e.data); }; this.w.onerror = (e) => this.finish({ ok: false, error: 'Không chạy được SQL: ' + (e.message || '') }); }
  finish(r) { const p = this.p; if (!p) return; this.p = null; clearTimeout(p.t); const out = (r.tables || []).map(bangChu).join('\n'); p.res({ out, err: '', ms: 0, ...r, error: r.error || '' }); }
  run(code, setup = '', { timeoutMs = 10000 } = {}) {
    this.stop(); const id = ++this.seq;
    return new Promise((res) => { this.p = { id, res, t: setTimeout(() => { this.finish({ ok: false, timeout: true, error: 'Câu truy vấn chạy quá lâu nên đã bị dừng.' }); this.spawn(); }, timeoutMs) }; this.w.postMessage({ id, code, setup }); });
  }
  stop() { if (this.p) { this.finish({ ok: false, stopped: true, error: 'Đã dừng.' }); this.spawn(); } }
}

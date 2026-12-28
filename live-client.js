// Máy học sinh trong lớp học trực tiếp. Dùng chung cho desktop (ic3main.js) và trình duyệt (src/web/ipc.js) nên không gọi mô-đun nào của Node.
// ---------- phía máy học sinh (tiến trình chính): một kết nối cho cả ứng dụng, trang nào cũng nhận được ----------
class LiveClient {
  constructor(student, emit, host, ver) { Object.assign(this, { student, emit, info: { page: '', act: '', pg: null, help: false }, dev: Math.random().toString(36).slice(2, 12), host, ver, ack: 0, rev: 0, box: [], st: null, who: null, on: false, off: false }); this.loop(); }
  me() { const c = this.student.cred; return c ? String(c.u).toLowerCase() : this.guest && this.guest.name ? 'g:' + this.guest.name : null; }
  body(x) { return { ...this.info, dev: this.dev, host: this.host, ver: this.ver, ack: this.ack, have: this.box.reduce((m, c) => Math.max(m, c.id), this.ack), rev: this.rev, ...(this.guest || {}), ...x }; }
  set(x) { const o = JSON.stringify(this.info); Object.assign(this.info, x); if (o !== JSON.stringify(this.info)) this.ping(); }
  ping() { if (!this.t) this.t = setTimeout(() => { this.t = null; if (this.on) this.student.request('POST', '/api/live', this.body({ now: 1 }), 4000).catch(() => {}); }, 350); } // gộp thay đổi trong 0,35 giây
  seen(id) { if (id > this.ack) this.ack = id; this.box = this.box.filter((c) => c.id > this.ack); this.ping(); }
  view() { return { on: this.on, dup: !!this.dup, st: this.st, at: this.at, q: this.box, help: this.info.help }; }
  say() { this.emit(this.view()); }
  async loop() {
    const zz = (ms) => new Promise((r) => { const t = setTimeout(r, ms); t.unref?.(); }); let got = 0;
    while (!this.off) {
      const me = this.me(); if (me !== this.who) { this.who = me; Object.assign(this, { on: false, dup: false, st: null, box: [], rev: 0, first: true }); this.info.help = false; this.say(); }
      if (!me || !this.student.status().connected) { if (this.on) { this.on = false; this.say(); } await zz(1200); continue; }
      try {
        const r = await this.student.request('POST', '/api/live', this.body(this.first ? { first: 1 } : {}), 22000); if (me !== this.me()) continue; if (!r || !r.ok) throw new Error('x'); this.first = false;
        if (r.dup) { if (!this.dup) { this.dup = true; this.on = false; this.st = null; this.say(); } await zz(20000); continue; }
        const was = JSON.stringify([this.on, this.rev, this.box.length]); this.on = true; this.dup = false; this.rev = r.rev; this.st = r.st; this.at = Date.now(); for (const c of r.q || []) if (c.id > this.ack && !this.box.some((x) => x.id === c.id)) { this.box.push(c); if (c.t === 'help') this.info.help = false; }
        if (was !== JSON.stringify([this.on, this.rev, this.box.length])) this.say();
        const t = Date.now(); if (t - got < 100) await zz(100); got = t;
      } catch { if (this.on) { this.on = false; this.say(); } await zz(1500 + Math.random() * 1500); }
    }
  }
}
module.exports = { LiveClient };

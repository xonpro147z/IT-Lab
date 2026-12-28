// Thăm nhà bạn, chạy trên máy thầy cô. Nhà mặc định đóng: chỉ bạn cùng lớp được mời (hoặc nhà đang mở cho cả lớp) mới vào được.
// Khách chỉ gửi được vị trí, cảm xúc soạn sẵn và vuốt ve thú. Không có lệnh nào cho khách sửa nhà, tiêu Coin hay xem sổ của chủ.
// Máy chủ lọc lại bố cục bằng đúng home-data.js của học sinh, tính số món theo sổ Coin, rồi mới gửi cho khách.
const { esm } = require('./rt-match'), H = esm('home-data.js'), PET = esm('pet-data.js');
const MAX = 6, INV = 30000, GONE = 20000, EMO = ['wave', 'clap', 'heart', 'dance', 'cheer'], fin = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v * 100) / 100)) : 0);

class Houses {
  // S: RealtimeServer. eco(u) → { count(khoá), bg: [mã], rooms: [tên bài đã duyệt] } hoặc null
  constructor(S, eco = () => null) { this.S = S; this.eco = eco; this.M = new Map(); this.inv = new Map(); this.n = 0; }
  why(s) { return this.S.blocked(s.k, 'home') || (s.guest ? 'Em cần đăng nhập tài khoản để thăm nhà bạn.' : ''); }
  of(s) { return s.house ? this.M.get(s.house) : null; }
  people(h) { return [...h.in].map((p) => this.S.by(h.k, p)).filter((s) => s && s.c); }
  aud(h) { const L = this.people(h), o = this.S.by(h.k, h.p); if (o && o.c && !h.in.has(h.p)) L.push(o); return L; }
  // số món tối đa theo từng loại: một cái tặng theo cấp (máy chủ không biết cấp nên cho phép) cộng số đã mua trong sổ
  clean(u, d) { const E = this.eco(u), buy = (k) => (E ? E.count(k) : 0), n = (t) => (H.FURN[t].lv ? 1 : 0) + buy('furn:' + t); const c = H.cleanHome({ ...d, items: H.unpackItems(d && d.items) }, n, (k) => buy(k) > 0), s = (d && d.show) || {}; c.show = { lv: fin(s.lv, 1, 40) | 0 || 1, pass: fin(s.pass, 0, 99) | 0, arena: fin(s.arena, 0, 99) | 0, photo: !!s.photo, bg: E ? E.bg : [], rooms: E ? E.rooms : [], pets: PET.cleanPub(s.pets, (k) => buy(k) > 0) }; return c; }
  pack(h) { return { ...h.d, items: H.packItems(h.d.items) }; }
  who(h) { return this.people(h).map((s) => ({ p: s.p, n: s.n, L: s.L || undefined })); }
  state(h) { this.S.cast(this.aud(h), { t: 'hs', o: h.p, l: this.who(h), open: h.open, lock: h.lock }); }
  enter(h, s) { const cur = this.of(s); if (cur && cur !== h) this.leave(s); s.house = h.p; h.in.add(s.p); h.pos.delete(s.p); if (s.p !== h.p) this.S.send(s, { t: 'hin', o: h.p, n: h.n, L: h.L || undefined, d: this.pack(h) }); this.state(h); return {}; }
  leave(s, why) { const h = this.of(s); s.house = null; if (!h) return; h.in.delete(s.p); h.pos.delete(s.p); if (why && s.p !== h.p) this.S.send(s, { t: 'hout', why }); this.state(h); }
  close(h, why) { this.M.delete(h.p); for (const [k, v] of this.inv) if (v.h === h.p) this.end(k, 'gone'); for (const s of this.people(h)) { s.house = null; if (s.p !== h.p) this.S.send(s, { t: 'hout', why }); } this.S.roster(h.k); }
  closeAll(k, why) { for (const h of [...this.M.values()]) if (k === '*' || h.k === k) { this.close(h, why); const o = this.S.by(h.k, h.p); if (o) this.S.send(o, { t: 'hs', o: h.p, l: [], open: false, off: 1 }); } }
  end(k, why) { const v = this.inv.get(k); if (!v) return; this.inv.delete(k); const g = this.S.by(v.k, v.g); if (g) this.S.send(g, { t: 'hivx', o: v.h, why }); const o = this.S.by(v.k, v.h); if (o && why !== 'cancel') this.S.send(o, { t: 'hivr', p: v.g, n: v.gn, ok: why === 'yes', why }); }
  lost(s) { const h = this.of(s); if (h && s.p !== h.p) { h.in.delete(s.p); h.pos.delete(s.p); s.house = null; this.state(h); } const m = this.M.get(s.p); if (m) { m.dc = this.now(); m.in.delete(s.p); s.house = null; this.state(m); } for (const [k, v] of this.inv) if (v.g === s.p) this.end(k, 'gone'); }
  back(s) { const m = this.M.get(s.p); if (m) { m.dc = 0; this.state(m); } } // chủ nhà nối lại trong 20 giây: khách vẫn ở nguyên trong nhà
  now() { return Date.now(); }
  second() { const t = this.now(); for (const h of [...this.M.values()]) if (h.dc && t - h.dc > GONE) this.close(h, 'owner'); for (const [k, v] of this.inv) if (t - v.t > INV) this.end(k, 'late'); }
  // vị trí mọi người trong một nhà gửi gộp 5 lần mỗi giây, chỉ gửi ai vừa đổi
  tick() { for (const h of this.M.values()) { if (!h.pos.size || h.in.size < 2) continue; const L = []; for (const [p, q] of h.pos) if (q.d) { q.d = false; L.push([p, ...q.v]); } if (L.length) this.S.cast(this.people(h), { t: 'hh', l: L }, true); } }
  pos(s, d) { const h = this.of(s); if (!h) return; h.pos.set(s.p, { d: true, v: [fin(d.x, -H.ROOM.x, H.ROOM.x), fin(d.z, -H.ROOM.z, H.ROOM.z), fin(d.f, -7, 7), fin(d.m, 0, 2) | 0, d.g ? 1 : 0] }); }
  get cmd() { return CMD; }
}
const CMD = {
  // chủ nhà gửi nhà của mình lên. on: đang ở trong nhà; open: cho cả lớp vào không cần mời
  hset(s, d) {
    const w = this.why(s); if (w) return w; if (!d.d || typeof d.d !== 'object') return 'Thiếu dữ liệu nhà.'; let h = this.M.get(s.p); if (h && h.k !== s.k) { this.close(h, 'owner'); h = null; } const c = this.clean(s.u, d.d); if (!h) this.M.set(s.p, (h = { p: s.p, k: s.k, n: s.n, in: new Set(), pos: new Map(), v: 0, dc: 0, open: false, lock: false, ok: new Map() })); h.d = c; h.n = s.n; h.L = s.L; h.v++; const was = h.open; h.open = !!d.open; if (d.on && !h.in.has(s.p)) this.enter(h, s);
    const G = this.people(h).filter((x) => x.p !== s.p); if (G.length) this.S.cast(G, { t: 'hd', o: h.p, v: h.v, d: this.pack(h) }); if (was !== h.open) this.S.roster(s.k); this.state(h); return { v: h.v };
  },
  hleave(s) { this.leave(s); return {}; },
  hclose(s) { const h = this.M.get(s.p); if (h) this.close(h, 'close'); s.house = null; return {}; },
  hlock(s, d) { const h = this.M.get(s.p); if (!h) return 'Nhà chưa mở cửa.'; h.lock = !!d.on; if (h.lock) for (const [k, v] of this.inv) if (v.h === s.p) this.end(k, 'gone'); this.S.roster(s.k); this.state(h); return {}; },
  hinv(s, d) {
    const w = this.why(s); if (w) return w; const h = this.M.get(s.p), g = this.S.by(s.k, String(d.p)); if (!h) return 'Em mở cửa nhà trước đã nhé.'; if (h.lock) return 'Nhà đang khoá cửa.'; if (!g || g === s || !g.c || g.guest) return 'Bạn này không ở trong lớp lúc này.'; if (h.in.has(g.p)) return 'Bạn ấy đang ở trong nhà rồi.'; if (this.guests(h) >= MAX) return `Nhà đón tối đa ${MAX} khách cùng lúc.`; if (g.room && this.S.rooms.get(g.room) && this.S.rooms.get(g.room).ph === 'play') return 'Bạn ấy đang trong một trận.';
    const k = s.p + '>' + g.p, cl = 'h' + k, t = this.now(); if (this.inv.has(k)) return 'Đang chờ bạn ấy trả lời.'; if ((this.S.cool.get(cl) || 0) > this.S.clock()) return 'Chờ một chút rồi mời lại nhé.'; if ((g.block.get(s.p) || 0) > this.S.clock()) return 'Bạn ấy đang không nhận lời mời.'; this.S.cool.set(cl, this.S.clock() + 10000); this.inv.set(k, { h: s.p, g: g.p, gn: g.n, k: s.k, t }); this.S.send(g, { t: 'hiv', o: s.p, n: s.n, L: s.L || undefined }); return {};
  },
  hinvx(s, d) { this.end(s.p + '>' + String(d.p), 'cancel'); return {}; },
  hans(s, d) { const k = String(d.o) + '>' + s.p, v = this.inv.get(k); if (!v) return 'Lời mời đã hết hạn.'; const h = this.M.get(v.h); if (!d.ok) { this.S.cool.set('h' + k, this.S.clock() + 60000); this.end(k, 'no'); return {}; } const w = this.why(s) || (!h || h.lock ? 'Nhà vừa đóng cửa.' : this.guests(h) >= MAX ? 'Nhà đã đủ khách.' : ''); if (w) { this.end(k, 'gone'); return w; } this.end(k, 'yes'); return this.enter(h, s); },
  hgo(s, d) { const w = this.why(s); if (w) return w; const h = this.M.get(String(d.o)); if (!h || h.k !== s.k || h.p === s.p) return 'Bạn ấy chưa mở cửa nhà.'; if (h.in.has(s.p)) return {}; if (!h.open || h.lock) return 'Nhà này chỉ đón bạn được mời.'; if (this.guests(h) >= MAX) return 'Nhà đã đủ khách. Em quay lại sau nhé.'; if ((h.ok.get(s.p) || 0) > this.now()) return 'Chủ nhà đang muốn nghỉ một lát.'; return this.enter(h, s); },
  hkick(s, d) { const h = this.M.get(s.p); if (!h) return 'Nhà chưa mở cửa.'; for (const g of this.people(h)) if (g.p !== s.p && (d.all || g.p === d.p)) { h.ok.set(g.p, this.now() + 60000); this.leave(g, 'kick'); } return {}; },
  hemo(s, d) { const h = this.of(s); if (!h) return 'Em không ở trong nhà.'; if (!EMO.includes(d.e)) return 'Không có cảm xúc này.'; this.S.cast(this.people(h).filter((x) => x !== s), { t: 'he', p: s.p, e: d.e }); return {}; },
  hpet(s, d) { const h = this.of(s); if (!h || h.p === s.p) return 'Em không ở trong nhà bạn.'; const i = d.k; if (!Number.isInteger(i) || !h.d.show.pets[i]) return 'Không thấy bé này.'; this.S.cast(this.people(h).filter((x) => x !== s), { t: 'hp', p: s.p, i }); return {}; },
};
Houses.prototype.guests = function (h) { return [...h.in].filter((p) => p !== h.p).length; };
module.exports = { Houses, MAX };

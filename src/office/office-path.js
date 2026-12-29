// Lộ trình Office (Đồng → Bạc → Vàng), điểm thi thử MOS, sao thử thách tốc độ, và dự án thầy cô giao
// (kể cả dự án AI tạo theo "luật chấm" khai báo – không chạy mã lạ từ mạng).
const OfficeX = (() => {
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const APPS = { word: 'Word', excel: 'Excel', ppt: 'PowerPoint' };
  const TIERS = [[0.3, 'Đồng', '🥉', 100], [0.6, 'Bạc', '🥈', 200], [0.85, 'Vàng', '🥇', 400]];
  const PASS = 700;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const who = () => { const p = window.THLXP && THLXP.me && THLXP.me(); return p ? { name: p.name, cls: p.class || '', school: p.school || '' } : { name: (typeof Progress !== 'undefined' && Progress.student()) || '', cls: '', school: '' }; };
  const regular = (list) => list.filter((e) => !e.speed && !e.custom && !e.duan); // dự án có hướng dẫn không tính vào huy chương: mốc cũ giữ nguyên
  const doneOf = (app, e) => { const r = typeof Progress !== 'undefined' && Progress.get(app, e.id); return !!r && r.score === r.max; };

  const API = {
    APPS, TIERS, PASS, who, esc, regular,
    stars: (id) => get('thl.office.stars', {})[id] || 0,
    bestTime: (id) => get('thl.office.time', {})[id] || 0,
    setTime(id, s) { const T = get('thl.office.time', {}); if (!T[id] || s < T[id]) { const old = T[id] || 0; T[id] = s; set('thl.office.time', T); return old || -1; } return 0; }, // >0: nhanh hơn kỉ lục cũ; -1: lần đầu
    setStars(id, n) { const S = get('thl.office.stars', {}); if (n > (S[id] || 0)) { S[id] = n; set('thl.office.stars', S); return true; } return false; },
    mosList: (app) => get('thl.office.mos', []).filter((x) => !app || x.app === app),
    addMos(r) { const L = get('thl.office.mos', []); L.push(r); set('thl.office.mos', L.slice(-200)); },
    mosBest: (app) => Math.max(0, ...API.mosList(app).map((x) => x.score)),
    // trạng thái lộ trình của một ứng dụng: list = toàn bộ dự án của ứng dụng đó
    status(app, list) {
      const reg = regular(list), n = reg.length, done = reg.filter((e) => doneOf(app, e)).length;
      const need = TIERS.map(([k]) => Math.ceil(k * n));
      const speed = list.filter((e) => e.speed), speedOk = speed.some((e) => API.stars(e.id) >= 2), mos = API.mosBest(app);
      let tier = 0;
      if (done >= need[0]) tier = 1;
      if (tier === 1 && done >= need[1] && (speedOk || !speed.length)) tier = 2;
      if (tier === 2 && done >= need[2] && mos >= PASS) tier = 3;
      const miss = [];
      if (tier < 3) {
        const k = tier; if (done < need[k]) miss.push(`hoàn thành trọn vẹn ${need[k] - done} dự án nữa`);
        if (k === 1 && speed.length && !speedOk) miss.push('đạt ⭐⭐ một thử thách tốc độ');
        if (k === 2 && mos < PASS) miss.push(`thi thử MOS đạt ${PASS}/1000`);
      }
      return { app, n, done, need, tier, speedOk, mos, next: tier < 3 ? `${TIERS[tier][2]} ${TIERS[tier][1]}: ${miss.join(', ')}` : 'Đã đạt cấp cao nhất 🥇' };
    },
    // nhận huy hiệu (lưu vào hồ sơ HS) + XP thưởng; trả về tên các huy hiệu vừa nhận
    reward(app, tier) {
      const got = []; if (!window.THLXP || !THLXP.badge) return got;
      for (let t = 1; t <= tier; t++) if (THLXP.badge(`off-${app}-${t}`)) { const [, n, ic, xp] = TIERS[t - 1]; got.push(`${ic} ${APPS[app]} ${n}`); THLXP.award('quest', xp, `Huy hiệu ${APPS[app]} ${n}`); }
      if (tier === 3) THLXP.badge('off-gold');
      return got;
    },
    has: (id) => { const p = window.THLXP && THLXP.me && THLXP.me(); return !!(p && p.badges && p.badges[id]); },
    // gửi kết quả về máy giáo viên (mạng LAN / hộp thư chờ) – giáo viên thấy em kẹt ở nhiệm vụ nào, mất bao lâu
    async submit(rec) {
      const w = who(); if (!w.name || !(window.desktop && window.desktop.ic3 && window.desktop.ic3.submit)) return null;
      try { return await window.desktop.ic3.submit({ name: w.name, class: w.cls, school: w.school, level: 0, mode: 'office', domains: {}, qids: [], at: Date.now(), ...rec }); } catch { return null; }
    },
    // ----- dự án thầy cô giao (lưu từ trang Ôn luyện / Trang chủ khi nhận đề) -----
    asg: () => get('thl.office.asg', []),
    custom(app, makeSlide) { const out = []; for (const s of API.asg()) for (const d of s.officeCustom || []) if (d && d.app === app) { try { out.push(API.compile(d, makeSlide)); } catch (e) { console.warn('dự án lỗi', e); } } return out; },
    compile(d, makeSlide) {
      const id = 'c_' + String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
      const rules = d.app === 'word' ? W : d.app === 'excel' ? X : P;
      const tasks = (d.tasks || []).slice(0, 12).filter((t) => t && t.r && rules[t.r.t]).map((t) => ({ text: rich(t.text), hint: t.hint ? String(t.hint).slice(0, 200) : null, check: (a) => !!rules[t.r.t](a, t.r) }));
      let start;
      if (d.app === 'word') start = (d.start || []).slice(0, 40).map((l) => `<p>${esc(l) || '<br>'}</p>`).join('');
      else if (d.app === 'excel') { const cells = {}; for (const [k, v] of Object.entries((d.start && d.start.cells) || {})) if (/^[A-Z]{1,2}\d{1,3}$/.test(k)) cells[k] = String(v).slice(0, 200); start = { cells, styles: d.start && /^[A-Z]{1,2}\d{1,3}:[A-Z]{1,2}\d{1,3}$/.test(d.start.head || '') ? { [d.start.head]: { b: 1, al: 'center', fill: '#d9e1f2' } } : {} }; }
      else start = () => ({ theme: 'office', slides: (d.start || []).slice(0, 15).map((s, i) => makeSlide(i ? 'titleContent' : 'title', i ? { title: String(s.title || ''), body: String(s.body || '') } : { title: String(s.title || ''), subtitle: String(s.body || '') })) });
      return { id, custom: true, title: '📌 ' + String(d.title || 'Dự án của thầy cô').slice(0, 80), intro: String(d.intro || 'Dự án thầy cô giao.').slice(0, 300), skills: ['Thầy cô giao'], start, tasks };
    },
  };

  // ----- luật chấm khai báo cho dự án AI/thầy cô tạo -----
  const C = { red: (c) => c && c[0] > 170 && c[1] < 90 && c[2] < 90, blue: (c) => c && c[2] > 150 && c[0] < 90, green: (c) => c && c[1] > 100 && c[0] < 120 && c[2] < 120, yellow: (c) => c && c[0] > 200 && c[1] > 180 && c[2] < 120, white: (c) => c && c[0] > 230 && c[1] > 230 && c[2] > 230, black: (c) => c && c[0] < 90 && c[1] < 90 && c[2] < 90 };
  const col = (v) => C[String(v || '').toLowerCase()] || (() => false);
  const blk = (a, p) => a.block(String(p || ''));
  const W = {
    bold: (a, r) => a.all(r.p, (cs) => a.bold(cs)), italic: (a, r) => a.all(r.p, (cs) => a.italic(cs)), underline: (a, r) => a.all(r.p, (cs, el) => a.underline(cs, el)),
    size: (a, r) => a.all(r.p, (cs) => a.pt(cs) === +r.v), color: (a, r) => a.all(r.p, (cs) => col(r.v)(a.rgb(cs.color))),
    highlight: (a, r) => { const n = a.nodes(r.p); return n.length > 0 && n.every((el) => C.yellow(a.bg(el))); },
    font: (a, r) => a.all(r.p, (cs) => cs.fontFamily.toLowerCase().includes(String(r.v).toLowerCase())),
    align: (a, r) => { const b = blk(a, r.p); const t = b ? getComputedStyle(b).textAlign : ''; return r.v === 'left' ? /left|start/.test(t) : t === r.v; },
    heading: (a, r) => { const b = blk(a, r.p); return !!b && b.tagName === 'H' + (+r.v || 1); }, title: (a, r) => { const b = blk(a, r.p); return !!b && b.classList.contains('title'); },
    bullet: (a, r) => { const b = blk(a, r.p); return !!b && b.tagName === 'LI' && !!b.closest('ul'); }, number: (a, r) => { const b = blk(a, r.p); return !!b && b.tagName === 'LI' && !!b.closest('ol'); },
    replace: (a, r) => { const t = a.text(); return !t.includes(r.p) && t.includes(r.v); }, cols: (a, r) => a.L.cols === +r.v, orient: (a, r) => a.L.orient === r.v,
    picture: (a) => !!a.body.querySelector('img'), table: (a, r) => { const t = a.body.querySelector('table'); return !!t && t.rows.length >= (+r.v || 2); },
  };
  const err = (v) => typeof v === 'string' && v.startsWith('#');
  const X = {
    formula: (a, r) => a.isF(r.c) && a.formula(r.c).includes(String(r.v || '').toUpperCase()) && !err(a.val(r.c)),
    value: (a, r) => { const v = a.val(r.c); return typeof r.v === 'number' ? a.near(v, r.v, 0.01) : String(v).trim().toLowerCase() === String(r.v).trim().toLowerCase(); },
    bold: (a, r) => a.range(r.c).every((x) => a.style(x).b), italic: (a, r) => a.range(r.c).every((x) => a.style(x).i), fill: (a, r) => a.range(r.c).every((x) => a.style(x).fill),
    merge: (a, r) => a.merged(r.c), dec: (a, r) => a.range(r.c).every((x) => a.style(x).dec === +r.v),
    fmt: (a, r) => a.range(r.c).every((x) => (r.v === 'money' ? ['currency', 'accounting'].includes(a.style(x).fmt) : a.style(x).fmt === r.v)),
    border: (a, r) => a.range(r.c).every((x) => { const s = a.style(x); return s.bt && s.bb && s.bl && s.br; }),
    chart: (a, r) => a.S.charts.some((c) => !r.v || c.type === r.v), cond: (a) => a.S.cond.length > 0, width: (a, r) => a.colW(String(r.c).replace(/\d+/g, '')) >= (+r.v || 100),
  };
  const sl = (a, r) => Math.max(0, (+r.s || 1) - 1);
  const re = (v) => new RegExp(String(v || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const P = {
    slides: (a, r) => a.P.slides.length >= +r.v, title: (a, r) => a.findSlide(re(r.v)) >= 0,
    transition: (a, r) => (r.s === 'all' ? a.P.slides.every((s) => s.transition && s.transition !== 'none') : !!a.P.slides[sl(a, r)] && a.P.slides[sl(a, r)].transition !== 'none'),
    anim: (a, r) => a.els(sl(a, r), (e) => !!e.anim).length > 0, layout: (a, r) => !!a.P.slides[sl(a, r)] && a.P.slides[sl(a, r)].layout === r.v,
    shape: (a, r) => a.els(sl(a, r), (e) => e.type === 'shape').length > 0, image: (a) => a.P.slides.some((s, i) => a.els(i, (e) => e.type === 'image').length > 0),
    theme: (a) => a.P.theme !== 'office', notes: (a, r) => !!a.P.slides[sl(a, r)] && (a.P.slides[sl(a, r)].notes || '').toLowerCase().includes(String(r.v || '').toLowerCase()),
    bg: (a, r) => !!a.P.slides[sl(a, r)] && !!a.P.slides[sl(a, r)].bg, size: (a, r) => { const L = a.els(sl(a, r), (e) => e.ph === (r.ph || 'title')); return L.length > 0 && L.every((e) => e.st.fontSize === +r.v); },
    color: (a, r) => { const L = a.els(sl(a, r), (e) => e.ph === 'title'); return L.length > 0 && L.every((e) => col(r.v)(a.rgb(e.st.color))); },
  };
  API.RULES = { word: Object.keys(W), excel: Object.keys(X), ppt: Object.keys(P) };
  return API;
})();

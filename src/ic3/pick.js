// Bộ chia đề dùng chung cho Thi thử, luyện theo chủ đề và mọi trò chơi.
// Luật: (1) mỗi chủ đề góp số câu đều nhau, (2) đủ dạng câu, (3) ưu tiên câu chưa gặp và câu từng làm sai,
// (4) hai câu liền nhau khác chủ đề / khác dạng, (5) vị trí đáp án đúng rải đều – bấm mãi một ô không thắng được.
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const whoOf = (me) => (me ? (me.name + '|' + me.class).toLowerCase() : '');
// ---- câu đã gặp (theo từng em trên máy này) ----
const seenKey = (who) => 'thl.qseen.' + (who || '');
const load = (who) => { try { return JSON.parse(localStorage.getItem(seenKey(who))) || {}; } catch { return {}; } };
export function noteSeen(who, qs) {
  const S = load(who), now = Date.now(); for (const q of qs) if (q.id) S[q.id] = now;
  const k = Object.keys(S); if (k.length > 600) k.sort((a, b) => S[a] - S[b]).slice(0, k.length - 500).forEach((x) => delete S[x]);
  try { localStorage.setItem(seenKey(who), JSON.stringify(S)); } catch {}
}

// chia n câu cho các nhóm: đều nhau, nhóm thiếu câu thì phần dư chuyển sang nhóm khác
export function quota(sizes, n) {
  const out = sizes.map(() => 0); let left = Math.min(n, sizes.reduce((a, b) => a + b, 0));
  while (left > 0) { const open = shuffle(sizes.map((_, i) => i).filter((i) => out[i] < sizes[i])).sort((a, b) => out[a] - out[b]); for (const i of open) { if (!left) break; if (out[i] > Math.min(...open.map((j) => out[j]))) continue; out[i]++; left--; } }
  return out;
}

const kindOf = (q) => q.k || q.t || 'one';
// rút n câu từ pool. who: mã học sinh; wrong: sổ tay câu sai {id: số lần}
export function pickQs(pool, n, { who = '', wrong = {}, now = Date.now() } = {}) {
  n = Math.min(n || pool.length, pool.length); const seen = load(who), G = new Map();
  for (const q of pool) { const g = String(q.d || q._set || ''); if (!G.has(g)) G.set(g, []); G.get(g).push(q); }
  const groups = [...G.values()], take = quota(groups.map((g) => g.length), n), kindN = {}, kindAll = {}, base = new Set(), out = [];
  for (const q of pool) kindAll[kindOf(q)] = (kindAll[kindOf(q)] || 0) + (q.k === 'yn' ? 0.35 : 1); // một câu Đúng/Sai tách ra nhiều ý: không để loại này lấn át
  groups.forEach((g, gi) => {
    const left = new Map(g.map((q) => { const t = seen[q.id]; return [q, (t ? 1 + 1 / (1 + (now - t) / 36e5) : 0) - (wrong[q.id] && !(now - t < 6e5) ? 0.8 : 0) + Math.random() * 0.4]; }));
    for (let i = 0; i < take[gi]; i++) {
      let best = null, bc = Infinity;
      for (const [q, c] of left) { const k = kindOf(q), v = c + ((kindN[k] || 0) / kindAll[k]) * 1.5 + (q.id && base.has(q.id) ? 3 : 0); if (v < bc) { bc = v; best = q; } }
      left.delete(best); kindN[kindOf(best)] = (kindN[kindOf(best)] || 0) + 1; if (best.id) base.add(best.id); out.push(best);
    }
  });
  return spread(out);
}
// xếp lại để hai câu liền nhau khác chủ đề (rồi tới khác dạng, khác câu gốc)
export function spread(qs) {
  const left = shuffle(qs), out = []; const cnt = {}; for (const q of left) cnt[q.d] = (cnt[q.d] || 0) + 1;
  while (left.length) { const p = out[out.length - 1]; let bi = 0, bc = Infinity;
    left.forEach((q, i) => { const c = (p ? (p.d === q.d ? 4 : 0) + (kindOf(p) === kindOf(q) ? 1 : 0) + (p.id && p.id === q.id ? 8 : 0) : 0) - (cnt[q.d] / left.length) * 3; if (c < bc) { bc = c; bi = i; } });
    const [q] = left.splice(bi, 1); cnt[q.d]--; out.push(q); }
  return out;
}
// trộn phương án, đáp án đúng rơi đều vào các ô; câu Đúng/Sai giữ thứ tự quen thuộc
export function mixOptions(qs) {
  const bag = {};
  return qs.map((q) => {
    const n = (q.o || []).length; if (n < 2 || q.k === 'yn' || typeof q.a !== 'number') return q;
    if (!bag[n] || !bag[n].length) bag[n] = shuffle([...Array(n).keys()]);
    const at = bag[n].pop(), o = shuffle(q.o.filter((_, i) => i !== q.a)); o.splice(at, 0, q.o[q.a]); return { ...q, o, a: at };
  });
}

// ---- đổi mọi dạng câu chữ sang dạng "chọn 1 trong 2–4 ô" cho các trò chơi nhanh ----
const str = (x) => typeof x === 'string' && x.trim() !== '';
const four = (o, a) => { if (o.length <= 4) return { o: o.slice(), a }; const w = shuffle(o.map((_, i) => i).filter((i) => i !== a)).slice(0, 3); return { o: [o[a], ...w.map((i) => o[i])], a: 0 }; };
// “Hai việc nào nên…? (Chọn 2)” → “Việc nào nên…?”
const oneOf = (t) => { t = String(t).replace(/\s*\(chọn[^)]*\)/i, ''); const m = t.match(/^(?:Hai|Ba)\s+(\S)(.*)$/s); return m ? m[1].toUpperCase() + m[2] : t + ' (Chọn 1 ý đúng)'; };
export function poolFrom(list) {
  const out = [];
  for (const q of list || []) {
    if (!q || q.img || q.media) continue;
    const B = { id: q.id, d: q.d, e: q.e }; if (q._set) B._set = q._set;
    const add = (k, text, o, a) => { if (o.length >= 2 && o.every(str) && o[a] !== undefined && new Set(o).size === o.length) out.push({ ...B, k, q: text, ...four(o, a) }); };
    if ((q.t === 'one' || q.t === 'drop') && Array.isArray(q.o)) add('one', q.q, q.o, q.a);
    if (q.t === 'yesno' && Array.isArray(q.s)) q.s.forEach((s, i) => str(s) && out.push({ ...B, k: 'yn', q: (/^Các phát biểu/.test(q.q) ? '' : String(q.q).replace(/[\s,–-]*(các )?(phát biểu|nhận định)( sau)? đúng hay sai\??$/i, '').trim() + ' ▸ ') + 'Đúng hay sai? ' + s, o: ['Đúng', 'Sai'], a: q.a[i] ? 0 : 1 }));
    if (q.t === 'match' && Array.isArray(q.L) && Array.isArray(q.R) && Array.isArray(q.a) && new Set(q.R).size >= 3) q.L.forEach((l, i) => { const r = [...new Set(q.R)]; if (str(l)) add('match', `${q.q} “${l}” đi với ý nào?`, r, r.indexOf(q.R[q.a[i]])); });
    if (q.t === 'order' && Array.isArray(q.items) && q.items.length >= 3) add('order', `${q.q} Mục nào đứng ĐẦU TIÊN?`, q.items, 0);
    if (q.t === 'multi' && Array.isArray(q.o) && Array.isArray(q.a)) { const w = q.o.filter((_, i) => !q.a.includes(i)), r = q.o[q.a[0]]; if (w.length >= 2 && str(r)) add('multi', oneOf(q.q), [r, ...w.slice(0, 3)], 0); }
  }
  return out;
}

// Đọc tệp PowerPoint (.pptx) thành mô hình slide để trình chiếu NGAY TRONG APP, giữ:
// vị trí/kích thước/màu/chữ/ảnh/bảng, hiệu ứng xuất hiện từng đối tượng (theo cú bấm) và hiệu ứng chuyển trang.
// Đơn vị: point (1/72 inch) – 1 EMU = 1/12700 pt.
// shortcut: không dựng biểu đồ (chart), đường chuyển động (motion path), SmartArt chỉ lấy bản vẽ dự phòng – đủ cho bài giảng thông thường.
const E = (v) => (+v || 0) / 12700;
const kid = (el, n) => (el ? [...el.children].find((c) => c.localName === n) : null);
const kids = (el, n) => (el ? [...el.children].filter((c) => !n || c.localName === n) : []);
const path = (el, p) => p.split('/').reduce((e, n) => kid(e, n), el);
const att = (el, a, d = null) => (el && el.hasAttribute(a) ? el.getAttribute(a) : d);
const dir = (p) => p.slice(0, p.lastIndexOf('/') + 1);
const join = (base, rel) => { const out = (dir(base) + rel).split('/'); const st = []; for (const x of out) { if (x === '..') st.pop(); else if (x !== '.') st.push(x); } return st.join('/'); };

// ---------- màu ----------
const PRST = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', orange: 'FFA500' };
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function rgb(h, s, l) { if (!s) return [l, l, l].map((x) => Math.round(x * 255)); const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map((x) => Math.round(x * 255)); }
function color(el, T) { // el: phần tử chứa màu (srgbClr / schemeClr …) hoặc solidFill
  if (!el) return null;
  const c = el.localName === 'solidFill' ? el.firstElementChild : el; if (!c) return null;
  let hex = null;
  if (c.localName === 'srgbClr') hex = att(c, 'val');
  else if (c.localName === 'schemeClr') { let k = att(c, 'val'); k = T.map[k] || k; hex = T.clr[k]; }
  else if (c.localName === 'sysClr') hex = att(c, 'lastClr', '000000');
  else if (c.localName === 'prstClr') hex = PRST[att(c, 'val')] || '000000';
  else if (c.localName === 'scrgbClr') hex = [att(c, 'r'), att(c, 'g'), att(c, 'b')].map((v) => Math.round((+v / 100000) * 255).toString(16).padStart(2, '0')).join('');
  if (!hex) return null;
  let [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), a = 1;
  for (const m of kids(c)) {
    const v = +att(m, 'val', 0) / 100000; let [h, s, l] = hsl(r, g, b);
    if (m.localName === 'lumMod') l *= v; else if (m.localName === 'lumOff') l += v; else if (m.localName === 'alpha') { a = v; continue; }
    else if (m.localName === 'tint') { [r, g, b] = [r, g, b].map((x) => Math.round(x + (255 - x) * (1 - v))); continue; } else if (m.localName === 'shade') { [r, g, b] = [r, g, b].map((x) => Math.round(x * v)); continue; }
    else if (m.localName === 'satMod') s *= v; else continue;
    [r, g, b] = rgb(h, Math.min(1, s), Math.max(0, Math.min(1, l)));
  }
  return a < 1 ? `rgba(${r},${g},${b},${a.toFixed(2)})` : `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
function fillOf(spPr, T, rel) {
  if (!spPr) return undefined;
  if (kid(spPr, 'noFill')) return null;
  const sf = kid(spPr, 'solidFill'); if (sf) return { c: color(sf, T) };
  const gf = kid(spPr, 'gradFill'); if (gf) { const st = kids(path(gf, 'gsLst'), 'gs').map((g) => `${color(g.firstElementChild, T)} ${+att(g, 'pos', 0) / 1000}%`); const ang = +att(kid(gf, 'lin'), 'ang', 5400000) / 60000; return st.length ? { g: `linear-gradient(${ang + 90}deg, ${st.join(', ')})` } : undefined; }
  const bf = kid(spPr, 'blipFill'); if (bf) { const id = att(path(bf, 'blip'), 'r:embed'); return id && rel(id) ? { img: rel(id) } : undefined; }
  return undefined;
}

// ---------- bối cảnh tệp ----------
export function parsePptx(xml, media) {
  const P = new DOMParser(), cache = {};
  const doc = (p) => cache[p] || (cache[p] = xml[p] ? P.parseFromString(xml[p], 'application/xml').documentElement : null);
  const rels = (p) => { const r = doc(dir(p) + '_rels/' + p.slice(p.lastIndexOf('/') + 1) + '.rels'), m = {}; for (const x of kids(r, 'Relationship')) m[att(x, 'Id')] = { t: att(x, 'Target'), type: att(x, 'Type') || '', ext: att(x, 'TargetMode') === 'External' }; return m; };
  const pres = doc('ppt/presentation.xml'), sz = path(pres, 'sldSz');
  const W = E(att(sz, 'cx', 12192000)), H = E(att(sz, 'cy', 6858000));
  const pr = rels('ppt/presentation.xml');
  const order = kids(path(pres, 'sldIdLst'), 'sldId').map((s) => join('ppt/presentation.xml', pr[att(s, 'r:id')].t));
  const defTxt = path(pres, 'defaultTextStyle');
  const used = new Set(); // ảnh thực sự dùng
  const slides = [];
  for (const sp of order) {
    try { slides.push(slide(sp)); } catch (e) { console.warn('slide lỗi', sp, e); slides.push({ els: [], steps: [], bg: { c: '#fff' }, err: String(e.message || e) }); }
  }
  return { w: W, h: H, slides, media: [...used] };

  function theme(master) {
    const mr = rels(master), tp = Object.values(mr).find((x) => /theme$/.test(x.type)); const th = tp && doc(join(master, tp.t));
    const clr = {}; for (const c of kids(path(th, 'themeElements/clrScheme'))) { const v = c.firstElementChild; clr[c.localName] = v && (att(v, 'val') && v.localName === 'srgbClr' ? att(v, 'val') : att(v, 'lastClr', att(v, 'val'))); }
    const fs = path(th, 'themeElements/fontScheme'), font = { maj: att(path(fs, 'majorFont/latin'), 'typeface', 'Calibri Light'), min: att(path(fs, 'minorFont/latin'), 'typeface', 'Calibri') };
    const cm = path(doc(master), 'clrMap'), map = {}; if (cm) for (const a of cm.attributes) map[a.name] = a.value;
    return { clr, font, map: { bg1: map.bg1 || 'lt1', tx1: map.tx1 || 'dk1', bg2: map.bg2 || 'lt2', tx2: map.tx2 || 'dk2' } };
  }
  function slide(sp) {
    const sr = rels(sp), lp = join(sp, Object.values(sr).find((x) => /slideLayout$/.test(x.type)).t), lr = rels(lp);
    const mp = join(lp, Object.values(lr).find((x) => /slideMaster$/.test(x.type)).t), T = theme(mp);
    const S = doc(sp), L = doc(lp), M = doc(mp);
    const relImg = (file, R) => (id) => { const r = R[id]; if (!r || r.ext) return null; const p = join(file, r.t); if (!media[p]) return null; used.add(p); return p; };
    const ctx = { T, L, M, lp, mp, txStyles: path(M, 'txStyles') };
    // nền
    const bgOf = (d, file, R) => { const bg = path(d, 'cSld/bg'); if (!bg) return null; const bp = kid(bg, 'bgPr'); if (bp) return fillOf(bp, T, relImg(file, R)) || null; const br = kid(bg, 'bgRef'); return br ? { c: color(br.firstElementChild, T) } : null; };
    const bg = bgOf(S, sp, sr) || bgOf(L, lp, lr) || bgOf(M, mp, rels(mp)) || { c: '#ffffff' };
    const els = [];
    const showM = (d) => att(path(d, 'cSld'), 'showMasterSp') !== '0' && att(d, 'showMasterSp') !== '0';
    if (showM(S) && showM(L)) els.push(...shapes(path(M, 'cSld/spTree'), mp, rels(mp), ctx, 'm'));
    if (showM(S)) els.push(...shapes(path(L, 'cSld/spTree'), lp, lr, ctx, 'l'));
    els.push(...shapes(path(S, 'cSld/spTree'), sp, sr, ctx, 's'));
    return { bg, els, steps: anims(S), tr: trans(S), notes: notes(sr, sp) };
  }
  function notes(sr, sp) { const n = Object.values(sr).find((x) => /notesSlide$/.test(x.type)); if (!n) return ''; const d = doc(join(sp, n.t)); return d ? [...d.getElementsByTagNameNS('*', 't')].map((t) => t.textContent).join(' ').slice(0, 2000) : ''; }

  // ---------- hình ----------
  function phOf(sp) { const ph = path(sp, 'nvSpPr/nvPr/ph') || path(sp, 'nvPicPr/nvPr/ph') || path(sp, 'nvGraphicFramePr/nvPr/ph'); return ph ? { type: att(ph, 'type', 'body'), idx: att(ph, 'idx'), hasType: ph.hasAttribute('type') } : null; }
  function findPh(tree, ph, master) {
    if (!tree) return null;
    const all = [...tree.getElementsByTagNameNS('*', 'sp')], norm = (t) => (master ? ({ ctrTitle: 'title', subTitle: 'body', obj: 'body' }[t] || t) : t);
    return all.find((s) => { const p = phOf(s); return p && ph.idx !== null && p.idx === ph.idx && (master ? false : true); })
      || all.find((s) => { const p = phOf(s); return p && norm(p.type) === norm(ph.hasType ? ph.type : 'body'); })
      || (ph.type === 'ctrTitle' || ph.type === 'title' ? all.find((s) => { const p = phOf(s); return p && /title/i.test(p.type); }) : null);
  }
  function shapes(tree, file, R, ctx, layer, gx = null) {
    const out = [];
    for (const n of kids(tree)) {
      try { const e = shape(n, file, R, ctx, layer, gx); if (e) out.push(e); } catch (er) { console.warn('hình lỗi', er); }
    }
    return out;
  }
  function xfrmOf(spPr) { const x = kid(spPr, 'xfrm'); if (!x) return null; const off = kid(x, 'off'), ext = kid(x, 'ext'); if (!off || !ext) return null; return { x: E(att(off, 'x')), y: E(att(off, 'y')), w: E(att(ext, 'cx')), h: E(att(ext, 'cy')), rot: +att(x, 'rot', 0) / 60000, fh: att(x, 'flipH') === '1', fv: att(x, 'flipV') === '1' }; }
  function place(b, gx) { if (!gx || !b) return b; const sx = gx.cw ? gx.w / gx.cw : 1, sy = gx.ch ? gx.h / gx.ch : 1; return { ...b, x: gx.x + (b.x - gx.cx) * sx, y: gx.y + (b.y - gx.cy) * sy, w: b.w * sx, h: b.h * sy }; }
  function shape(n, file, R, ctx, layer, gx) {
    const T = ctx.T, ln = n.localName, relI = (id) => { const r = R[id]; if (!r || r.ext) return null; const p = join(file, r.t); if (!media[p]) return null; used.add(p); return p; };
    const id = att(path(n, 'nvSpPr/cNvPr') || path(n, 'nvPicPr/cNvPr') || path(n, 'nvGrpSpPr/cNvPr') || path(n, 'nvGraphicFramePr/cNvPr') || path(n, 'nvCxnSpPr/cNvPr'), 'id');
    if (ln === 'grpSp') {
      const x = kid(path(n, 'grpSpPr'), 'xfrm'); if (!x) return null;
      const g0 = { x: E(att(kid(x, 'off'), 'x')), y: E(att(kid(x, 'off'), 'y')), w: E(att(kid(x, 'ext'), 'cx')), h: E(att(kid(x, 'ext'), 'cy')), cx: E(att(kid(x, 'chOff'), 'x')), cy: E(att(kid(x, 'chOff'), 'y')), cw: E(att(kid(x, 'chExt'), 'cx')), ch: E(att(kid(x, 'chExt'), 'cy')) };
      const p = place({ x: g0.x, y: g0.y, w: g0.w, h: g0.h }, gx), g = { ...g0, x: p.x, y: p.y, w: p.w, h: p.h };
      return { id, k: 'grp', layer, kids: shapes(n, file, R, ctx, layer, g) };
    }
    if (ln === 'sp' || ln === 'cxnSp') {
      const ph = phOf(n);
      if (ph && layer !== 's') return null; // khung giữ chỗ của mẫu: chỉ hiện khi slide dùng
      if (ph && /^(dt|ftr|sldNum)$/.test(ph.type) && !path(n, 'txBody')) return null;
      const lph = ph ? findPh(path(ctx.L, 'cSld/spTree'), ph, false) : null, mph = ph ? findPh(path(ctx.M, 'cSld/spTree'), ph, true) : null;
      const spPr = kid(n, 'spPr');
      const b = place(xfrmOf(spPr) || xfrmOf(kid(lph, 'spPr')) || xfrmOf(kid(mph, 'spPr')), gx); if (!b) return null;
      const geom = att(path(spPr, 'prstGeom'), 'prst') || att(path(kid(lph, 'spPr'), 'prstGeom'), 'prst') || (path(spPr, 'custGeom') ? 'cust' : 'rect');
      let fill = fillOf(spPr, T, relI); if (fill === undefined) { const fr = path(n, 'style/fillRef'); fill = fr && +att(fr, 'idx', 0) > 0 ? { c: color(fr.firstElementChild, T) } : null; }
      const lnEl = kid(spPr, 'ln'); let line = null;
      if (lnEl && !kid(lnEl, 'noFill')) { const c = color(kid(lnEl, 'solidFill'), T); if (c) line = { c, w: E(att(lnEl, 'w', 12700)) }; }
      else if (!lnEl) { const lr = path(n, 'style/lnRef'); if (lr && +att(lr, 'idx', 0) > 0) line = { c: color(lr.firstElementChild, T), w: 1 }; }
      if (ln === 'cxnSp') return { id, k: 'line', layer, ...b, line: line || { c: '#000', w: 1 } };
      const txt = text(path(n, 'txBody'), lph, mph, ph, ctx, path(n, 'style/fontRef'));
      if (!fill && !line && !txt) return null;
      return { id, k: 'sp', layer, ...b, geom, fill, line, txt };
    }
    if (ln === 'pic') {
      const spPr = kid(n, 'spPr'), b = place(xfrmOf(spPr), gx); if (!b) return null;
      const bf = kid(n, 'blipFill'), img = relI(att(path(bf, 'blip'), 'r:embed')); if (!img) return null;
      const sr = kid(bf, 'srcRect'), crop = sr ? ['l', 't', 'r', 'b'].map((k) => +att(sr, k, 0) / 1000) : null;
      const geom = att(path(spPr, 'prstGeom'), 'prst') || 'rect';
      return { id, k: 'pic', layer, ...b, img, crop: crop && crop.some(Boolean) ? crop : null, geom };
    }
    if (ln === 'graphicFrame') {
      const b = place((() => { const x = kid(n, 'xfrm'); return x ? { x: E(att(kid(x, 'off'), 'x')), y: E(att(kid(x, 'off'), 'y')), w: E(att(kid(x, 'ext'), 'cx')), h: E(att(kid(x, 'ext'), 'cy')), rot: 0 } : null; })(), gx); if (!b) return null;
      const gd = path(n, 'graphic/graphicData'), tbl = kid(gd, 'tbl');
      if (tbl) {
        const cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map((c) => E(att(c, 'w')));
        const rows = kids(tbl, 'tr').map((tr) => ({ h: E(att(tr, 'h')), cells: kids(tr, 'tc').filter((tc) => att(tc, 'hMerge') !== '1' && att(tc, 'vMerge') !== '1').map((tc) => ({ span: +att(tc, 'gridSpan', 1), rs: +att(tc, 'rowSpan', 1), fill: fillOf(kid(tc, 'tcPr'), T, relI) || null, txt: text(kid(tc, 'txBody'), null, null, null, ctx) })) }));
        return { id, k: 'tbl', layer, ...b, cols, rows };
      }
      // SmartArt: dùng bản vẽ dự phòng PowerPoint lưu sẵn
      const rid = [...gd.getElementsByTagNameNS('*', 'relIds')][0];
      if (rid) { const dr = Object.values(R).find((x) => /diagramDrawing$/.test(x.type)); if (dr) { const dp = join(file, dr.t), dd = doc(dp); const tree = dd && [...dd.getElementsByTagNameNS('*', 'spTree')][0]; if (tree) return { id, k: 'grp', layer, kids: shapes(tree, dp, rels(dp), ctx, layer, { x: b.x, y: b.y, w: b.w, h: b.h, cx: 0, cy: 0, cw: b.w, ch: b.h }) }; } }
      const pic = [...gd.getElementsByTagNameNS('*', 'blip')][0]; // ảnh dự phòng (biểu đồ, OLE)
      const pi = pic && relI(att(pic, 'r:embed')); return pi ? { id, k: 'pic', layer, ...b, img: pi } : null;
    }
    return null;
  }

  // ---------- chữ ----------
  function text(tb, lph, mph, ph, ctx, fontRef) {
    if (!tb) return null;
    const T = ctx.T, paras = kids(tb, 'p'); if (!paras.some((p) => p.textContent.trim())) return null;
    const bp = kid(tb, 'bodyPr'), lbp = path(lph, 'txBody/bodyPr'), mbp = path(mph, 'txBody/bodyPr');
    const ba = (a, d) => att(bp, a) ?? att(lbp, a) ?? att(mbp, a) ?? d;
    const fs = path(bp, 'normAutofit'), scale = fs ? +att(fs, 'fontScale', 100000) / 100000 : 1, lnRed = fs ? +att(fs, 'lnSpcReduction', 0) / 100000 : 0;
    const kind = !ph ? 'other' : /title/i.test(ph.type) ? 'title' : /^(body|subTitle|obj)$/.test(ph.type) || ph.idx ? 'body' : 'other';
    const master = kind === 'title' ? path(ctx.txStyles, 'titleStyle') : kind === 'body' ? path(ctx.txStyles, 'bodyStyle') : (ph ? path(ctx.txStyles, 'otherStyle') : defTxt);
    const srcs = (lvl) => [kid(tb, 'lstStyle'), path(lph, 'txBody/lstStyle'), path(mph, 'txBody/lstStyle'), master, ph ? null : path(ctx.txStyles, 'otherStyle')].map((ls) => kid(ls, `lvl${lvl}pPr`)).filter(Boolean);
    const out = { anchor: ba('anchor', kind === 'title' ? 'ctr' : 't'), ins: ['lIns', 'tIns', 'rIns', 'bIns'].map((k, i) => E(ba(k, i % 2 ? 45720 : 91440))), wrap: ba('wrap', 'square') !== 'none', vert: /vert/.test(ba('vert', '')), paras: [] };
    const fontRefC = fontRef ? color(fontRef.firstElementChild, T) : null;
    for (const p of paras) {
      const pPr = kid(p, 'pPr'), lvl = +att(pPr, 'lvl', 0) + 1, S = [pPr, ...srcs(lvl)].filter(Boolean);
      const pa = (a) => { for (const s of S) if (s.hasAttribute(a)) return s.getAttribute(a); return null; };
      const pk = (n) => { for (const s of S) { const k = kid(s, n); if (k) return k; } return null; };
      const defR = S.map((s) => kid(s, 'defRPr')).filter(Boolean);
      const ra = (rPr, a) => { if (rPr && rPr.hasAttribute(a)) return rPr.getAttribute(a); for (const d of defR) if (d.hasAttribute(a)) return d.getAttribute(a); return null; };
      const rk = (rPr, n) => { const k = kid(rPr, n); if (k) return k; for (const d of defR) { const x = kid(d, n); if (x) return x; } return null; };
      const runs = [];
      for (const r of kids(p)) {
        if (r.localName === 'br') { runs.push({ br: 1 }); continue; }
        if (r.localName !== 'r' && r.localName !== 'fld') continue;
        const rPr = kid(r, 'rPr'), t = (kid(r, 't') || {}).textContent || ''; if (!t) continue;
        const lat = att(rk(rPr, 'latin'), 'typeface'), face = !lat ? (kind === 'title' ? T.font.maj : T.font.min) : lat === '+mj-lt' ? T.font.maj : lat === '+mn-lt' ? T.font.min : lat;
        const fill = rk(rPr, 'solidFill');
        runs.push({ t, sz: (+(ra(rPr, 'sz') || (kind === 'title' ? 4400 : 1800)) / 100) * scale, b: ra(rPr, 'b') === '1', i: ra(rPr, 'i') === '1', u: (ra(rPr, 'u') || 'none') !== 'none', s: ra(rPr, 'strike') === 'sngStrike', c: (kid(rPr, 'solidFill') && color(kid(rPr, 'solidFill'), T)) || fontRefC || (fill && color(fill, T)) || '#' + (T.clr[T.map.tx1] || '000000'), /* màu chữ: của chính đoạn > kiểu hình > kế thừa */ f: face, cap: ra(rPr, 'cap'), bl: +(ra(rPr, 'baseline') || 0) / 1000 });
      }
      const bu = pk('buNone') ? null : pk('buChar') ? att(pk('buChar'), 'char') : pk('buAutoNum') ? '•' : null;
      const lnPct = path(pk('lnSpc'), 'spcPct'), spB = path(pk('spcBef'), 'spcPts'), spA = path(pk('spcAft'), 'spcPts');
      const empty = runs.length === 0;
      out.paras.push({ al: pa('algn') || 'l', ml: E(pa('marL') || 0), ind: E(pa('indent') || 0), bu: empty ? null : bu, buc: pk('buClr') ? color(pk('buClr').firstElementChild, T) : null,
        lh: lnPct ? Math.max(0.6, +att(lnPct, 'val') / 100000 - lnRed) : null, sb: spB ? +att(spB, 'val') / 100 : 0, sa: spA ? +att(spA, 'val') / 100 : 0, runs, esz: empty ? (+(ra(kid(p, 'endParaRPr'), 'sz') || 1800) / 100) * scale : 0 });
    }
    return out;
  }

  // ---------- hiệu ứng (theo cú bấm) ----------
  function anims(S) {
    const tm = path(S, 'timing'); if (!tm) return [];
    const ctns = [...tm.getElementsByTagNameNS('*', 'cTn')], main = ctns.find((c) => att(c, 'nodeType') === 'mainSeq'); if (!main) return [];
    const steps = [];
    for (const clk of kids(path(main, 'childTnLst'), 'par')) {
      const step = [];
      const walk = (par, base) => {
        const c = kid(par, 'cTn'); if (!c) return; const d = base + (+att(path(c, 'stCondLst/cond'), 'delay', 0) || 0); // 'indefinite' (chờ bấm) → 0
        if (att(c, 'presetClass')) {
          const tg = [...c.getElementsByTagNameNS('*', 'spTgt')][0]; if (!tg) return;
          const pr = [...tg.getElementsByTagNameNS('*', 'pRg')][0];
          const durs = [...c.getElementsByTagNameNS('*', 'cTn')].map((x) => +att(x, 'dur', 0)).filter((x) => x > 0 && x < 60000);
          step.push({ id: att(tg, 'spid'), p: pr ? +att(pr, 'st', 0) : null, cls: att(c, 'presetClass'), pid: +att(c, 'presetID', 0), sub: +att(c, 'presetSubtype', 0), node: att(c, 'nodeType'), delay: d, dur: Math.max(...durs, 300) });
          return;
        }
        for (const p of kids(path(c, 'childTnLst'), 'par')) walk(p, d);
      };
      walk(clk, 0);
      if (step.length) { step.auto = step[0].node !== 'clickEffect'; steps.push(step); }
    }
    return steps;
  }
  function trans(S) {
    let tr = path(S, 'transition');
    if (!tr) { const alt = [...S.getElementsByTagNameNS('*', 'transition')]; tr = alt[0]; }
    if (!tr) return null;
    const fx = kids(tr).find((c) => !/sndAc|extLst/.test(c.localName));
    const dur = +(att(tr, 'p14:dur') || att(tr, 'dur') || { slow: 1000, med: 750, fast: 500 }[att(tr, 'spd', 'med')] || 700);
    const name = fx ? fx.localName : 'fade';
    const t = /push|pan|conveyor|gallery|pull/.test(name) ? 'push' : /cover/.test(name) ? 'cover' : /wipe|randomBar|split|strips|blinds|checker|comb|shred|reveal/.test(name) ? 'wipe' : /zoom|flythrough|warp|newsflash|vortex|ripple|honeycomb/.test(name) ? 'zoom' : /cube|flip|switch|doors|window|ferris|prism|rotate|orbit/.test(name) ? 'flip' : 'fade';
    return { t, d: att(fx, 'dir', 'l'), dur: Math.min(3000, dur), adv: tr.hasAttribute('advTm') ? +att(tr, 'advTm') : null, click: att(tr, 'advClick') !== '0' };
  }
}

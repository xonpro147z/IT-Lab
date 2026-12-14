// Nhập đề từ PDF / Word / văn bản: trích từng dòng (giữ thông tin chữ đậm/đánh dấu) rồi nhận dạng câu hỏi.
// Hỗ trợ: 1 đáp án, nhiều đáp án, Đúng/Sai nhiều ý, ghép nối, sắp xếp thứ tự.

// ---------------- 1) TRÍCH DÒNG ----------------
// Mỗi dòng: { t: 'chuỗi', b: [true/false theo từng ký tự] } – b = chữ đậm / gạch chân / tô màu
function makeLine(spans) {
  let t = '', b = [], c = [];
  const merged = [];
  for (const sp of spans) { // dấu thanh tách rời (một số PDF) → nhập vào chữ trước
    if (/^[̀-ͯ]+$/.test(sp.s) && merged.length) merged[merged.length - 1].s += sp.s; else merged.push({ ...sp });
  }
  for (const sp of merged) {
    for (const ch of sp.s.normalize('NFC')) {
      if (/\s/.test(ch)) { if (!t || t.endsWith(' ')) continue; t += ' '; b.push(false); c.push(false); }
      else { t += ch; b.push(!!sp.b); c.push(!!sp.c); }
    }
  }
  while (t.endsWith(' ')) { t = t.slice(0, -1); b.pop(); c.pop(); }
  return { t, b, c };
}
// Một số PDF mất dấu cách giữa hai tiếng ("màmột", "cógiấy", "hìnhảnh"): "từ" có dấu thanh mà không phải một âm tiết hợp lệ
// → tách thành các âm tiết hợp lệ, chọn cách tách có các tiếng xuất hiện nhiều nhất ở chỗ khác trong chính tài liệu.
// Tiếng nào không gặp ở đâu khác thì giữ nguyên (không đoán bừa). Từ tiếng Anh / không dấu thanh ("micrô") giữ nguyên.
const TONE = /[\u0300\u0301\u0303\u0309\u0323]/g;
const SYL = /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdđghklmnprstvx])?[aăâeêioôơuưy]{1,3}(?:ch|ng|nh|[cmnpt])?$/;
const bare = (w) => w.toLowerCase().normalize('NFD').replace(TONE, '').normalize('NFC');
const tones = (w) => (w.normalize('NFD').match(TONE) || []).length;
const okSyl = (w) => SYL.test(bare(w)) && tones(w) <= 1;
function splitSyl(w, F, memo = {}) { // → { p: [âm tiết], s: điểm } | null
  if (w in memo) return memo[w];
  let best = null; const f = F.get(w.toLowerCase()) || 0;
  if (okSyl(w) && f) best = { p: [w], s: Math.log(1 + f) - 10 };
  for (let i = 1; i < w.length; i++) {
    const L = w.slice(0, i), fl = F.get(L.toLowerCase()) || 0; if (!fl || !okSyl(L)) continue;
    const R = splitSyl(w.slice(i), F, memo); if (!R) continue;
    const sc = Math.log(1 + fl) - 10 + R.s; if (!best || sc > best.s) best = { p: [L, ...R.p], s: sc };
  }
  return (memo[w] = best);
}
const WORDS = /\p{L}+|[^\p{L}]+/gu;
export function unglueAll(lines) {
  const F = new Map();
  for (const L of lines) if (L.t) for (const m of L.t.matchAll(/\p{L}+/gu)) { const w = m[0].toLowerCase(); if (okSyl(w)) F.set(w, (F.get(w) || 0) + 1); }
  return lines.map((L) => {
    if (!L.t || !TONE.test(L.t.normalize('NFD'))) return L;
    let t = '', b = [], c = [], hit = false; const B = L.b || [], C = L.c || [];
    for (const m of L.t.matchAll(WORDS)) {
      const w = m[0], k = m.index; let parts = null;
      if (w.length <= 24 && /^\p{L}+$/u.test(w) && tones(w) && !okSyl(w)) { const r = splitSyl(w, F); if (r && r.p.length > 1) parts = r.p; }
      if (parts) { hit = true; let off = k; parts.forEach((p, j) => { if (j) { t += ' '; b.push(false); c.push(false); } t += p; b.push(...B.slice(off, off + p.length)); c.push(...C.slice(off, off + p.length)); off += p.length; }); }
      else { t += w; b.push(...B.slice(k, k + w.length)); c.push(...C.slice(k, k + w.length)); }
    }
    return hit ? { ...L, t, b, c } : L;
  });
}
{ const T = (s) => ({ t: s, b: [...s].map(() => false), c: [] }); const r = unglueAll([T('mà một có giấy và thực hình ảnh hiệu ứng mô tả'), T('nào màmột cógiấy vàthực hìnhảnh Hiệuứng môtả micrô Gỉới Word')]);
  console.assert(r[1].t === 'nào mà một có giấy và thực hình ảnh Hiệu ứng mô tả micrô Gỉới Word' && r[1].b.length === r[1].t.length, 'unglueAll'); }
export const CELL = ' ‖ '; // ngăn cách các ô của một hàng bảng

// màu chữ: đỏ / xanh / tô màu (không phải đen, xám, trắng) → coi như ĐÁNH DẤU ĐÁP ÁN
function colorOf(a) {
  if (typeof a === 'string') { const m = a.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0]; }
  const v = [a[0], a[1], a[2]].map(Number); return Math.max(...v) <= 1 ? v.map((x) => x * 255) : v;
}
const isColored = (c) => c && Math.max(...c) - Math.min(...c) > 90 && Math.max(...c) > 110;
const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];

// Đọc lệnh vẽ của trang: màu từng đoạn chữ, đường kẻ bảng, vị trí ảnh
function scanOps(pdfjs, ops) {
  const O = pdfjs.OPS; let col = [0, 0, 0], ctm = [1, 0, 0, 1, 0, 0], tm = null, path = null; const stk = [], runs = [], hs = [], vs = [], imgs = [];
  const seg = (x0, y0, x1, y1) => { if (Math.abs(y1 - y0) < 1.5 && Math.abs(x1 - x0) > 2) hs.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y: (y0 + y1) / 2 }); else if (Math.abs(x1 - x0) < 1.5 && Math.abs(y1 - y0) > 2) vs.push({ x: (x0 + x1) / 2, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }); };
  const P = (x, y) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const f = ops.fnArray[i], a = ops.argsArray[i];
    if (f === O.save) stk.push([col, ctm]);
    else if (f === O.restore) { const t = stk.pop(); if (t) [col, ctm] = t; }
    else if (f === O.transform) ctm = mul(a, ctm);
    else if (f === O.setFillRGBColor) col = colorOf(a);
    else if (f === O.setFillGray) col = [a[0] * 255, a[0] * 255, a[0] * 255];
    else if (f === O.setFillCMYKColor) col = [255 * (1 - a[0]) * (1 - a[3]), 255 * (1 - a[1]) * (1 - a[3]), 255 * (1 - a[2]) * (1 - a[3])];
    else if (f === O.setTextMatrix) tm = a;
    else if (f === O.showText || f === O.showSpacedText) { if (tm) { const [x, y] = P(tm[4], tm[5]); runs.push({ x, y, c: isColored(col) }); } }
    else if (f === O.constructPath) path = a;
    else if (f === O.fill || f === O.eoFill || f === O.stroke || f === O.fillStroke || f === O.eoFillStroke || f === O.closeStroke) {
      if (path) {
        const [opl, co] = path; let k = 0, cx = 0, cy = 0;
        for (const op of opl) {
          if (op === O.rectangle) { const [x, y] = P(co[k], co[k + 1]), [x2, y2] = P(co[k] + co[k + 2], co[k + 1] + co[k + 3]); k += 4; const w = Math.abs(x2 - x), h = Math.abs(y2 - y); if (h < 1.5 && w > 2) hs.push({ x0: Math.min(x, x2), x1: Math.max(x, x2), y: (y + y2) / 2 }); else if (w < 1.5 && h > 2) vs.push({ x: (x + x2) / 2, y0: Math.min(y, y2), y1: Math.max(y, y2) }); }
          else if (op === O.moveTo) { [cx, cy] = P(co[k], co[k + 1]); k += 2; }
          else if (op === O.lineTo) { const [x, y] = P(co[k], co[k + 1]); k += 2; if (f !== O.fill && f !== O.eoFill) seg(cx, cy, x, y); cx = x; cy = y; }
          else if (op === O.curveTo) k += 6; else if (op === O.curveTo2 || op === O.curveTo3) k += 4;
        }
      }
      path = null;
    } else if (f === O.endPath) path = null;
    else if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintImageMaskXObject) {
      const [x0, y0] = P(0, 0), [x1, y1] = P(1, 1); imgs.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1) });
    }
  }
  return { runs, hs, vs, imgs };
}

export async function extractPdf(buf, onProgress) {
  const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, standardFontDataUrl: new URL('../vendor/pdfjs/standard_fonts/', import.meta.url).href }).promise;
  const pages = []; let textChars = 0, wide = false;
  for (let p = 1; p <= doc.numPages; p++) {
    onProgress && onProgress(p, doc.numPages);
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    let G = { runs: [], hs: [], vs: [], imgs: [] };
    try { G = scanOps(pdfjs, await page.getOperatorList()); } catch {}
    const cache = {};
    const bold = (fn) => {
      if (fn in cache) return cache[fn];
      let r = false;
      try { const f = page.commonObjs.has(fn) ? page.commonObjs.get(fn) : null; const nm = `${f ? f.name || '' : ''} ${(tc.styles[fn] || {}).fontFamily || ''}`; r = !!(f && (f.bold || f.black)) || /bold|black|heavy|semibold|demi/i.test(nm); } catch {}
      return (cache[fn] = r);
    };
    // màu của từng đoạn chữ: khớp toạ độ điểm bắt đầu
    const rmap = new Map(); for (const r of G.runs) rmap.set(Math.round(r.x) + ':' + Math.round(r.y), r.c);
    const colored = (x, y) => {
      for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) { const k = Math.round(x) + dx + ':' + (Math.round(y) + dy); if (rmap.has(k)) return rmap.get(k); }
      // không trùng điểm bắt đầu (chữ bị tách nhiều đoạn): lấy màu của đoạn vẽ gần nhất bên trái trên cùng dòng
      let best = null; for (const r of G.runs) if (Math.abs(r.y - y) < 1.5 && r.x <= x + 1 && (!best || r.x > best.x)) best = r;
      return best ? best.c : false;
    };
    // ô bảng chứa điểm (x, y)
    const cellAt = (x, y) => {
      let L = null, R = null, T = null, B = null;
      for (const v of G.vs) if (y >= v.y0 - 1 && y <= v.y1 + 1) { if (v.x <= x && (!L || v.x > L)) L = v.x; if (v.x >= x && (!R || v.x < R)) R = v.x; }
      if (L === null || R === null) return null;
      for (const hh of G.hs) if (hh.x0 <= x + 1 && hh.x1 >= x - 1) { if (hh.y >= y && (T === null || hh.y < T)) T = hh.y; if (hh.y <= y && (B === null || hh.y > B)) B = hh.y; }
      if (T === null || B === null || T - B > 400) return null;
      return { L, R, T, B };
    };
    const items = [];
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      const x = it.transform[4], y = it.transform[5], h = it.height || Math.abs(it.transform[3]) || 10;
      const cell = it.str.trim() ? cellAt(x + Math.min(2, (it.width || 0) / 2), y + h * 0.3) : null;
      items.push({ it, x, y, h, w: it.width || 0, b: bold(it.fontName), c: colored(x, y), cell });
      textChars += it.str.trim().length;
    }
    // gom các mục thành dòng (theo y), giữ khoảng trắng hợp lý
    const toLines = (arr) => {
      const out = []; let cur = [], lastY = null, lastX = null, top = null, hh = 0;
      const push = () => { if (cur.length) { const L = makeLine(cur); if (L.t) { L.y = top; L.h = hh; out.push(L); } } cur = []; top = null; hh = 0; }; // h: cỡ chữ (nhận đề mục bài giảng)
      for (const m of arr) {
        if (lastY !== null && Math.abs(m.y - lastY) > Math.max(2, m.h * 0.55)) { push(); lastX = null; }
        if (m.it.str) {
          const prev = cur.length ? cur[cur.length - 1].s : '';
          if (cur.length && lastX !== null && m.x - lastX > m.h * 0.2 && !/\s$/.test(prev) && !/^\s/.test(m.it.str) && !/^[̀-ͯ]/.test(m.it.str)) cur.push({ s: ' ', b: false });
          cur.push({ s: m.it.str, b: m.b, c: m.c }); if (top === null) top = m.y; if (m.it.str.trim()) hh = Math.max(hh, m.h);
        }
        lastY = m.y; lastX = m.x + m.w;
        if (m.it.hasEOL) { push(); lastY = null; lastX = null; }
      }
      push(); return out;
    };
    const free = items.filter((m) => !m.cell), inCells = items.filter((m) => m.cell);
    const lines = toLines(free);
    // hàng bảng → một dòng "ô 1 ‖ ô 2 ‖ …"
    const rows = new Map();
    for (const m of inCells) { const rk = m.cell.T.toFixed(0); if (!rows.has(rk)) rows.set(rk, new Map()); const row = rows.get(rk), ck = m.cell.L.toFixed(0); if (!row.has(ck)) row.set(ck, { L: m.cell.L, list: [] }); row.get(ck).list.push(m); }
    for (const [rk, row] of rows) {
      const cells = [...row.values()].sort((a, b) => a.L - b.L).map((cc) => toLines(cc.list.sort((a, b) => b.y - a.y || a.x - b.x)).reduce((acc, L) => (acc ? { t: acc.t + ' ' + L.t, b: [...acc.b, false, ...L.b], c: [...acc.c, false, ...L.c] } : L), null)).filter(Boolean);
      if (!cells.length) continue;
      const L = cells.reduce((acc, x) => (acc ? { t: acc.t + CELL + x.t, b: [...acc.b, ...[...CELL].map(() => false), ...x.b], c: [...acc.c, ...[...CELL].map(() => false), ...x.c] } : { ...x }), null);
      L.y = +rk + 0.01; L.row = cells.length; lines.push(L);
    }
    // ảnh minh hoạ trong trang
    const vp = page.getViewport({ scale: 1 }); if (p === 1) wide = vp.width > vp.height; // trang ngang ≈ slide trình chiếu
    const imgs = G.imgs.filter((g) => g.x1 - g.x0 > 50 && g.y1 - g.y0 > 30 && g.y1 < vp.height * 0.9);
    for (const g of imgs) lines.push({ t: '', b: [], c: [], y: g.y1, img: g });
    lines.sort((a, b) => b.y - a.y);
    lines.forEach((L) => { L.p = p; L.edge = L.y > vp.height * 0.84 || L.y < vp.height * 0.1; });
    pages.push({ page, vp, lines });
  }
  // bỏ ảnh lặp lại ở mọi trang (logo, hình mờ) và dòng tiêu đề / chân trang lặp lại
  const key = (g) => [g.x0, g.y0, g.x1, g.y1].map((v) => Math.round(v / 4)).join(',');
  const imgN = new Map(), txtN = new Map(); const norm = (t) => t.replace(/\d+/g, '#').toLowerCase();
  for (const P of pages) { const seenI = new Set(), seenT = new Set(); for (const L of P.lines) { if (L.img) seenI.add(key(L.img)); else seenT.add(norm(L.t)); } seenI.forEach((k) => imgN.set(k, (imgN.get(k) || 0) + 1)); seenT.forEach((k) => txtN.set(k, (txtN.get(k) || 0) + 1)); }
  const many = Math.max(2, Math.ceil(pages.length * 0.4));
  const lines = [];
  for (const P of pages) {
    let canvas = null;
    for (const L of P.lines) {
      if (L.img) {
        if ((imgN.get(key(L.img)) || 0) >= many && pages.length > 1) continue;
        try { // cắt vùng ảnh từ trang đã vẽ
          if (!canvas && typeof document !== 'undefined') { const S = 2; canvas = document.createElement('canvas'); canvas.width = Math.ceil(P.vp.width * S); canvas.height = Math.ceil(P.vp.height * S); await P.page.render({ canvasContext: canvas.getContext('2d'), viewport: P.page.getViewport({ scale: S }) }).promise; canvas.S = S; }
          if (canvas) { const S = canvas.S, g = L.img, cw = Math.round((g.x1 - g.x0) * S), ch = Math.round((g.y1 - g.y0) * S), c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch; c2.getContext('2d').drawImage(canvas, Math.round(g.x0 * S), Math.round((P.vp.height - g.y1) * S), cw, ch, 0, 0, cw, ch); lines.push({ t: '', b: [], c: [], img: c2.toDataURL('image/png'), p: L.p }); }
        } catch {}
        continue;
      }
      if (pages.length > 2 && L.edge && (txtN.get(norm(L.t)) || 0) >= many && !/^(?:câu|question)\s*\d/i.test(L.t)) continue; // tiêu đề trang
      lines.push(L);
    }
    lines.push({ t: '', b: [], c: [], page: true });
  }
  return { lines, pages: doc.numPages, scanned: textChars < 20 * doc.numPages, wide };
}

// giữ nguyên từng trang PDF (slide xuất ra PDF, sách…) thành ảnh – dùng cho Bài giảng "giữ nguyên trang gốc"
export async function pdfPageImages(buf, onProg = () => {}, maxW = 1600) {
  const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, standardFontDataUrl: new URL('../vendor/pdfjs/standard_fonts/', import.meta.url).href }).promise;
  const out = [];
  for (let i = 1; i <= Math.min(doc.numPages, 200); i++) {
    onProg(i, doc.numPages);
    const page = await doc.getPage(i), v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(3, maxW / v0.width) });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    const tc = await page.getTextContent().catch(() => ({ items: [] })), first = (tc.items.find((x) => x.str && x.str.trim().length > 2) || {}).str || '';
    out.push({ img: cv.toDataURL('image/jpeg', 0.86), t: first.trim().slice(0, 120), wide: v0.width > v0.height });
    page.cleanup();
  }
  return out;
}
export function extractDocx(paras) {
  return { lines: paras.map((sp) => (sp.img ? { t: '', b: [], c: [], img: sp.img } : makeLine(sp))), pages: 1, scanned: false };
}
// HTML (lưu từ web / Google Docs): bỏ thẻ, giữ xuống dòng; chữ <b>/<strong>/<u> coi như đánh dấu
export function extractHtml(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html'), lines = [];
  doc.querySelectorAll('script,style').forEach((x) => x.remove());
  doc.querySelectorAll('br').forEach((x) => x.replaceWith('\n'));
  for (const el of doc.body.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,tr,div:not(:has(p,li,div,tr,table))')) {
    if (el.tagName === 'TR') { lines.push([{ s: [...el.cells].map((c) => c.textContent.trim()).join(CELL), b: false }]); continue; }
    if (el.closest('tr')) continue;
    for (const part of [...(function* walk(n) { for (const c of n.childNodes) { if (c.nodeType === 3) yield { s: c.textContent, b: !!c.parentElement.closest('b,strong,u,mark') }; else if (c.nodeType === 1 && !/^(P|LI|DIV|TR|TABLE)$/.test(c.tagName)) yield* walk(c); } })(el)].reduce((acc, sp) => { sp.s.split('\n').forEach((x, i) => { if (i) acc.push([]); acc[acc.length - 1].push({ s: x, b: sp.b }); }); return acc; }, [[]])) lines.push(part);
  }
  return { lines: lines.map(makeLine), pages: 1, scanned: false };
}
// CSV (Excel / Google Sheets xuất ra): tách hàng, ô có ngoặc kép
export function csvRows(txt) {
  const rows = [], d = /;/.test(String(txt).split('\n')[0]) && !/,/.test(String(txt).split('\n')[0]) ? ';' : ','; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i];
    if (q) { if (ch === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"') q = true; else if (ch === d) { row.push(cell.trim()); cell = ''; } else if (ch === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch; }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows.filter((r) => r.some((x) => x));
}

export function extractText(txt) {
  return { lines: String(txt).replace(/\r/g, '').split('\n').map((s) => makeLine([{ s, b: false }])), pages: 1, scanned: false };
}

// ---------------- 2) NHẬN DẠNG CÂU HỎI ----------------
const Q_RE = /^(?:câu\s*hỏi|câu\s*số|câu|question|bài|c|q)\s*(\d{1,3})\s*[:.)\-–\/]?\s*/i;
const NUM_RE = /^(\d{1,3})\s*[.)\/]\s+/;
const OPT_RE = /^[*✓✔√]?\s*([A-H])\s*[.)]\s+/;
const STMT_RE = /^[*✓✔√]?\s*([a-h])\s*[.)]\s+/;
const ANS_RE = /^(?:đáp\s*án(?:\s*đúng)?(?:\s*câu\s*\d{1,3})?|đ\/a|answer|key)\s*[:：\-–]\s*(.*)$/i;
const EXP_RE = /^(?:giải\s*thích|lời\s*giải|hướng\s*dẫn(?:\s*giải)?|gợi\s*ý)\s*[:：\-–]?\s*(.*)$/i;
const PAIR_RE = /\s(?:=|→|->|=>|⇒|⟶|\|)\s/;
const ITEM_RE = /^(?:[-•●▪◦+–]|\d{1,2}\s*[.)])\s+/;
const TAGS = [
  [/\[\s*(?:một|1)\s*đáp\s*án\s*\]/i, 'one'],
  [/\[\s*(?:nhiều|chọn\s*nhiều)[^\]]*\]/i, 'multi'],
  [/\[\s*(?:đúng\s*\/?\s*sai|đ\s*\/\s*s|true\s*\/?\s*false)\s*\]/i, 'yesno'],
  [/\[\s*(?:ghép(?:\s*nối)?|nối|kéo\s*thả|matching)\s*\]/i, 'match'],
  [/\[\s*(?:sắp\s*xếp|thứ\s*tự|order)\s*\]/i, 'order'],
];
const MARK_END = /\s*(?:\((?:[đð]úng|[đð]|x|✓)\)|\[(?:[đð]úng|[đð]|x)\]|[*✓✔√])\s*$/i;
const TF_END = /\s*(?:[(\[]\s*(đúng|sai|đ|s)\s*[)\]]|[-–→:]\s*(đúng|sai))\s*$/i;
const tf = (w) => /^(đúng|đ|t|true|x)$/i.test(String(w).trim());
const clean = (s) => s.replace(/\s+/g, ' ').trim();
const BLANK = /_{3,}|…{2,}|\.{5,}/; // chỗ trống → dạng chọn từ thả xuống

function sectionType(t) {
  if (!/^(?:phần|part|dạng)\s*([IVX]+|\d+)\b/i.test(t)) return undefined;
  if (/đúng\s*[\/-]?\s*sai/i.test(t)) return 'yesno';
  if (/ghép|nối|kéo\s*thả/i.test(t)) return 'match';
  if (/sắp\s*xếp|thứ\s*tự/i.test(t)) return 'order';
  if (/trả\s*lời\s*ngắn|tự\s*luận|điền/i.test(t)) return 'skip';
  return null; // trắc nghiệm thường → tự nhận
}

// tách nhiều phương án trên cùng một dòng: "A. xx   B. yy   C. zz"
function splitOptions(L) {
  const re = /(?:^|\s)([*✓✔√]?)\s*([A-H])\s*[.)]\s+/g; const found = []; let m, want = null;
  while ((m = re.exec(L.t))) {
    const letter = m[2];
    if (want === null) { if (m.index !== 0) break; want = letter; }
    if (letter !== want) continue;
    const start = m.index + (m[0].startsWith(' ') ? 1 : 0);
    found.push({ letter, start, body: m.index + m[0].length, star: !!m[1] });
    want = String.fromCharCode(letter.charCodeAt(0) + 1);
  }
  return found.map((f, i) => {
    const end = i + 1 < found.length ? found[i + 1].start : L.t.length;
    let text = L.t.slice(f.body, end).trim(); const bs = L.b.slice(f.body, end);
    const nonSp = [...L.t.slice(f.body, end)].map((c, k) => (c === ' ' ? null : bs[k])).filter((x) => x !== null);
    const bold = nonSp.length > 0 && nonSp.filter(Boolean).length / nonSp.length > 0.6;
    const cs = (L.c || []).slice(f.body, end), nonC = [...L.t.slice(f.body, end)].map((ch, k) => (ch === ' ' ? null : cs[k])).filter((x) => x !== null && x !== undefined);
    const col = nonC.length > 0 && nonC.filter(Boolean).length / nonC.length > 0.6;
    let mark = f.star; if (MARK_END.test(text)) { mark = true; text = text.replace(MARK_END, ''); }
    return { letter: f.letter, text, mark, bold, col };
  });
}

// các kiểu ghi phương án khác nhau → "A. " (giữ nguyên độ dài để mảng đậm/màu theo ký tự vẫn khớp)
const MK = /(^|\s)(?:\(([A-Ha-h])\)|([A-Ha-h])[\/:])(?=\s)/g;
function normOpts(L) {
  const n = (L.t.match(MK) || []).length; if (!n) return L;
  if (!(n >= 2 || /^\s*(?:\([A-Ha-h]\)|[A-Ha-h][\/:])\s/.test(L.t))) return L;
  return { ...L, t: L.t.replace(MK, (m, p, a, b) => p + (a ? a + '. ' : b + '.')) };
}
const KEY_PAIRS = /(?:câu\s*)?(\d{1,3})\s*[.:)\-–]?\s*([A-H])(?![\p{L}])/giu;
// đề không đánh số câu: câu mới bắt đầu ở dòng chữ thường ngay sau phương án / đáp án của câu trước
function blocksNoNumber(lines) {
  const blocks = []; let cur = null, after = true, n = 0;
  for (const L of lines) {
    if (L.img) { if (cur && !cur.img) cur.img = L.img; continue; }
    if (!L.t) continue;
    const isOpt = OPT_RE.test(L.t) || STMT_RE.test(L.t), isAns = ANS_RE.test(L.t) || EXP_RE.test(L.t);
    if (!isOpt && !isAns && (after || !cur)) { cur = { num: ++n, sec: null, head: { t: L.t, b: L.b, c: L.c }, lines: [] }; blocks.push(cur); after = false; continue; }
    if (isOpt || isAns) after = true;
    if (cur) cur.lines.push(L);
  }
  return blocks.filter((B) => B.lines.some((L) => OPT_RE.test(L.t) || STMT_RE.test(L.t)));
}
function blockLines(lines) {
  // hàng bảng kiểu "Câu hỏi ‖ A. … ‖ B. …": tách mỗi ô thành một dòng để nhận phương án
  lines = lines.flatMap((L) => {
    if (!L.t || !L.t.includes(CELL)) return [L];
    const parts = L.t.split(CELL); if (parts.filter((x) => OPT_RE.test(normOpts({ t: x.trim(), b: [] }).t)).length < 2) return [L];
    let k = 0; return parts.map((x) => { const o = { t: x, b: (L.b || []).slice(k, k + x.length), c: (L.c || []).slice(k, k + x.length) }; k += x.length + CELL.length; return o; });
  }).map((L) => (L.t ? normOpts(L) : L));
  // đề đánh số "1." mà lẫn vài dòng "Câu 32:" → vẫn coi là đề đánh số (theo số dòng mỗi kiểu)
  const nCau = lines.filter((L) => Q_RE.test(L.t)).length, hasCau = nCau > 0 && nCau * 2 > lines.filter((L) => NUM_RE.test(L.t)).length;
  const startRe = hasCau ? Q_RE : NUM_RE;
  const blocks = []; let cur = null, sec = null, key = null;
  for (const L of lines) {
    if (L.img) { if (cur && !cur.img) cur.img = L.img; continue; }
    if (!L.t) continue;
    if (key !== null) { key += ' ' + L.t; continue; }
    if (cur && /^(?:đáp\s*án|answer)\s*[:：]?\s*$/i.test(L.t) && L.t !== L.t.toUpperCase()) { cur.lines.push(L); continue; } // tiêu đề “Đáp án:” trong từng câu
    if (/^(?:bảng\s*)?đáp\s*án(?:\s*(?:và|&)\s*(?:hướng\s*dẫn|lời\s*giải).*)?\s*:?$|^(?:phần\s*)?đáp\s*án\s*(?:trắc\s*nghiệm|tham\s*khảo)/i.test(L.t)) { key = ''; cur = null; continue; }
    if (/^(?:trang\s*\d+|\d+\s*\/\s*\d+|-\s*\d+\s*-)$/i.test(L.t)) continue; // số trang
    const st = sectionType(L.t);
    if (st !== undefined) { sec = st; cur = null; continue; }
    // đề trộn "Câu 3:" với "1." (Word tự đánh số): "1." chỉ mở câu mới khi câu trước đã có phương án
    const m = L.t.match(startRe) || (hasCau && (!cur || cur.lines.some((x) => OPT_RE.test(x.t) || /^[•●▪◦]\s/.test(x.t))) && L.t.match(NUM_RE)) || (!hasCau && L.t.match(Q_RE));
    if (m) { const off = m[0].length; cur = { num: +m[1], sec, head: { t: L.t.slice(off), b: L.b.slice(off) }, lines: [] }; blocks.push(cur); continue; }
    const am = L.t.match(ANS_RE); if (am && [...am[1].matchAll(KEY_PAIRS)].length >= 2) { key = am[1]; cur = null; continue; } // "Đáp án: 1B, 2A, 3C" = bảng đáp án
    if (cur) cur.lines.push(L);
  }
  // bảng đáp án cuối đề: "1.B 2.C 3.A,C" hoặc "Câu 1: B"
  const keys = {};
  if (key) for (const m of key.matchAll(/(?:câu\s*)?(\d{1,3})\s*[.:)\-–]?\s*([A-H](?:\s*[,;và]+\s*[A-H])*)(?![\p{L}])/giu)) keys[+m[1]] = m[2];
  if (key) for (const m of key.matchAll(/(?:câu\s*)?(\d{1,3})\s*[.:)\-–]?\s*((?:đúng|sai|đ|s)(?:[\s,;\-–]+(?:[a-h]\s*[).:\-–]?\s*)?(?:đúng|sai|đ|s))+)(?![\p{L}])/giu)) keys[+m[1]] = m[2];
  if (!blocks.length) blocks.push(...blocksNoNumber(lines));
  return { blocks, hasCau, keys };
}

function parseBlock(B, keyAns) {
  const warn = [];
  let qtext = B.head.t, ans = '', exp = '', state = 'q', tag = null;
  const opts = [], stmts = [], pairs = [], items = [], rows = [];
  const addLine = (L) => {
    const t = L.t; let m;
    if (/^(?:đáp\s*án|answer)\s*[:：]?\s*$/i.test(t)) { if (state === 'q') state = 'q2'; return; } // "Đáp án:" chỉ là tiêu đề, các phương án ở dưới
    if (t.includes(CELL)) { // một hàng của bảng
      const parts = t.split(CELL); let k = 0; const cells = parts.map((x) => { const cc = (L.c || []).slice(k, k + x.length); k += x.length + CELL.length; return { t: clean(x), c: cc.filter(Boolean).length > x.replace(/\s/g, '').length * 0.5 }; });
      rows.push(cells); state = 'row'; return;
    }
    if ((m = t.match(ANS_RE))) { ans += ' ' + m[1]; state = 'ans'; return; }
    if ((m = t.match(EXP_RE))) { exp += ' ' + m[1]; state = 'exp'; return; }
    if (state === 'exp' || state === 'ans') { exp += ' ' + t; state = 'exp'; return; }
    if (OPT_RE.test(t)) { const os = splitOptions(L); if (os.length) { opts.push(...os); state = 'opt'; return; } }
    if ((m = t.match(STMT_RE))) {
      let text = t.slice(m[0].length).trim(), val = null, mk = /^[*✓✔√]/.test(t);
      const tm = text.match(TF_END); if (tm) { val = tf(tm[1] || tm[2]); text = text.replace(TF_END, ''); }
      if (MARK_END.test(text)) { mk = true; text = text.replace(MARK_END, ''); }
      const bs = L.b.slice(m[0].length); const nb = bs.filter(Boolean).length;
      const cs = (L.c || []).slice(m[0].length).filter((x, k) => t[m[0].length + k] !== ' ');
      stmts.push({ letter: m[1], text, val, mark: mk, bold: bs.length > 0 && nb / bs.length > 0.6, col: cs.length > 0 && cs.filter(Boolean).length / cs.length > 0.6 }); state = 'stmt'; return;
    }
    if (PAIR_RE.test(t) && t.length < 200) { const [l, ...r] = t.replace(ITEM_RE, '').split(PAIR_RE); pairs.push([clean(l), clean(r.join(' '))]); state = 'pair'; return; }
    if ((m = t.match(ITEM_RE))) { items.push({ label: (m[0].match(/\d+/) || [''])[0], text: t.slice(m[0].length).trim() }); state = 'item'; return; }
    // dòng tiếp nối (văn bản bị xuống dòng)
    if (state === 'q' || state === 'q2' || state === 'row') qtext += state === 'q' ? ' ' + t : '';
    else if (state === 'opt') opts[opts.length - 1].text += ' ' + t;
    else if (state === 'stmt') stmts[stmts.length - 1].text += ' ' + t;
    else if (state === 'item') items[items.length - 1].text += ' ' + t;
    else if (state === 'pair') pairs[pairs.length - 1][1] += ' ' + t;
  };
  // phương án có thể nằm ngay trên dòng "Câu 1: ... A. x B. y"
  const head = B.head; const hm = head.t.match(/\s([*✓✔√]?)\s*A\s*[.)]\s+.*\sB\s*[.)]\s+/);
  if (hm) { const k = hm.index + 1; qtext = head.t.slice(0, k - 1); addLine({ t: head.t.slice(k), b: head.b.slice(k) }); }
  B.lines.forEach(addLine);
  const img = B.img || null;
  for (const [re, ty] of TAGS) if (re.test(qtext)) { tag = ty; qtext = qtext.replace(re, ''); }
  if (!ans.trim() && keyAns) ans = keyAns;
  qtext = clean(qtext); ans = clean(ans); exp = clean(exp);
  const nPick = (qtext.match(/\(?\s*chọn\s*(\d|hai|ba|bốn)\s*(?:đáp\s*án|phương\s*án|ý)?\s*\)?/i) || [])[1];
  const nWant = nPick ? ({ hai: 2, ba: 3, bốn: 4 }[nPick.toLowerCase()] || +nPick) : 0;

  // ---- xác định dạng câu ----
  let t = tag || (B.sec && B.sec !== 'skip' ? B.sec : null);
  if (B.sec === 'skip' && !tag) return { skip: true, num: B.num, q: qtext, why: 'Câu trả lời ngắn / tự luận – chưa hỗ trợ' };
  const W = (x) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${x})(?![\\p{L}\\p{N}])`, 'giu');
  const one1 = ans.match(/^([A-H])\s*[.)]\s/); // "Đáp án: D. Cả A và B" → chỉ lấy D
  const ansLetters = one1 ? [one1[1]] : (ans.match(W('[A-Ha-h]')) || (/^[A-H]{2,8}$/.test(ans) ? ans.split('') : [])).map((x) => x.toUpperCase());
  const ansTF = ans.match(W('đúng|sai|đ|s|true|false')) || (/^[ĐS]{2,8}$/i.test(ans.replace(/[\s,;\-–]/g, '')) ? ans.replace(/[\s,;\-–]/g, '').split('') : null);
  const ansPairs = [...ans.matchAll(/(\d{1,2})\s*[-–→>:.)]?\s*([a-hA-H])(?![\p{L}])/gu)].map((m) => [+m[1], m[2].toLowerCase()]);
  const TFW = /^(đúng|sai|có|không|true|false|yes|no|đ|s)$/i;
  // bảng "Đúng ‖ phát biểu" (cột Đúng/Sai/Có/Không đứng trước) → đưa cột đó ra cuối như bảng thường
  if (rows.length >= 2 && rows.every((r) => r.length >= 2 && TFW.test(r[0].t)) && !rows.every((r) => TFW.test(r[r.length - 1].t))) rows.forEach((r) => r.push(r.shift()));
  // "c) Lời bài hát … KHÔNG" – chữ in hoa cuối ý (có khi rơi xuống dòng riêng)
  for (const x of stmts) { const m2 = x.val === null && x.text.match(/\s*(?<![\p{L}])(CÓ|KHÔNG|ĐÚNG|SAI)$/u); if (m2) { x.val = /^(CÓ|ĐÚNG)$/.test(m2[1]); x.yn = /^(CÓ|KHÔNG)$/.test(m2[1]); x.text = x.text.slice(0, m2.index); } }
  if (!t && rows.length >= 2 && !opts.length) {
    const two = rows.filter((r) => r.length >= 2);
    if (two.length === rows.length && two.every((r) => TFW.test(r[r.length - 1].t))) t = 'yesno';
    else if (two.length === rows.length && (rows.every((r) => /^(bước|step)\s*\d+/i.test(r[0].t)) || /sắp\s*xếp|thứ\s*tự|trình\s*tự/i.test(qtext))) t = 'order';
    else if (two.length === rows.length) t = 'match';
  }
  // phương án gạch đầu dòng "• Lock (Đúng)" (bộ IC3 GS6 Level 3): đổi thành A, B, C… – trừ câu sắp xếp
  if (!opts.length && !stmts.length && !rows.length && items.length >= 2 && items.every((x) => !x.label) && !/sắp\s*xếp|thứ\s*tự|trình\s*tự|các\s*bước/i.test(qtext) && t !== 'order' && t !== 'match') {
    items.forEach((x, i) => { const mark = MARK_END.test(x.text); opts.push({ letter: String.fromCharCode(65 + i), text: x.text.replace(MARK_END, ''), mark }); }); items.length = 0;
  }
  if (!t) {
    if (pairs.length >= 2) t = 'match';
    else if (items.length >= 2 && stmts.length >= 2 && ansPairs.length >= 2) t = 'match';
    else if (!opts.length && (items.length >= 2 || stmts.length >= 2) && /sắp\s*xếp|thứ\s*tự|trình\s*tự|các\s*bước/i.test(qtext)) t = 'order';
    // "a. AND (Đúng)" chỉ đánh dấu vài ý, không ý nào "(Sai)" → là câu chọn đáp án, không phải Đúng/Sai
    else if (stmts.length && !opts.length && ((stmts.some((s) => s.val === false) || stmts.every((s) => s.val !== null)) || ansTF || /đúng\s*hay\s*sai|đúng\s*[\/-]\s*sai|đúng\s*sai/i.test(qtext))) t = 'yesno';
    else if (opts.length >= 2) t = 'one';
    else if (stmts.length >= 2) t = 'one';
    else return { skip: true, num: B.num, q: qtext, why: 'Không thấy phương án trả lời' };
  }
  if ((t === 'one' || t === 'multi') && !opts.length && stmts.length) opts.push(...stmts.map((s) => ({ letter: s.letter.toUpperCase(), text: s.text, mark: s.mark || s.val === true, bold: s.bold, col: s.col })));
  // dấu "(Đúng)" rơi xuống dòng sau → nằm cuối phần chữ nối thêm
  for (const o of opts) if (MARK_END.test(o.text)) { o.mark = true; o.text = o.text.replace(MARK_END, ''); }

  const out = { t, q: qtext, e: exp };
  if (t === 'one' || t === 'multi') {
    if (opts.length < 2) return { skip: true, num: B.num, q: qtext, why: 'Cần ít nhất 2 phương án' };
    out.o = opts.map((o) => clean(o.text));
    let correct = ansLetters.map((l) => opts.findIndex((o) => o.letter === l)).filter((i) => i >= 0);
    if (!correct.length) correct = opts.map((o, i) => (o.mark ? i : -1)).filter((i) => i >= 0);
    if (!correct.length) { const nc = opts.filter((o) => o.col).length; if (nc && nc < opts.length) correct = opts.map((o, i) => (o.col ? i : -1)).filter((i) => i >= 0); }
    if (!correct.length) { const nb = opts.filter((o) => o.bold).length; if (nb && nb < opts.length) correct = opts.map((o, i) => (o.bold ? i : -1)).filter((i) => i >= 0); }
    correct = [...new Set(correct)];
    if (t === 'one' && (correct.length > 1 || nWant > 1)) t = out.t = 'multi';
    if (!correct.length) { warn.push('Chưa tìm thấy đáp án đúng – hãy chọn lại'); correct = [0]; }
    if (out.t === 'one') { out.a = correct[0]; if (BLANK.test(qtext)) out.t = 'drop'; }
    else { out.a = correct; out.n = correct.length; if (nWant && nWant !== correct.length) warn.push(`Đề ghi chọn ${nWant} nhưng tìm thấy ${correct.length} đáp án`); }
  }
  if (t === 'yesno' && rows.length >= 2 && !stmts.length) {
    out.s = rows.map((r) => r.slice(0, -1).map((c) => c.t).join(' – '));
    out.a = rows.map((r) => /^(đúng|có|true|yes|đ)$/i.test(r[r.length - 1].t));
    if (rows.some((r) => /^(có|không|yes|no)$/i.test(r[r.length - 1].t))) out.lab = ['Có', 'Không'];
  } else if (t === 'yesno') {
    const src = stmts.length ? stmts : opts.map((o) => ({ ...o, val: null }));
    if (!src.length) return { skip: true, num: B.num, q: qtext, why: 'Không thấy các ý a), b), c)…' };
    out.s = src.map((s) => clean(s.text));
    let vals = src.map((s) => s.val);
    if (vals.some((v) => v === null) && ansTF && ansTF.length >= src.length) vals = ansTF.slice(0, src.length).map(tf);
    if (vals.some((v) => v === null)) { const byLetter = [...ans.matchAll(/([a-h])\s*[).:\-–]?\s*(đúng|sai|đ|s)(?![\p{L}])/giu)]; byLetter.forEach((m) => { const i = src.findIndex((s) => s.letter.toLowerCase() === m[1].toLowerCase()); if (i >= 0) vals[i] = tf(m[2]); }); }
    if (vals.some((v) => v === null) && src.some((s) => s.mark || s.bold) && !src.every((s) => s.bold)) vals = src.map((s) => !!(s.mark || s.bold));
    if (vals.some((v) => v === null)) { warn.push('Chưa rõ ý nào Đúng/Sai – hãy kiểm tra lại'); vals = vals.map((v) => v ?? true); }
    out.a = vals;
    if (src.some((x) => x.yn) || /chọn\s*có\s*nếu|chọn\s*có\s*hoặc\s*không/i.test(qtext)) out.lab = ['Có', 'Không'];
  }
  if (t === 'match') {
    if (rows.length >= 2 && !pairs.length) { out.L = rows.map((r) => r.slice(0, -1).map((c) => c.t).join(' – ')); out.R = rows.map((r) => r[r.length - 1].t); out.a = rows.map((_, i) => i); }
    else if (pairs.length >= 2) { out.L = pairs.map((p) => p[0]); out.R = pairs.map((p) => p[1]); out.a = pairs.map((_, i) => i); }
    else {
      const left = items.length ? items : opts.map((o) => ({ text: o.text })), right = stmts.length ? stmts : [];
      if (left.length < 2 || right.length < 2) return { skip: true, num: B.num, q: qtext, why: 'Câu ghép nối cần các dòng dạng “Vế trái = Vế phải”' };
      out.L = left.map((x) => clean(x.text)); out.R = right.map((x) => clean(x.text));
      out.a = out.L.map((_, i) => { const p = ansPairs.find((x) => x[0] === i + 1); const k = p ? right.findIndex((r) => r.letter === p[1]) : -1; return k >= 0 ? k : i; });
      if (!ansPairs.length) warn.push('Chưa có đáp án ghép (vd: 1-b, 2-a) – đang ghép theo thứ tự');
      if (out.R.length !== out.L.length) warn.push('Số vế trái và vế phải khác nhau');
    }
  }
  if (t === 'order' && rows.length >= 2 && !items.length) {
    const rs = rows.map((r, i) => ({ n: +((r[0].t.match(/\d+/) || [])[0] || i + 1), text: r.length > 1 ? r.slice(1).map((c) => c.t).join(' – ') : r[0].t }));
    out.items = (rs.every((r) => /^(bước|step)/i.test(rows[rs.indexOf(r)][0].t)) ? rs.slice().sort((a, b) => a.n - b.n) : rs).map((r) => r.text);
  } else if (t === 'order') {
    const src = items.length >= 2 ? items.map((x, i) => ({ key: x.label || String(i + 1), text: x.text })) : stmts.length >= 2 ? stmts.map((x) => ({ key: x.letter, text: x.text })) : opts.map((x) => ({ key: x.letter.toLowerCase(), text: x.text }));
    if (src.length < 2) return { skip: true, num: B.num, q: qtext, why: 'Câu sắp xếp cần ít nhất 2 bước' };
    const keys = ans.match(/(?<![\p{L}\p{N}])(\d{1,2}|[a-hA-H])(?![\p{L}\p{N}])/gu);
    let order = null;
    if (keys && keys.length === src.length) { const idx = keys.map((k) => src.findIndex((s) => s.key.toLowerCase() === k.toLowerCase())); if (idx.every((i) => i >= 0) && new Set(idx).size === idx.length) order = idx; }
    out.items = (order || src.map((_, i) => i)).map((i) => clean(src[i].text));
    if (!order && ans) warn.push('Không hiểu đáp án thứ tự – đang giữ thứ tự như trong đề');
  }
  if (img) out._img = img;
  if (!out.q) warn.push('Thiếu nội dung câu hỏi');
  return { num: B.num, q: out, warn };
}

// ---------------- 3) BẢNG TÍNH (Excel/CSV): mỗi hàng một câu ----------------
// Nhận cột theo tiêu đề (Câu hỏi | A | B | C | D | Đáp án | Giải thích); không có tiêu đề thì đoán
// (cột đầu là câu hỏi, cột cuối là chữ cái đáp án). Bảng không giống mẫu → đọc như văn bản.
const low = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
export function parseRows(rows) {
  rows = rows.map((r) => r.map((x) => String(x ?? '').trim()));
  const isLet = (x) => /^[A-Ha-h](\s*[,;và&]+\s*[A-Ha-h])*$/.test(x.trim());
  let hi = rows.findIndex((r) => r.some((c) => /cau ?hoi|noi dung|question|de bai|^cau$/.test(low(c))));
  let col = null;
  if (hi >= 0) {
    const h = rows[hi].map(low), f = (re) => h.findIndex((c) => re.test(c));
    const opt = h.map((c, i) => (/^(?:phuong an|lua chon|dap an|option|pa|lc)?\s*[a-h]$/.test(c) ? i : -1)).filter((i) => i >= 0);
    col = { q: f(/cau ?hoi|noi dung|question|de bai|^cau$/), o: opt, a: h.findIndex((c, i) => !opt.includes(i) && /dap an|answer|key|^da$/.test(c)), e: f(/giai thich|loi giai|explain|huong dan/) };
    if (col.o.length < 2) col = null;
  }
  if (!col) { // không tiêu đề: cột cuối là chữ cái đáp án ở phần lớn các hàng
    const n = Math.max(...rows.map((r) => r.length));
    if (n >= 4 && rows.filter((r) => isLet(r[r.length - 1] || '')).length >= rows.length * 0.6) { hi = -1; col = { q: 0, o: Array.from({ length: n - 2 }, (_, i) => i + 1), a: n - 1, e: -1 }; }
  }
  if (!col) return null;
  const out = [];
  rows.slice(hi + 1).forEach((r, k) => {
    const q = r[col.q] || ''; if (!q) return;
    const o = col.o.map((i) => r[i] || '').filter(Boolean), raw = col.a >= 0 ? r[col.a] || '' : '', warn = [];
    if (o.length < 2) return out.push({ skip: true, num: k + 1, q, why: 'Cần ít nhất 2 phương án' });
    let a = isLet(raw) ? raw.toUpperCase().match(/[A-H]/g).map((x) => x.charCodeAt(0) - 65) : /^\d+([,; ]+\d+)*$/.test(raw) ? raw.match(/\d+/g).map((x) => +x - 1) : o.map((x, i) => (raw && low(x) === low(raw) ? i : -1));
    a = [...new Set(a.filter((i) => i >= 0 && i < o.length))];
    if (!a.length) { warn.push('Chưa tìm thấy đáp án đúng – hãy chọn lại'); a = [0]; }
    const item = a.length > 1 ? { t: 'multi', q, o, a, n: a.length } : { t: 'one', q, o, a: a[0] };
    if (item.t === 'one' && BLANK.test(q)) item.t = 'drop';
    if (col.e >= 0 && r[col.e]) item.e = r[col.e];
    out.push({ num: k + 1, q: item, warn });
  });
  return out;
}
// bảng tính không theo mẫu → ghép các ô thành dòng chữ rồi nhận dạng như văn bản
export const rowsToText = (rows) => ({ lines: rows.map((r) => makeLine([{ s: r.filter(Boolean).join(r.length > 1 && r.filter(Boolean).length > 1 ? CELL : ''), b: false }])), pages: 1, scanned: false });

export function parseQuestions(extracted) {
  const { blocks, keys } = blockLines(unglueAll(extracted.lines));
  return blocks.map((B) => parseBlock(B, keys[B.num]));
}

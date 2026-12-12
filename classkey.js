// Định danh lớp dùng chung (Firebase, LAN, máy GV): một GV có thể dạy nhiều trường, nên lớp = Trường + Lớp
// "THCS Lê Lợi" + "7A" → "THCS_LE_LOI_7A"; HS không ghi trường → chỉ "7A"
const cid = (c) => String(c || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'D').trim().toUpperCase().replace(/[.#$[\]/\s:]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
const classKey = (school, cls) => cid((String(school || '').trim() ? school + '/' : '') + cls);
// "Lớp phụ trách": "THCS Lê Lợi: 7A, 7B; THCS Kim Đồng: 8C" (xuống dòng = ;) hoặc chỉ "7A, 7B" khi không ghi trường
// → ["THCS Lê Lợi/7A", "THCS Lê Lợi/7B", "THCS Kim Đồng/8C"]
function parseCls(v) {
  if (Array.isArray(v)) return [...new Set(v.map((x) => String(x).trim()).filter(Boolean))];
  const out = [];
  for (const g of String(v || '').split(/[;\n]+/)) {
    const i = g.indexOf(':'), school = i >= 0 ? g.slice(0, i).trim().replace(/\s+/g, ' ') : '', list = i >= 0 ? g.slice(i + 1) : g;
    for (const c of list.split(/[,\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean)) out.push(school ? school + '/' + c : c);
  }
  return [...new Set(out)];
}
// hiển thị lại cho ô nhập: gộp theo trường
const showCls = (list) => { const g = new Map(); for (const x of parseCls(list)) { const i = x.lastIndexOf('/'), s = i >= 0 ? x.slice(0, i) : '', c = i >= 0 ? x.slice(i + 1) : x; if (!g.has(s)) g.set(s, []); g.get(s).push(c); } return [...g].map(([s, c]) => (s ? s + ': ' : '') + c.join(', ')).join('; '); };
module.exports = { cid, classKey, parseCls, showCls };

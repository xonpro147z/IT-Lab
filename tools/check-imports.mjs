// Kiểm tra trước khi build: mọi file được import / require / <script src> đều tồn tại và mọi tên được import đều thật sự được export.
// Bắt đúng lỗi "bản thiếu file" (vd. thiếu src/ic3/levels.js, qrender.js cũ chưa có fmt) → app trắng trang / đứng màn hình tải.
// Chạy: node tools/check-imports.mjs   (thoát mã 1 nếu có lỗi)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)) /* pathname hỏng trên Windows (D:\D:\...) */, '..');
const SKIP = /node_modules|[\\/]vendor[\\/]|[\\/]dist[\\/]|[\\/]\.git[\\/]|[\\/]tools[\\/]anatomy-thl[\\/]/;
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (SKIP.test(p + '/')) continue; e.isDirectory() ? walk(p, out) : out.push(p); } return out; };
const files = walk(ROOT).filter((f) => /\.(m?js|html)$/.test(f));
const errs = [], rel = (f) => path.relative(ROOT, f);
const strip = (s) => s.replace(/^\s*\/\*[\s\S]*?\*\//gm, '').replace(/^\s*\/\/.*$/gm, ''); // chỉ bỏ chú thích đứng đầu dòng (regex/chuỗi có /* hay // ở giữa dòng không bị cắt nhầm)

// tên được export của một file ES module
const EXP = new Map();
function exportsOf(f) {
  if (EXP.has(f)) return EXP.get(f);
  const s = strip(fs.readFileSync(f, 'utf8')), names = new Set();
  for (const m of s.matchAll(/(?:^|;[ \t]*)export\s+(?:async\s+)?(?:function\*?|class)\s+([\w$]+)/gm)) names.add(m[1]);
  for (const m of s.matchAll(/(?:^|;[ \t]*)export\s+(?:const|let|var)\s+([\w$]+)/gm)) names.add(m[1]);
  for (const m of s.matchAll(/^export\s+(?:const|let|var)\s+([\s\S]*?);\s*$/gm)) { // export const A = …, B = …;  (tên ở mức ngoặc 0)
    let d = 0, tok = '', start = true;
    for (const ch of m[1]) {
      if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
      if (d === 0 && ch === ',') { start = true; tok = ''; continue; }
      if (start) { if (/[\w$]/.test(ch)) tok += ch; else if (tok) { names.add(tok); start = false; } }
    }
    if (start && tok) names.add(tok);
  }
  for (const m of s.matchAll(/\bexport\s*\{([^}]*)\}/g)) for (const p of m[1].split(',')) { const n = p.trim().split(/\s+as\s+/).pop(); if (n) names.add(n); }
  if (/^export\s+default\b/m.test(s)) names.add('default');
  for (const m of s.matchAll(/^export\s*\*\s*from\s*['"](.+?)['"]/gm)) names.add('*'); // xuất lại tất cả: không kiểm chi tiết
  EXP.set(f, names); return names;
}
const resolveRel = (from, spec) => { const p = path.resolve(path.dirname(from), spec.split('?')[0]); return fs.existsSync(p) && fs.statSync(p).isFile() ? p : fs.existsSync(p + '.js') ? p + '.js' : null; };

for (const f of files) {
  const raw = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.html')) {
    for (const m of raw.matchAll(/<script[^>]*\ssrc=["']([^"']+)["']/g)) if (!/^(https?:|data:|\/)/.test(m[1]) && !resolveRel(f, m[1])) errs.push(`${rel(f)}: <script src="${m[1]}"> không có file`);
    continue;
  }
  const s = strip(raw);
  // ES module: import … from './x.js' / export … from './x.js' / import('./x.js')
  for (const m of s.matchAll(/^\s*(?:import|export)\s+((?:[\w$*\s,]*\{[^}]*\})|[\w$*][\w$*\s,]*?)\s+from\s+['"](\.{1,2}\/[^'"]+)['"]/gm)) {
    const t = resolveRel(f, m[2]); if (!t) { errs.push(`${rel(f)}: import '${m[2]}' – không có file`); continue; }
    const b = m[1].match(/\{([\s\S]*)\}/); if (!b || !/\.m?js$/.test(t)) continue;
    const ex = exportsOf(t); if (ex.has('*')) continue;
    for (const p of b[1].split(',')) { const n = p.trim().split(/\s+as\s+/)[0].trim(); if (n && n !== 'type' && !ex.has(n)) errs.push(`${rel(f)}: '${n}' không được export từ ${rel(t)}`); }
  }
  for (const m of s.matchAll(/\bimport\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) if (!resolveRel(f, m[1])) errs.push(`${rel(f)}: import('${m[1]}') – không có file`);
  // CommonJS: require('./x')
  for (const m of s.matchAll(/\brequire\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) if (!resolveRel(f, m[1]) && !fs.existsSync(path.resolve(path.dirname(f), m[1], 'index.js'))) errs.push(`${rel(f)}: require('${m[1]}') – không có file`);
}

if (errs.length) { console.error(`✗ ${errs.length} lỗi liên kết file:\n  ` + errs.join('\n  ')); process.exit(1); }
console.log(`✓ ${files.length} file: mọi import/require/<script src> đều khớp`);

// Làm việc với Scratch VM: dựng dự án từ dữ liệu, chạy thử, chấm bước, rồi trả mọi thứ về như cũ
import { doc, dung, vetEm, soMau } from './khoi.js';
import { maSau } from './du-an.js';
import { NEN, PHANG } from './hinh.js';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[!.?,…]+$/g, '').trim();
let vm; export const datVm = (v) => (vm = v);
const sprites = () => vm.runtime.targets.filter((t) => !t.isStage && t.isOriginal), stage = () => vm.runtime.targets.find((t) => t.isStage);
const allBlocks = () => vm.runtime.targets.flatMap((t) => Object.values(t.blocks._blocks || {}));
const tim = (ten) => sprites().find((t) => norm(t.sprite.name) === norm(ten));
const findVar = (name) => { const n = norm(name); for (const t of vm.runtime.targets) for (const v of Object.values(t.variables || {})) if (v.type === '' && norm(v.name) === n) return v; };

export function snapshot() { return vm.runtime.targets.filter((t) => t.isOriginal).map((t) => ({ t, x: t.x, y: t.y, dir: t.direction, size: t.size, vis: t.visible, cos: t.currentCostume, fx: { ...t.effects }, rot: t.rotationStyle, vars: Object.fromEntries(Object.entries(t.variables || {}).map(([k, v]) => [k, JSON.parse(JSON.stringify(v.value))])) })); }
export function restore(snap) {
  for (const s of snap) {
    if (!vm.runtime.targets.includes(s.t)) continue;
    if (!s.t.isStage) { s.t.setRotationStyle(s.rot); s.t.setXY(s.x, s.y); s.t.setDirection(s.dir); s.t.setSize(s.size); s.t.setVisible(s.vis); } s.t.setCostume(s.cos); for (const k in s.fx) s.t.setEffect(k, s.fx[k]);
    for (const [k, v] of Object.entries(s.vars)) if (s.t.variables[k]) s.t.variables[k].value = v;
  }
}

// ----- dùng cho các thử thách cũ -----
async function run(opts = {}) {
  const main = sprites()[0]; if (!main) throw new Error('Dự án chưa có nhân vật nào.'); vm.stopAll(); await sleep(60);
  if (opts.setup) { const s = opts.setup; if (s.x !== undefined) main.setXY(s.x, s.y); if (s.dir !== undefined) main.setDirection(s.dir); }
  if (opts.resetVars) for (const [n, v] of Object.entries(opts.resetVars)) { const vr = findVar(n); if (vr) vr.value = v; }
  const says = [], sayAfterAnswer = [], path = []; let answered = false, costumeChanges = 0, lastCos = main.currentCostume; const answers = [...(opts.answers || [])];
  const onSay = (target, type, text) => { if (target && !target.isOriginal && target.sprite !== main.sprite) return; if (text === '' || text === undefined || text === null) return; says.push(String(text)); if (answered) sayAfterAnswer.push(String(text)); };
  const onQ = (q) => { if (q === null) return; setTimeout(() => { answered = true; vm.runtime.emit('ANSWER', answers.length ? answers.shift() : ''); }, 120); };
  vm.runtime.on('SAY', onSay); vm.runtime.on('QUESTION', onQ);
  const samp = setInterval(() => { path.push([main.x, main.y]); if (main.currentCostume !== lastCos) { costumeChanges++; lastCos = main.currentCostume; } }, 8); path.push([main.x, main.y]);
  if (opts.flag) vm.greenFlag(); for (const k of opts.keys || []) { await sleep(80); vm.postIOData('keyboard', { key: k, isDown: true }); await sleep(60); vm.postIOData('keyboard', { key: k, isDown: false }); }
  const t0 = Date.now(), max = opts.ms || 3000; let idle = 0; while (Date.now() - t0 < max) { await sleep(50); idle = vm.runtime.threads.length === 0 ? idle + 1 : 0; if (idle >= 4 && Date.now() - t0 > 300) break; }
  clearInterval(samp); path.push([main.x, main.y]); const out = { says, sayAfterAnswer, path, costumeChanges, main: { x: main.x, y: main.y, dir: main.direction }, vars: {} };
  for (const n of Object.keys(opts.resetVars || {})) { const v = findVar(n); out.vars[n] = v ? v.value : undefined; } vm.runtime.off('SAY', onSay); vm.runtime.off('QUESTION', onQ); vm.stopAll(); return out;
}
export const env = { norm, run, has: (op) => allBlocks().some((b) => b.opcode === op), count: (op) => allBlocks().filter((b) => b.opcode === op).length, varValue: (n) => { const v = findVar(n); return v ? v.value : undefined; } };

// ----- dựng dự án -----
const ma32 = (s) => { let h = [2166136261, 5381, 52711, 1099511]; for (const c of s) h = h.map((x, i) => Math.imul(x ^ c.charCodeAt(0), 16777619 + i * 2)); return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join(''); };
function amThanh(f1, f2, dai) { const R = 22050, n = (R * dai) | 0, b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, R, true); b.setUint32(28, R * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true); let p = 0; for (let i = 0; i < n; i++) { const t = i / n; p += ((f1 + (f2 - f1) * t) * 2 * Math.PI) / R; b.setInt16(44 + i * 2, Math.sin(p) * Math.exp(-4 * t) * Math.min(1, i / 60) * 11000, true); } return { data: new Uint8Array(b.buffer), n }; }
const ANH = new Map();
async function anh(h, v) { // v: xoay hình sang phải, đổi sắc màu
  const k = h + (v.xoay ? '-x' : '') + (v.mau || ''); if (ANH.has(k)) return ANH.get(k); let o;
  if (PHANG[h]) { const m = PHANG[h].match(/width="(\d+)" height="(\d+)"/); o = { fmt: 'svg', data: new TextEncoder().encode(PHANG[h]), cx: m[1] / 2, cy: m[2] / 2 }; }
  else { let bl = await (await fetch(new URL(`hinh/${h}.png`, import.meta.url))).blob(); if (v.xoay || v.mau) { const im = await createImageBitmap(bl), c = document.createElement('canvas'); c.width = c.height = 240; const g = c.getContext('2d'); g.translate(120, 120); if (v.xoay) g.rotate(Math.PI / 2); if (v.mau) g.filter = `hue-rotate(${v.mau}deg)`; g.drawImage(im, -120, -120); bl = await new Promise((r) => c.toBlob(r)); } o = { fmt: 'png', data: new Uint8Array(await bl.arrayBuffer()), cx: 120, cy: 120, res: 2 }; }
  o.id = ma32(k); ANH.set(k, o); return o;
}
// buoc: làm sẵn tới bước nào (-1 = bản khởi đầu, chỉ có hình, biến và danh sách)
export async function dungDuAn(d, buoc) {
  const kho = vm.runtime.storage, T = kho.AssetType, bo = (loai, fmt, data, id) => kho.builtinHelper._store(loai, fmt, data, id), mS = ma32('stage' + d.id);
  const bien = Object.fromEntries(Object.entries(d.bien).map(([n, v]) => ['v-' + ma32(n).slice(0, 12), [n, v]])), ds = Object.fromEntries(Object.entries(d.ds).map(([n, v]) => ['l-' + ma32(n).slice(0, 12), [n, [...v]]])), tin = Object.fromEntries(d.tin.map((n) => ['t-' + ma32(n).slice(0, 12), n]));
  const id = (o, f) => (n) => Object.keys(o).find((k) => f(o[k]) === n) || 'x-' + ma32(n).slice(0, 12), ten = { bien: id(bien, (x) => x[0]), ds: id(ds, (x) => x[0]), tin: id(tin, (x) => x) };
  const am = [['tinh', 880, 1320, .28], ['bup', 260, 90, .22]].map(([n, a, b, t]) => { const s = amThanh(a, b, t), i = ma32('am' + n); bo(T.Sound, 'wav', s.data, i); return { name: n, assetId: i, dataFormat: 'wav', format: '', rate: 22050, sampleCount: s.n, md5ext: i + '.wav' }; });
  const M = maSau(d, buoc), targets = [{ isStage: true, name: 'Stage', variables: bien, lists: ds, broadcasts: tin, blocks: {}, comments: {}, currentCostume: 0, costumes: d.nen.map((n) => { const i = ma32('nen' + n); bo(T.ImageVector, 'svg', new TextEncoder().encode(NEN[n]), i); return { name: n, assetId: i, md5ext: i + '.svg', dataFormat: 'svg', rotationCenterX: 240, rotationCenterY: 180 }; }), sounds: am, volume: 100, layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null }];
  let lop = 1; for (const [n, v] of Object.entries(d.nv)) {
    const cos = await Promise.all(v.h.split(',').map(async (h) => { const a = await anh(h, v); bo(a.fmt === 'svg' ? T.ImageVector : T.ImageBitmap, a.fmt, a.data, a.id); return { name: h, assetId: a.id, md5ext: `${a.id}.${a.fmt}`, dataFormat: a.fmt, rotationCenterX: a.cx, rotationCenterY: a.cy, ...(a.res ? { bitmapResolution: a.res } : {}) }; }));
    const L = Object.keys(M).filter((k) => k.split('#')[0] === n).map((k) => doc(M[k])); targets.push({ isStage: false, name: n, variables: {}, lists: {}, broadcasts: {}, blocks: dung(L, { ...ten, p: mS.slice(0, 4) + lop }), comments: {}, currentCostume: 0, costumes: cos, sounds: am, volume: 100, layerOrder: lop++, visible: true, x: v.x, y: v.y, size: v.s, direction: v.d ?? 90, draggable: false, rotationStyle: v.kx || 'all around' });
  }
  const monitors = Object.entries(bien).filter(([, [n]]) => !(d.an || []).includes(n)).map(([k, [n, v]], i) => ({ id: k, mode: 'default', opcode: 'data_variable', params: { VARIABLE: n }, spriteName: null, value: v, width: 0, height: 0, x: 5, y: 5 + i * 27, visible: true, sliderMin: 0, sliderMax: 100, isDiscrete: true }));
  return JSON.stringify({ targets, monitors, extensions: d.pen ? ['pen'] : [], meta: { semver: '3.0.0', vm: '0.2.0', agent: 'IT Island' } });
}

// ----- chạy thử một bước và quan sát -----
async function quanSat(kt) {
  vm.stopAll(); await sleep(50); for (const [n, v] of Object.entries(kt.bien || {})) { const x = findVar(n); if (x) x.value = v; } if (kt.trang) { const t = tim(kt.trang[0]); if (t) t.setCostume(kt.trang[1]); } if (kt.tai) { const t = tim(kt.tai[0]); if (t) t.setXY(kt.tai[1], kt.tai[2]); }
  const D = {}, ghi = (k, v) => { const a = (D[k] ||= []); if (a.at(-1) !== v) a.push(v); }, noi = [], dap = [...(kt.dap || [])];
  const nhin = () => { for (const t of vm.runtime.targets) { if (t.isStage) { ghi('nen', t.currentCostume); for (const v of Object.values(t.variables)) if (v.type === '') ghi('$' + norm(v.name), v.value); continue; } const n = norm(t.sprite.name); if (!t.isOriginal) { ghi(n + '.ban', 1); continue; } for (const [k, v] of [['x', t.x], ['y', t.y], ['dir', t.direction], ['size', t.size], ['cos', t.currentCostume], ['vis', t.visible], ['mau', t.effects.color]]) ghi(n + '.' + k, v); } };
  const onSay = (t, _, s) => { if (t && s !== '' && s != null) noi.push([norm(t.sprite.name), String(s)]); }, onQ = (q) => { if (q !== null) setTimeout(() => vm.runtime.emit('ANSWER', dap.length ? dap.shift() : ''), 60); }; vm.runtime.on('SAY', onSay); vm.runtime.on('QUESTION', onQ);
  const phim = (d) => (kt.k || []).forEach((key) => vm.postIOData('keyboard', { key, isDown: d })), chuot = () => kt.chuot && vm.postIOData('mouse', { x: 240 + kt.chuot[0], y: 180 - kt.chuot[1], canvasWidth: 480, canvasHeight: 360 }); nhin(); chuot(); if (kt.co) vm.greenFlag();
  const t0 = Date.now(), tre = kt.tre || 60; let bam = false; const mo = kt.dua && setInterval(() => { const a = tim(kt.dua[0]), b = tim(kt.dua[1]), t = Date.now() - t0; if (!a || !b || t < 40) return; if (t < kt.ms * .45) a.setXY(b.x, b.y); else if (kt.q.some((q) => q.includes('.gan:'))) a.setXY(Math.max(-150, Math.min(0, b.x)) + 20, 60); }, 25);
  const mat = setInterval(nhin, 12); while (Date.now() - t0 < kt.ms + (kt.tre || 0)) { await sleep(25); if (!bam && Date.now() - t0 > tre) { bam = true; D.moc = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.length - 1])); phim(true); if (kt.bam) { const t = tim(kt.bam); if (t) vm.runtime.startHats('event_whenthisspriteclicked', null, t); } } }
  nhin(); clearInterval(mat); clearInterval(mo); const cuoi = Object.fromEntries(sprites().map((t) => [norm(t.sprite.name), [t.x, t.y]])); phim(false); vm.runtime.off('SAY', onSay); vm.runtime.off('QUESTION', onQ); vm.stopAll(); return { D, noi, cuoi };
}
const TT = { x: 'vị trí ngang', y: 'độ cao', dir: 'hướng', size: 'kích thước', cos: 'trang phục', vis: 'ẩn hoặc hiện', mau: 'màu' };
function xet(q, { D, noi, cuoi }) { // → '' nếu đạt, ngược lại câu mô tả điều quan sát được
  let m = q.match(/^\$(.+?)([+~-]|[<>][-\d.]+)$/); const tang = (a) => { let lo = Infinity; return a.some((v) => { v = +v; const r = v > lo + .3; lo = Math.min(lo, v); return r; }); }, giam = (a) => tang(a.map((v) => -v));
  const so = (a, d, t) => { if (d === '~') return a.length > 1 ? '' : `${t} không thay đổi`; if (d === '+') return tang(a) ? '' : `${t} không tăng`; if (d === '-') return giam(a) ? '' : `${t} không giảm`; const n = +d.slice(1), v = a.at(-1); return (d[0] === '<' ? a.every((x) => x < n) : +v > n) ? '' : d[0] === '<' ? `${t} vượt quá mức cho phép` : `${t} đang là ${v}`; };
  if (m) { const a = D['$' + norm(m[1])]; return a ? so(a, m[2], `biến ${m[1]}`) : `chưa thấy biến ${m[1]}`; } if (q === 'nen~') return D.nen.length > 1 ? '' : 'phông nền không đổi';
  m = q.match(/^(.+?)\.(\w+)([+~-]|[<>][-\d.]+|:.+)?$/); const [, ten, k, d] = m, n = norm(ten); if (!D[n + '.x']) return `không thấy nhân vật ${ten}`;
  if (k === 'noi') { const L = noi.filter((x) => x[0] === n).map((x) => x[1]); return !L.length ? `${ten} chưa nói gì` : d && !L.some((x) => norm(x).includes(norm(d.slice(1)))) ? `${ten} nói “${L.at(-1)}”` : ''; }
  if (k === 'ban') return D[n + '.ban'] ? '' : `chưa thấy bản sao nào của ${ten}`; if (k === 'dichuyen') return D[n + '.x'].length + D[n + '.y'].length > 3 ? '' : `${ten} chưa di chuyển`; if (k === 'gan') { const a = cuoi[n], b = cuoi[norm(d.slice(1))]; return a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 45 ? '' : `${ten} chưa đi theo ${d.slice(1)}`; }
  if (k === 'dinh') { const a = D[n + '.y'], i = D.moc[n + '.y']; return Math.max(...a.slice(i)) > a[i] + 8 ? '' : `${ten} chưa nhảy lên`; } return so(D[n + '.' + k], d, `${TT[k]} của ${ten}`);
}
// chấm bước i: những khối mới của bước phải có mặt, rồi chạy thật để xem kết quả
export async function chamBuoc(d, i) {
  const M = maSau(d, i), T = maSau(d, i - 1), cu = new Set(), khoa = (b) => JSON.stringify([b.k, b.a]), thieu = [], chuaCo = []; Object.entries(T).forEach(([n, m]) => { const q = (L) => L.forEach((b) => { cu.add(n.split('#')[0] + khoa(b)); if (b.con) q(b.con); if (b.khac) q(b.khac); }); q(doc(m)); });
  for (const n of new Set(Object.keys(d.buoc[i].m).map((k) => k.split('#')[0]))) { const t = tim(n); if (!t) { chuaCo.push(n); continue; } const mau = Object.keys(M).filter((k) => k.split('#')[0] === n), moi = soMau(mau.map((k) => doc(M[k])), vetEm(t.blocks._blocks)); const nhan = mau.filter((k) => !(k in T)).map((k) => khoa(doc(M[k])[0])); moi.forEach((x) => { if (!cu.has(n + khoa(x.b)) || nhan.includes(khoa(x.mu))) thieu.push({ nv: n, ...x }); }); }
  if (chuaCo.length || thieu.length) return { ok: false, thieu, chuaCo };
  const kt = d.buoc[i].kt; if (!kt) return { ok: true, chay: false }; const s = snapshot(); let sai; try { let r = await quanSat(kt); sai = kt.q.map((q) => xet(q, r)).filter(Boolean); if (sai.length) { restore(s); r = await quanSat({ ...kt, ms: kt.ms * 2 }); sai = kt.q.map((q) => xet(q, r)).filter(Boolean); } } finally { restore(s); } return { ok: !sai.length, sai, thieu, chuaCo, chay: true };
}

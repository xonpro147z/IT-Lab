// Viết khối Scratch bằng chữ gọn → (1) dựng dự án thật cho Scratch VM, (2) vẽ hình khối cho phần gợi ý, (3) so mã của em với mẫu.
// Mỗi dòng một khối, thụt 1 dấu cách = nằm trong khối trên. (a b) là khối giá trị, $Điểm là biến, "…" là chữ. Tên khối lấy đúng chữ trong Scratch tiếng Việt.
export const NHOM = { motion: ['Chuyển động', '#4c97ff'], looks: ['Hiển thị', '#9966ff'], sound: ['Âm thanh', '#cf63cf'], event: ['Sự kiện', '#ffbf00'], control: ['Điều khiển', '#ffab19'], sensing: ['Cảm biến', '#5cb1d6'], operator: ['Các phép toán', '#59c059'], data: ['Các biến số', '#ff8c1a'], pen: ['Bút vẽ', '#0fbd8c'] };
// tên: [opcode, chữ trên khối, tham số]. Tham số: n số, s chữ, b điều kiện, f ô chọn, m thực đơn (opcode thực đơn, tên ô), v biến, l danh sách, t tin nhắn
export const K = {
  co: ['event_whenflagclicked', 'Khi bấm vào lá cờ xanh'], khiphim: ['event_whenkeypressed', 'khi bấm phím %1', 'f:KEY_OPTION'], khibam: ['event_whenthisspriteclicked', 'Khi bấm vào nhân vật này'], khinhan: ['event_whenbroadcastreceived', 'khi nhận %1', 't:BROADCAST_OPTION'], khisao: ['control_start_as_clone', 'khi tôi bắt đầu là một bản sao'],
  di: ['motion_movesteps', 'di chuyển %1 bước', 'n:STEPS'], xoayphai: ['motion_turnright', 'xoay ↻ %1 độ', 'n:DEGREES'], xoaytrai: ['motion_turnleft', 'xoay ↺ %1 độ', 'n:DEGREES'], toi: ['motion_gotoxy', 'đi tới điểm x: %1 y: %2', 'n:X', 'n:Y'], den: ['motion_goto', 'đi tới %1', 'm:TO:motion_goto_menu:TO'], luot: ['motion_glidesecstoxy', 'lướt trong %1 giây tới điểm x: %2 y: %3', 'n:SECS', 'n:X', 'n:Y'], huong: ['motion_pointindirection', 'đặt hướng bằng %1', 'n:DIRECTION'], huongve: ['motion_pointtowards', 'hướng về phía đối tượng %1', 'm:TOWARDS:motion_pointtowards_menu:TOWARDS'], 'x+': ['motion_changexby', 'thay đổi x một lượng %1', 'n:DX'], 'y+': ['motion_changeyby', 'thay đổi y một lượng %1', 'n:DY'], 'x=': ['motion_setx', 'đặt x bằng %1', 'n:X'], canh: ['motion_ifonedgebounce', 'bật lại nếu chạm cạnh'],
  x: ['motion_xposition', 'tọa độ x'], y: ['motion_yposition', 'tọa độ y'],
  noi: ['looks_say', 'nói %1', 's:MESSAGE'], noilau: ['looks_sayforsecs', 'nói %1 trong %2 giây', 's:MESSAGE', 'n:SECS'], trangphuc: ['looks_switchcostumeto', 'chuyển sang trang phục %1', 'm:COSTUME:looks_costume:COSTUME'], trangke: ['looks_nextcostume', 'trang phục kế tiếp'], phongnen: ['looks_switchbackdropto', 'đổi phông nền thành %1', 'm:BACKDROP:looks_backdrops:BACKDROP'], 'to+': ['looks_changesizeby', 'đổi kích thước một lượng %1', 'n:CHANGE'], 'to=': ['looks_setsizeto', 'đặt kích thước thành %1 %', 'n:SIZE'], hien: ['looks_show', 'hiện'], an: ['looks_hide', 'ẩn'], 'hieuung+': ['looks_changeeffectby', 'thay đổi hiệu ứng %1 một lượng %2', 'f:EFFECT', 'n:CHANGE'], 'hieuung=': ['looks_seteffectto', 'đặt hiệu ứng %1 bằng %2', 'f:EFFECT', 'n:VALUE'], xoahieuung: ['looks_cleargraphiceffects', 'bỏ các hiệu ứng đồ họa'], sotrang: ['looks_costumenumbername', 'trang phục %1', 'f:NUMBER_NAME'],
  keu: ['sound_play', 'bắt đầu âm thanh %1', 'm:SOUND_MENU:sound_sounds_menu:SOUND_MENU'],
  phat: ['event_broadcast', 'phát tin %1', 't:BROADCAST_INPUT'],
  doi: ['control_wait', 'đợi %1 giây', 'n:DURATION'], lap: ['control_repeat', 'lặp lại %1', 'n:TIMES'], mai: ['control_forever', 'liên tục'], neu: ['control_if', 'nếu %1 thì', 'b:CONDITION'], neukhong: ['control_if_else', 'nếu %1 thì', 'b:CONDITION'], choden: ['control_wait_until', 'đợi đến khi %1', 'b:CONDITION'], lapden: ['control_repeat_until', 'lặp lại cho đến khi %1', 'b:CONDITION'], dung: ['control_stop', 'dừng lại %1', 'f:STOP_OPTION'], nhanban: ['control_create_clone_of', 'tạo bản sao của %1', 'm:CLONE_OPTION:control_create_clone_of_menu:CLONE_OPTION'], xoaban: ['control_delete_this_clone', 'xóa bản sao này'],
  cham: ['sensing_touchingobject', 'đang chạm %1?', 'm:TOUCHINGOBJECTMENU:sensing_touchingobjectmenu:TOUCHINGOBJECTMENU'], hoi: ['sensing_askandwait', 'hỏi %1 và đợi', 's:QUESTION'], traloi: ['sensing_answer', 'trả lời'], phim: ['sensing_keypressed', 'phím %1 được bấm?', 'm:KEY_OPTION:sensing_keyoptions:KEY_OPTION'], chuotx: ['sensing_mousex', 'tọa độ x con trỏ chuột'], khoangcach: ['sensing_distanceto', 'khoảng cách đến %1', 'm:DISTANCETOMENU:sensing_distancetomenu:DISTANCETOMENU'], bay: ['sensing_current', '%1 hiện tại', 'f:CURRENTMENU'],
  '+': ['operator_add', '%1 + %2', 'n:NUM1', 'n:NUM2'], '-': ['operator_subtract', '%1 - %2', 'n:NUM1', 'n:NUM2'], '*': ['operator_multiply', '%1 * %2', 'n:NUM1', 'n:NUM2'], '/': ['operator_divide', '%1 / %2', 'n:NUM1', 'n:NUM2'], nn: ['operator_random', 'lấy ngẫu nhiên từ %1 đến %2', 'n:FROM', 'n:TO'], '>': ['operator_gt', '%1 > %2', 's:OPERAND1', 's:OPERAND2'], '<': ['operator_lt', '%1 < %2', 's:OPERAND1', 's:OPERAND2'], '=': ['operator_equals', '%1 = %2', 's:OPERAND1', 's:OPERAND2'], va: ['operator_and', '%1 và %2', 'b:OPERAND1', 'b:OPERAND2'], khong: ['operator_not', 'không phải %1', 'b:OPERAND'], ghep: ['operator_join', 'kết hợp %1 %2', 's:STRING1', 's:STRING2'], chua: ['operator_contains', '%1 chứa ký tự %2?', 's:STRING1', 's:STRING2'],
  dat: ['data_setvariableto', 'đặt %1 thành %2', 'v:VARIABLE', 's:VALUE'], them: ['data_changevariableby', 'thay đổi %1 một lượng %2', 'v:VARIABLE', 'n:VALUE'], thu: ['data_itemoflist', 'phần tử thứ %1 của %2', 'n:INDEX', 'l:LIST'], dai: ['data_lengthoflist', 'kích thước của %1', 'l:LIST'],
  xoabut: ['pen_clear', 'Xóa tất cả'], datbut: ['pen_penDown', 'đặt bút'], mau: ['pen_setPenColorToColor', 'chọn bút màu %1', 'c:COLOR'], cobut: ['pen_setPenSizeTo', 'đặt kích thước bút vẽ bằng %1', 'n:SIZE'], doimau: ['pen_changePenColorParamBy', 'thay đổi %1 bút một lượng %2', 'm:COLOR_PARAM:pen_menu_colorParam:colorParam', 'n:VALUE'],
};
const CHU = { 'left arrow': 'mũi tên trái', 'right arrow': 'mũi tên phải', 'up arrow': 'mũi tên lên', 'down arrow': 'mũi tên xuống', space: 'phím trắng', _mouse_: 'con trỏ chuột', _random_: 'vị trí ngẫu nhiên', _edge_: 'cạnh', _myself_: 'bản thân tôi', all: 'tất cả', 'this script': 'kịch bản này', 'left-right': 'trái - phải', "don't rotate": 'không xoay', COLOR: 'màu', GHOST: 'bóng ma', BRIGHTNESS: 'độ sáng', FISHEYE: 'gương cầu', WHIRL: 'xoay', HOUR: 'giờ', MINUTE: 'phút', SECOND: 'giây', number: 'số', name: 'tên', color: 'màu' };
const MU = new Set(['co', 'khiphim', 'khibam', 'khinhan', 'khisao']), NGOAC = new Set(['lap', 'mai', 'neu', 'neukhong', 'lapden']);
export const laMu = (b) => MU.has(b.k), nhom = (k) => NHOM[K[k][0].split('_')[0]];

// ----- đọc chữ thành cây -----
function chu(s) { const o = []; const re = /\s*("([^"]*)"|[()]|[^\s()]+)/y; let m; while (re.lastIndex < s.length && (m = re.exec(s))) o.push(m[2] !== undefined ? { s: m[2] } : m[1]); return o; }
function bieu(T) { const t = T.shift(); if (t !== '(') return typeof t === 'object' ? t.s : t[0] === '$' ? { bien: t.slice(1).replace(/_/g, ' ') } : t; const k = T.shift(); if (!K[k]) throw new Error('Không có khối ' + k); const a = []; while (T[0] !== ')') { if (!T.length) throw new Error('Thiếu ngoặc đóng ở ' + k); a.push(bieu(T)); } T.shift(); K[k].slice(2).forEach((p, i) => { if (p[0] === 'l') a[i] = a[i].replace(/_/g, ' '); }); return { k, a }; }
export function doc(text) {
  const goc = [], ngan = [{ lui: -1, con: goc }]; let truoc = null;
  for (const d of text.split('\n')) {
    if (!d.trim()) continue; const lui = d.match(/^ */)[0].length; while (ngan.length > 1 && lui <= ngan.at(-1).lui) ngan.pop(); const T = chu(d.trim()), k = T.shift(), cha = ngan.at(-1);
    if (k === 'khac') { truoc = cha.con.at(-1); if (!truoc || truoc.k !== 'neukhong') throw new Error('khac không đi với neukhong'); truoc.khac = []; ngan.push({ lui, con: truoc.khac }); continue; }
    if (!K[k]) throw new Error('Không có khối ' + k); const b = { k, a: [] }; while (T.length) b.a.push(bieu(T)); const can = K[k].length - 2; if (b.a.length !== can) throw new Error(`${k} cần ${can} tham số, có ${b.a.length}: ${d}`);
    for (const v of ['v', 'l', 't', 'f']) K[k].slice(2).forEach((p, i) => { if (p[0] === v && typeof b.a[i] === 'string' && v !== 'f') b.a[i] = b.a[i].replace(/_/g, ' '); });
    cha.con.push(b); if (NGOAC.has(k)) { b.con = []; ngan.push({ lui, con: b.con }); }
  }
  return goc;
}
export const duyet = (L, f) => { const g = (b) => { if (!b || typeof b !== 'object') return; f(b); if (b.a) b.a.forEach(g); if (b.con) b.con.forEach(g); if (b.khac) b.khac.forEach(g); }; L.forEach(g); };

// ----- dựng khối cho tệp dự án Scratch 3 -----
export function dung(scripts, ten) { // scripts: mảng cây; ten: { bien, ds, tin } đổi tên → mã
  const B = {}; let n = 0; const moi = () => 'k' + (ten.p || '') + '_' + n++;
  const nhap = (id, cha, p, v) => {
    const [loai, ten1, op, o] = p.split(':'), b = B[id];
    if (loai === 'f') return (b.fields[ten1] = [v, null]); if (loai === 'v') return (b.fields[ten1] = [v, ten.bien(v)]); if (loai === 'l') return (b.fields[ten1] = [v, ten.ds(v)]);
    if (loai === 't') return ten1 === 'BROADCAST_OPTION' ? (b.fields[ten1] = [v, ten.tin(v)]) : (b.inputs[ten1] = [1, [11, v, ten.tin(v)]]);
    const bong = loai === 'n' ? [4, ''] : loai === 'c' ? [9, '#000000'] : [10, ''];
    if (v && typeof v === 'object') { const con = v.bien !== undefined ? [12, v.bien, ten.bien(v.bien)] : khoi(v, id); b.inputs[ten1] = loai === 'b' ? [2, con] : loai === 'm' ? [3, con, menu(id, op, o, '')] : [3, con, bong]; return; }
    if (loai === 'm') { b.inputs[ten1] = [1, menu(id, op, o, v)]; return; } b.inputs[ten1] = [1, [bong[0], v]];
  };
  const menu = (cha, op, o, v) => { const id = moi(); B[id] = { opcode: op, next: null, parent: cha, inputs: {}, fields: { [o]: [v, null] }, shadow: true, topLevel: false }; return id; };
  const khoi = (x, cha) => { const id = moi(), d = K[x.k]; B[id] = { opcode: d[0], next: null, parent: cha, inputs: {}, fields: {}, shadow: false, topLevel: false }; x.a.forEach((v, i) => nhap(id, cha, d[i + 2], v)); if (x.k === 'dung') B[id].mutation = { tagName: 'mutation', children: [], hasnext: 'false' }; if (x.con && x.con.length) B[id].inputs.SUBSTACK = [2, chuoi(x.con, id)]; if (x.khac && x.khac.length) B[id].inputs.SUBSTACK2 = [2, chuoi(x.khac, id)]; return id; };
  const chuoi = (L, cha) => { let dau = null, tr = null; for (const x of L) { const id = khoi(x, tr || cha); if (tr) B[tr].next = id; else dau = id; tr = id; } return dau; };
  let yy = 30; for (const L of scripts) { const id = chuoi(L, null); B[id].topLevel = true; B[id].x = 40; B[id].y = yy; let c = 0; duyet(L, (b) => b.k && !b.k.match(/^[+*/<>=-]$/) && c++); yy += 90 + c * 50; }
  return B;
}

// ----- vẽ khối bằng HTML -----
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function ve1(b, cu, la) {
  if (b.bien !== undefined) return `<span class="kv" style="--k:#ff8c1a">${esc(b.bien)}</span>`;
  const d = K[b.k], c = nhom(b.k)[1], bool = la && /^(cham|phim|khong|va|chua|[<>=])$/.test(b.k), o = (v, p) => (v && typeof v === 'object' ? ve1(v, null, true) : p[0] === 'c' ? `<i class="km" style="background:${v}"></i>` : /^[fmvlt]/.test(p) ? `<span class="kc">${esc(CHU[v] || v)}</span>` : `<span class="ko">${esc(v)}</span>`);
  const nd = d[1].split(/(%\d)/).map((t) => (/^%\d$/.test(t) ? o(b.a[t[1] - 1], d[+t[1] + 1]) : esc(t))).join('');
  if (la) return `<span class="kr ${bool ? 'kb' : ''}" style="--k:${c}">${nd}</span>`;
  const moi = cu && !cu.has(khoa(b)) ? ' moi' : '', dau = `<div class="kd">${nd}</div>`; return b.con ? `<div class="k kn${moi}" style="--k:${c}">${dau}<div class="kt">${ve(b.con, cu)}</div>${b.khac ? `<div class="kd">nếu không thì</div><div class="kt">${ve(b.khac, cu)}</div>` : ''}<div class="kh"></div></div>` : `<div class="k${MU.has(b.k) ? ' mu' : ''}${moi}" style="--k:${c}">${dau}</div>`;
}
const khoa = (b) => JSON.stringify([b.k, b.a]);
const ve = (L, cu) => L.map((b) => ve1(b, cu)).join('');
export function veKhoi(L, truoc) { let cu = null; if (truoc) { cu = new Set(); duyet(truoc, (b) => b.k && cu.add(khoa(b))); } return `<div class="khoi">${ve(L, cu)}</div>`; }

// ----- so mã của em với mẫu: mỗi đoạn mẫu tìm đoạn khớp nhất của em (cùng khối mũ), kể khối còn thiếu. Khối cùng tác dụng được coi như nhau -----
const NHU = { motion_changexby: 'dc', motion_changeyby: 'dc', motion_movesteps: 'dc', motion_setx: 'dat', motion_sety: 'dat', motion_gotoxy: 'dat', motion_goto: 'dat', motion_glidesecstoxy: 'dat', motion_glideto: 'dat', looks_say: 'noi', looks_sayforsecs: 'noi', looks_think: 'noi', looks_thinkforsecs: 'noi', sound_play: 'keu', sound_playuntildone: 'keu', event_broadcast: 'phat', event_broadcastandwait: 'phat', motion_turnright: 'xoay', motion_turnleft: 'xoay', looks_nextcostume: 'tp', looks_switchcostumeto: 'tp', control_if: 'neu', control_if_else: 'neu', operator_add: 'tinh', operator_subtract: 'tinh', control_forever: 'mai', control_repeat_until: 'mai' };
export const dau = (op, tr) => (NHU[op] || op) + (/^(event_whenkeypressed|sensing_keyoptions|event_whenbroadcastreceived|sensing_touchingobjectmenu|event_broadcast)/.test(op) && tr ? ':' + String(tr).toLowerCase() : '');
const dauMau = (b) => { const d = K[b.k], i = d.slice(2).findIndex((p) => /^[mtf]/.test(p)); return dau(d[0], /^(khiphim|khinhan|phat)$/.test(b.k) ? b.a[0] : /^(phim|cham)$/.test(b.k) ? b.a[i] : ''); };
export function vetEm(blocks) { // blocks: t.blocks._blocks → [{ mu, L: [dấu] }]
  const G = (id) => blocks[id], out = [], tr = (b) => { const f = b.fields; for (const k of ['KEY_OPTION', 'BROADCAST_OPTION', 'TOUCHINGOBJECTMENU']) if (f[k]) return f[k].value; for (const k of ['KEY_OPTION', 'TOUCHINGOBJECTMENU', 'BROADCAST_INPUT']) if (b.inputs[k]) { const s = G(b.inputs[k].block); if (s) return Object.values(s.fields)[0]?.value; } return ''; };
  for (const id in blocks) { const g = blocks[id]; if (!g.topLevel || g.shadow) continue; const L = [], di = (i) => { while (i && G(i)) { const b = G(i); if (!b.shadow) { const t = tr(b); L.push(/^sensing_(touchingobject|keypressed)$/.test(b.opcode) ? b.opcode + ':' + String(t).toLowerCase() : dau(b.opcode, t)); } for (const k in b.inputs) di(b.inputs[k].block); i = b.next; } }; di(id); out.push({ mu: L[0], L }); }
  return out;
}
export const tenKhoi = (b) => { const d = K[b.k]; return d[1].replace(/%(\d)/g, (_, i) => { const v = b.a[i - 1]; return v && typeof v === 'object' ? '…' : CHU[v] || v; }); };
export function soMau(mau, em) { // mau: mảng cây của một nhân vật → { thieu: [{ mu, b }] }
  const thieu = [], con = [...em];
  for (const L of mau) {
    const can = []; duyet(L, (b) => { if (!b.k) return; let k = dauMau(b); if (/^(phim|cham)$/.test(b.k)) k = K[b.k][0] + ':' + String(b.a[0]).toLowerCase(); can.push([k, b]); });
    let best = null, bi = -1; con.forEach((e, i) => { if (e.mu !== can[0][0]) return; const c = [...e.L], m = can.filter(([k]) => { const j = c.indexOf(k); if (j < 0) return true; c.splice(j, 1); return false; }); if (!best || m.length < best.length) { best = m; bi = i; } });
    if (bi >= 0) con.splice(bi, 1); (best || can).forEach(([, b]) => thieu.push({ mu: L[0], b }));
  }
  return thieu;
}

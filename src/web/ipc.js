// Lớp nền tảng cho trình duyệt. preload.js của bản desktop chạy NGUYÊN trên web: ở đây chỉ thay ipcRenderer bằng bản nói chuyện thẳng với máy thầy cô qua HTTP và WebSocket.
// Vì vậy window.desktop trên web và trên desktop luôn cùng một khuôn; kênh nào web không làm được thì báo lỗi rõ, không giả vờ chạy.
// web.js ghép tệp này với rt-client.js, live-client.js, preload.js thành /web/platform.js.
const enc = new TextEncoder(), J = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
// SHA-256 thuần JS: crypto.subtle không có trên địa chỉ http của phòng máy
const K = (() => { const k = [], p = (x) => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; }; for (let n = 2; k.length < 64; n++) if (p(n)) k.push(((n ** (1 / 3)) % 1) * 2 ** 32 | 0); return k; })();
function sha256(m) {
  const n = m.length, b = new Uint8Array(((n + 72) >> 6) << 6), v = new DataView(b.buffer), h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Int32Array(64), r = (x, c) => (x >>> c) | (x << (32 - c)); b.set(m); b[n] = 0x80; v.setUint32(b.length - 4, n * 8);
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getInt32(o + i * 4); for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0; }
    let [A, B, C, D, E, F, G, H] = h; for (let i = 0; i < 64; i++) { const t = (H + (r(E, 6) ^ r(E, 11) ^ r(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0, u = ((r(A, 2) ^ r(A, 13) ^ r(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0; H = G; G = F; F = E; E = (D + t) | 0; D = C; C = B; B = A; A = (t + u) | 0; }
    [A, B, C, D, E, F, G, H].forEach((x, i) => (h[i] = (h[i] + x) | 0));
  }
  const out = new Uint8Array(32), d = new DataView(out.buffer); h.forEach((x, i) => d.setInt32(i * 4, x)); return out;
}
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(''), cat = (a, b) => { const c = new Uint8Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; };
function hmac(key, msg) { let k = enc.encode(key); if (k.length > 64) k = sha256(k); const p = (x) => { const b = new Uint8Array(64).fill(x); k.forEach((v, i) => (b[i] ^= v)); return b; }; return hex(sha256(cat(p(0x5c), sha256(cat(p(0x36), enc.encode(msg)))))); }
const accHash = (u, pw) => hex(sha256(enc.encode(`thl-acc:${String(u).toLowerCase()}:${pw}`))); // cùng công thức với accounts.js

// kho nhỏ trong IndexedDB: dữ liệu của em trước khi đổi người trên máy dùng chung, đề và nội dung hỗ trợ đã tải
let dbP = null; const db = () => (dbP = dbP || new Promise((ok, no) => { const q = indexedDB.open('it-island', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
const kv = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const idbGet = (k) => kv('readonly', (s) => s.get(k)).catch(() => undefined), idbPut = (k, v) => kv('readwrite', (s) => s.put(v, k)).then(() => true, () => false);

// ---------- kết nối với máy thầy cô: cùng địa chỉ với trang này ----------
const SES = 'web.ses', OUT = 'web.outbox', subs = {}, emit = (ch, ...a) => (subs[ch] || []).forEach((f) => { try { f({}, ...a); } catch (e) { console.error(e); } });
const S0 = J(sessionStorage.getItem(SES), null); // phiên sống theo thẻ trình duyệt: đóng thẻ là hết, máy dùng chung không giữ lại
const st = { cred: S0 && { u: S0.u, h: S0.h }, tok: S0 && S0.tok, name: S0 && S0.name, at: Date.now(), room: '', teacher: '' };
const keep = () => { if (st.cred) sessionStorage.setItem(SES, JSON.stringify({ ...st.cred, tok: st.tok, name: st.name })); else sessionStorage.removeItem(SES); };
async function raw(method, p, body, ms = 4000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(p, { method, signal: c.signal, cache: 'no-store', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(st.tok ? { 'x-thl-tok': st.tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json(); const was = up(); st.at = Date.now(); if (!was) say(); return j; }
  catch (e) { throw new Error(e.name === 'AbortError' ? 'Hết thời gian chờ' : 'Mất kết nối máy thầy cô'); } finally { clearTimeout(t); }
}
const up = () => Date.now() - st.at < 20000;
// máy thầy cô cấp một chuỗi dùng một lần, trình duyệt trả lại chữ kí. Mật khẩu và mã băm không đi qua mạng
async function signIn(cr) { const n = await raw('GET', '/web/nonce'); if (!n.ok) return n; const r = await raw('POST', '/web/login', { u: cr.u, n: n.n, p: hmac(cr.h, n.n + '|' + cr.u) }); if (r.tok) { st.tok = r.tok; if (st.cred === cr) keep(); } return r; }
let reP = null; const relogin = () => (reP = reP || (async () => { const cr = st.cred; if (!cr) return false; const r = await signIn(cr).catch(() => null); return !!(r && r.tok && st.cred === cr); })().finally(() => (reP = null)));
const student = {
  get teacher() { return { host: location.hostname, port: +location.port || (location.protocol === 'https:' ? 443 : 80), room: st.room, teacher: st.teacher, at: st.at }; }, get cred() { return st.cred; }, get tok() { return st.tok; },
  status: () => ({ connected: up(), teacher: student.teacher, pending: out().length, manualHost: '', web: true }),
  async request(m, p, b, ms) { const r = await raw(m, p, b, ms); if (r && r.auth && st.cred && (await relogin())) return raw(m, p, b, ms); return r; },
};
const say = () => emit('ic3:student', { type: 'status', data: student.status() });
async function beat() { try { const r = await raw('GET', '/api/ping', null, 3000); st.room = r.room; st.teacher = r.teacher; flush(); } catch {} say(); }
setInterval(beat, 15000); addEventListener('online', beat); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); }); setTimeout(beat, 300);

// bài chờ gửi nằm ở localStorage: ghi đồng bộ, đóng thẻ đột ngột không mất. Điểm chính thức vẫn do máy thầy cô chấm và giữ
const out = () => J(localStorage.getItem(OUT), []), setOut = (L) => localStorage.setItem(OUT, JSON.stringify(L.slice(-200))), graded = {}, coins = {}; let fl = null;
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('')); // randomUUID không có trên http
const flush = () => (fl = fl || (async () => { for (const r of out()) { if (r.u && (!st.cred || r.u !== st.cred.u)) continue; const x = await student.request('POST', '/api/result', r).catch(() => null); if (!x) break; if (x.ok !== true) { if (x.auth) break; continue; } if (x.g) graded[r.id] = x.g; if (x.eco) coins[r.id] = x.eco; setOut(out().filter((y) => y.id !== r.id)); } })().finally(() => (fl = null)));

// ---------- kênh thời gian thực: RtClient của bản desktop, chỉ thay phần mở kết nối ----------
// mã phiên đi trong Sec-WebSocket-Protocol vì trình duyệt không cho đặt tiêu đề riêng, và không để trong địa chỉ (sẽ nằm lại trong nhật ký)
const wsMod = { connect: ({ headers = {}, path }) => new Promise((ok, no) => {
  const w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${path}`, ['thl', headers['x-thl-tok'] ? 't.' + headers['x-thl-tok'] : 'g.' + (headers['x-thl-guest'] || '')]);
  const c = { open: false, onmessage() {}, onclose() {}, get waiting() { return w.bufferedAmount; }, send(s) { if (w.readyState === 1) w.send(s); }, close(code = 1000) { w.close(code); }, done(code) { if (!c.open) return; c.open = false; try { w.close(); } catch {} c.onclose(code); } };
  w.onopen = () => { c.open = true; ok(c); }; w.onmessage = (e) => c.onmessage(e.data); w.onclose = (e) => { if (!c.open) return no(new Error('đóng ' + e.code)); c.open = false; c.onclose(e.code); };
}) };
const mods = { './ws': wsMod, perf_hooks: { performance }, crypto: {} };
const load = (f) => { const m = { exports: {} }; f(m, m.exports, (k) => mods[k] || {}); return m.exports; };
const { RtClient } = load(MOD.rt), { LiveClient } = load(MOD.live);
const guest = { g: J(sessionStorage.getItem('web.g'), null) || uuid().replace(/-/g, '') }; sessionStorage.setItem('web.g', JSON.stringify(guest.g));
const b64 = (o) => btoa(String.fromCharCode(...enc.encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rt = new RtClient({ on: (m) => emit('ic3:rt', m), target: () => (navigator.onLine === false && !up() ? null : student.teacher), headers: () => (st.tok ? { 'x-thl-tok': st.tok } : { 'x-thl-guest': b64(guest) }), login: relogin });
// trình duyệt không cho biết máy chủ trả 401 lúc bắt tay: hỏi trước xem phiên còn dùng được không
const go0 = rt.go.bind(rt); rt.go = async () => { if (st.cred && !rt.c) await student.request('GET', '/web/me', null, 3000).catch(() => null); return go0(); };
const lc = new LiveClient(student, (v) => emit('ic3:live', v), 'Web ' + (/iPad|Tablet/i.test(navigator.userAgent) ? 'máy tính bảng' : /Mobi|Android/i.test(navigator.userAgent) ? 'điện thoại' : 'máy tính'), VER);

// ---------- tệp ----------
const save = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name || 'bai-lam'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { ok: true, path: name }; };
const pick = (accept) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.onchange = () => { ok(i.files[0] || null); i.remove(); }; i.oncancel = () => { ok(null); i.remove(); }; document.body.appendChild(i); i.click(); });
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), exts = (F) => (F || []).flatMap((f) => f.extensions).filter((x) => x !== '*').map((x) => '.' + x).join(',');
const media = new Map(); // video, nhạc em vừa chọn: chỉ dùng được trong lần mở trang này, trình duyệt không cho đọc lại đường dẫn

const dataBase = (x) => ({ ...x, base: '/media/' }), cfg = async (k, d) => { if (!up()) return null; const r = await raw('GET', '/api/cfg', null, 3000).catch(() => undefined); return r === undefined ? undefined : (r.ok && r[k]) || d; };
const H = {
  'ic3:status': () => student.status(), 'ic3:net': () => ({ mode: up() ? 'lan' : 'offline', why: '' }), 'ic3:setHost': () => true,
  'ic3:acc:who': () => ({ u: st.cred ? st.cred.u : null }),
  'ic3:acc:login': async ({ u, pw }) => {
    u = String(u || '').trim().toLowerCase(); rt.close(); if (!/^[a-z0-9]{3,40}$/.test(u)) return { ok: false, msg: 'Tên đăng nhập không hợp lệ' }; const cr = { u, h: accHash(u, pw) }; st.cred = st.tok = null; keep();
    let r; try { r = await signIn(cr); } catch (e) { return { ok: false, msg: 'Chưa kết nối được máy thầy cô. Em xem lại Wi-Fi rồi thử lại nhé.' }; } if (!r.ok) return { ok: false, msg: r.msg || 'Sai tên đăng nhập hoặc mật khẩu' };
    st.cred = cr; st.name = r.name; keep(); flush(); return { ok: true, acc: { u, name: r.name, cls: r.cls, school: r.school }, h: cr.h, via: 'lan' };
  },
  'ic3:acc:out': async () => { rt.close(); const t = st.tok; if (t) await raw('POST', '/web/logout', {}).catch(() => {}); if (st.tok === t) { st.tok = st.cred = null; keep(); } },
  'ic3:acc:google': () => ({ ok: false, msg: 'Đăng nhập Google chưa dùng được trên bản web. Em dùng tài khoản thầy cô cấp nhé.' }),
  'ic3:acc:pull': () => ({ off: true }), 'ic3:acc:push': () => false, // tiến độ đi qua tủ hồ sơ trên máy thầy cô (ic3:prof), web không nói chuyện với Firebase
  'ic3:prof': async (u, d) => { if (!st.cred || st.cred.u !== String(u || '').toLowerCase() || !up()) return { off: true }; const r = await student.request('POST', '/api/prof', d, 8000).catch(() => null); return r && (r.ok || r.conflict) ? r : { off: true, msg: r && r.msg }; },
  'ic3:bag:save': ({ u, bag }) => idbPut('bag:' + u, bag), 'ic3:bag:load': async (u) => (await idbGet('bag:' + u)) || {},
  'ic3:submit': async (r) => { r.id = r.id || uuid(); if (!r.u && st.cred) r.u = st.cred.u; if (r.u) r.u = String(r.u).toLowerCase(); setOut([...out(), r]); await flush(); if (out().some((x) => x.id === r.id)) await flush(); /* lượt gửi trước đã đọc hàng chờ xong rồi */ return { sent: !out().some((x) => x.id === r.id), g: graded[r.id] || null, eco: coins[r.id] || null, status: student.status() }; },
  'ic3:exportOutbox': (items) => save('Kết quả IC3.json', new Blob([JSON.stringify(items || out())], { type: 'application/json' })),
  'ic3:hello': (p) => { lc.guest = st.cred ? null : { name: String(p.name || ''), class: String(p.class || '') }; return student.request('POST', '/api/hello', p, 2500).then(() => {}, () => {}); },
  'ic3:eco': async (d) => { if (!st.cred) return { ok: false, net: true, msg: 'Em cần đăng nhập tài khoản của thầy cô.' }; const u = st.cred.u, r = await student.request('POST', '/api/eco', d, 8000).catch(() => ({ ok: false, net: true, msg: 'Chưa nối được máy thầy cô.' })); return { ...r, u }; },
  'ic3:rank': async ({ x, w }) => { if (!st.cred) return { ok: false, why: 'login' }; const r = await student.request('POST', '/api/rank', { x, w }).catch(() => null); return r && (r.ok || r.why) ? { via: 'lan', ...r } : { ok: false, why: 'net' }; },
  'ic3:leaderboard': async ({ cls, period, kind }) => { try { const r = await student.request('GET', `/api/leaderboard?class=${encodeURIComponent(cls || '')}&period=${period || 'all'}&kind=${kind || 'xp'}`); return { ok: true, rows: r.rows || [] }; } catch (e) { return { ok: false, error: e.message }; } },
  'ic3:sets': async () => { const k = 'sets:' + (st.cred ? st.cred.u : ''); let L = null, fresh = false; try { const r = await student.request('GET', '/api/sets', null, 15000); if (r.ok) { L = { sets: r.sets || [], memes: r.memes || { ok: [], no: [] } }; fresh = true; idbPut(k, L); } } catch {} L = L || (await idbGet(k)) || { sets: [], memes: { ok: [], no: [] } }; return { sets: L.sets.map(dataBase), memes: dataBase(L.memes), fresh, from: st.teacher || '', cloudErr: '' }; },
  'ic3:help': async (ids) => { const C = (await idbGet('help')) || { cfg: null, H: {} }, L = [...new Set((Array.isArray(ids) ? ids : []).map(String))].slice(0, 200); let block = []; if (L.length) try { const r = await student.request('POST', '/api/help', { ids: L }, 6000); if (r && r.ok) { C.cfg = r.cfg; block = r.no || []; for (const id of L) if (r.H[id]) C.H[id] = r.H[id]; else delete C.H[id]; idbPut('help', C); } } catch {} const O = {}; for (const id of L) if (C.H[id] && !block.includes(id)) O[id] = C.H[id]; return { cfg: C.cfg, H: O, block }; },
  'ic3:season': async () => (await cfg('season', 'auto')) || 'auto', 'ic3:sky': () => cfg('sky', null), 'ic3:aud': () => cfg('aud', null),
  'ic3:arena:join': (d) => student.request('POST', '/api/arena/join', d, 5000).then((r) => ({ ...r, base: '/media/' }), () => ({ ok: false, net: true, msg: 'Không kết nối được máy thầy cô.' })),
  'ic3:arena:state': ({ code, pid, rv, need }) => student.request('GET', `/api/arena/state?code=${encodeURIComponent(code)}&pid=${encodeURIComponent(pid)}${rv ? '&rv=' + encodeURIComponent(rv) : ''}${need ? '&need=1' : ''}`, null, 3000).then((r) => ({ ...r, base: '/media/' }), () => ({ ok: false, net: true, msg: 'Mất kết nối máy thầy cô…' })),
  'ic3:arena:answer': (d) => student.request('POST', '/api/arena/answer', d, 4000).catch(() => ({ ok: false, net: true, msg: 'Mất kết nối, đang thử lại…' })),
  'ic3:world:sync': (d) => student.request('POST', '/api/world', d, 2500).catch(() => ({ ok: false, via: 'off' })),
  'ic3:rt': (op, d) => { if (op === 'open') { guest.n = String((d && d.n) || '').slice(0, 50); guest.c = String((d && d.c) || '').slice(0, 12); return rt.open(); } if (op === 'away') return rt.away(); if (op === 'close') return rt.close(); if (op === 'cmd' && d && typeof d.a === 'string') return rt.cmd(d.a, d.d && typeof d.d === 'object' ? d.d : {}); return rt.status(); },
  'ic3:live': (op, d) => { if (op === 'page') lc.set({ page: String(d || '').slice(0, 20), act: '', pg: null }); if (op === 'set' && d) lc.set({ act: String(d.act || '').slice(0, 120), pg: d.pg || null }); if (op === 'help') { lc.set({ help: !!d }); lc.say(); } if (op === 'seen') lc.seen(+d || 0); return lc.view(); },
  'ic3:cloud:info': () => ({ on: false, web: true }), 'ic3:ips': () => [location.hostname],
  'app:version': () => VER, 'upd:state': () => ({ phase: 'idle' }), 'upd:check': () => ({ phase: 'idle' }), 'content:get': () => null, 'kb:capture': () => null,
  'file:save': ({ defaultName, content, encoding }) => save(defaultName, new Blob([encoding === 'base64' ? unb64(content) : content])),
  'file:open': async ({ filters } = {}) => { const f = await pick(exts(filters)); return f ? { ok: true, path: f.name, content: await f.text() } : { ok: false }; },
  'file:openImage': async () => { const f = await pick('image/png,image/jpeg,image/gif,image/webp,image/bmp'); return f ? { ok: true, dataUrl: await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }) } : { ok: false }; },
  'file:openMedia': async (kind) => { const f = await pick(kind === 'audio' ? 'audio/*' : 'video/*'); if (!f) return { ok: false }; if (f.size > 300 * 1048576) return { ok: false, error: 'too big' }; const r = { ok: true, path: f.name, name: f.name, mime: f.type, data: new Uint8Array(await f.arrayBuffer()) }; media.set(f.name, r); return r; },
  'file:readMedia': (p) => media.get(p) || { ok: false },
};
const ipcRenderer = {
  invoke: async (ch, ...a) => { if (H[ch]) return H[ch](...a); if (TEACH) return TEACH(ch, a); throw new Error('Phần này chỉ có trong ứng dụng cài trên máy tính.'); },
  send: (ch, d) => { if (ch === 'ic3:rt:put') rt.put(d); }, on: (ch, f) => (subs[ch] = subs[ch] || []).push(f), emit: (ch, ...a) => emit(ch, ...a.slice(1)),
};
// hai thẻ cùng trình duyệt dùng chung kho dữ liệu: bạn khác đăng nhập ở thẻ kia thì thẻ này phải dừng, tránh ghi nhầm người
addEventListener('storage', (e) => { if (e.key !== 'thl.owner' || !e.newValue || !st.cred || e.newValue === st.cred.u) return; st.cred = st.tok = null; keep(); sessionStorage.removeItem('thl.ic3.me'); sessionStorage.setItem('thl.outmsg', 'Tài khoản khác vừa đăng nhập ở thẻ bên cạnh. Mỗi trình duyệt chỉ dùng được một tài khoản.'); location.href = location.pathname.replace(/\/src\/.*$/, '/src/login.html'); });

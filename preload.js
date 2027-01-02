const { contextBridge, ipcRenderer } = require('electron');
const liveCbs = []; // trang đang mở muốn nghe tin lớp học trực tiếp

contextBridge.exposeInMainWorld('desktop', {
  saveFile: (opts) => ipcRenderer.invoke('file:save', opts),
  openFile: (opts) => ipcRenderer.invoke('file:open', opts),
  openImage: () => ipcRenderer.invoke('file:openImage'),
  version: () => ipcRenderer.invoke('app:version'),
  openMedia: (kind) => ipcRenderer.invoke('file:openMedia', kind),
  readMedia: (p) => ipcRenderer.invoke('file:readMedia', p),
  platform: process.platform,
  kbCapture: (on) => ipcRenderer.send('kb:capture', on),
  onCombo: (cb) => ipcRenderer.on('kb:combo', (_e, c) => cb(c)),
  onCloseWarn: (cb) => ipcRenderer.on('kb:closeWarn', () => cb()),
  // cập nhật phần mềm và kiến thức
  update: {
    state: () => ipcRenderer.invoke('upd:state'),
    check: () => ipcRenderer.invoke('upd:check'),
    install: () => ipcRenderer.invoke('upd:install'),
    onState: (cb) => ipcRenderer.on('upd:state', (_e, s) => cb(s)),
    _simulate: (o) => ipcRenderer.invoke('upd:_simulate', o),
  },
  ic3: {
    status: () => ipcRenderer.invoke('ic3:status'),
    submit: (r) => ipcRenderer.invoke('ic3:submit', r),
    hello: (p) => ipcRenderer.invoke('ic3:hello', p),
    leaderboard: (cls, period, kind) => ipcRenderer.invoke('ic3:leaderboard', { cls, period, kind }),
    accOut: () => ipcRenderer.invoke('ic3:acc:out'),
    prof: (u, d) => ipcRenderer.invoke('ic3:prof', u, d), // tủ hồ sơ trên máy thầy cô
    bagSave: (u, bag) => ipcRenderer.invoke('ic3:bag:save', { u, bag }),
    bagLoad: (u) => ipcRenderer.invoke('ic3:bag:load', u),
    eco: (d) => ipcRenderer.invoke('ic3:eco', d), // ví IT Coin ở máy thầy cô
    rank: (d) => ipcRenderer.invoke('ic3:rank', d),
    setHost: (h) => ipcRenderer.invoke('ic3:setHost', h),
    sets: () => ipcRenderer.invoke('ic3:sets'),
    season: () => ipcRenderer.invoke('ic3:season'),
    sky: () => ipcRenderer.invoke('ic3:sky'),
    aud: () => ipcRenderer.invoke('ic3:aud'),
    film: () => ipcRenderer.invoke('ic3:film'),
    exportOutbox: (items) => ipcRenderer.invoke('ic3:exportOutbox', items),
    arenaJoin: (d) => ipcRenderer.invoke('ic3:arena:join', d),
    arenaState: (code, pid, rv, need) => ipcRenderer.invoke('ic3:arena:state', { code, pid, rv, need }),
    arenaAnswer: (d) => ipcRenderer.invoke('ic3:arena:answer', d),
    cloudInfo: () => ipcRenderer.invoke('ic3:cloud:info'),
    cloudSet: (text) => ipcRenderer.invoke('ic3:cloud:set', text),
    cloudTest: () => ipcRenderer.invoke('ic3:cloud:test'),
    cloudClear: () => ipcRenderer.invoke('ic3:cloud:clear'),
    cloudRules: () => ipcRenderer.invoke('ic3:cloud:rules'),
    cloudWorld: (on) => ipcRenderer.invoke('ic3:cloud:world', on),
    cloudGoogle: (id, secret) => ipcRenderer.invoke('ic3:cloud:google', { id, secret }),
    worldSync: (d) => ipcRenderer.invoke('ic3:world:sync', d),
    accLogin: (u, pw) => ipcRenderer.invoke('ic3:acc:login', { u, pw }),
    net: () => ipcRenderer.invoke('ic3:net'),
    accWho: () => ipcRenderer.invoke('ic3:acc:who'), // 'online' | 'lan' | 'offline': đã thử chạm máy chủ thật, không chỉ navigator.onLine
    accGoogle: () => ipcRenderer.invoke('ic3:acc:google'),
    accPull: (u) => ipcRenderer.invoke('ic3:acc:pull', u),
    accPush: (d) => ipcRenderer.invoke('ic3:acc:push', d),
    help: (ids) => ipcRenderer.invoke('ic3:help', ids), // nội dung hỗ trợ hiểu bài đã duyệt
    live: (op, d) => ipcRenderer.invoke('ic3:live', op, d), // lớp học trực tiếp: báo việc đang làm
    onLive: (cb) => liveCbs.push(cb),
    rt: (op, d) => ipcRenderer.invoke('ic3:rt', op, d), // trò chơi nhiều người (LAN)
    rtPut: (d) => ipcRenderer.send('ic3:rt:put', d),
    onRT: (cb) => ipcRenderer.on('ic3:rt', (_e, d) => cb(d)),
    onStudent: (cb) => ipcRenderer.on('ic3:student', (_e, d) => cb(d)),
    t: {
      hasPassword: () => ipcRenderer.invoke('ic3:t:hasPassword'),
      acct: {
        status: () => ipcRenderer.invoke('ic3:t:acct:status'),
        stats: () => ipcRenderer.invoke('ic3:t:acct:stats'),
        lock: (u, on) => ipcRenderer.invoke('ic3:t:acct:lock', { u, on }),
        students: (q) => ipcRenderer.invoke('ic3:t:acct:students', q),
        slock: (u, on) => ipcRenderer.invoke('ic3:t:acct:slock', { u, on }),
        logs: () => ipcRenderer.invoke('ic3:t:acct:logs'),
        schools: () => ipcRenderer.invoke('ic3:t:schools'),
        addSchool: (d) => ipcRenderer.invoke('ic3:t:school:add', d),
        importSchools: (rows) => ipcRenderer.invoke('ic3:t:school:import', rows),
        delSchool: (n) => ipcRenderer.invoke('ic3:t:school:del', n),
        editSchool: (d) => ipcRenderer.invoke('ic3:t:school:edit', d),
        login: (u, pw) => ipcRenderer.invoke('ic3:t:acct:login', { u, pw }),
        google: () => ipcRenderer.invoke('ic3:t:acct:google'),
        boot: (d) => ipcRenderer.invoke('ic3:t:acct:boot', d),
        logout: () => ipcRenderer.invoke('ic3:t:acct:logout'),
        list: () => ipcRenderer.invoke('ic3:t:acct:list'),
        add: (d) => ipcRenderer.invoke('ic3:t:acct:add', d),
        update: (d) => ipcRenderer.invoke('ic3:t:acct:update', d),
        remove: (u) => ipcRenderer.invoke('ic3:t:acct:remove', u),
        reqs: () => ipcRenderer.invoke('ic3:t:acct:reqs'),
        approve: (k, ok) => ipcRenderer.invoke('ic3:t:acct:approve', { k, ok }),
        changePw: (old, next) => ipcRenderer.invoke('ic3:t:acct:pw', { old, next }),
      },
      season: (v) => ipcRenderer.invoke('ic3:t:season', v),
      sky: (v) => ipcRenderer.invoke('ic3:t:sky', v),
      aud: (v) => ipcRenderer.invoke('ic3:t:aud', v),
      film: (v) => ipcRenderer.invoke('ic3:t:film', v),
      eco: (op, arg) => ipcRenderer.invoke('ic3:t:eco', { op, arg }),
      live: (op, arg) => ipcRenderer.invoke('ic3:t:live', op, arg), // lớp học trực tiếp
      rt: (op, arg) => ipcRenderer.invoke('ic3:t:rt', { op, arg }),
      login: (p) => ipcRenderer.invoke('ic3:t:login', p),
      setPassword: (o) => ipcRenderer.invoke('ic3:t:setPassword', o),
      info: () => ipcRenderer.invoke('ic3:t:info'),
      accList: () => ipcRenderer.invoke('ic3:t:acc:list'),
      accSave: (d) => ipcRenderer.invoke('ic3:t:acc:save', d),
      accReadXlsx: (bytes) => ipcRenderer.invoke('ic3:t:acc:readXlsx', bytes),
      accPublish: () => ipcRenderer.invoke('ic3:t:acc:publish'),
      arena: (op, arg) => ipcRenderer.invoke('ic3:t:arena', { op, arg }),
      start: () => ipcRenderer.invoke('ic3:t:start'),
      stop: () => ipcRenderer.invoke('ic3:t:stop'),
      setRoom: (o) => ipcRenderer.invoke('ic3:t:setRoom', o),
      results: () => ipcRenderer.invoke('ic3:t:results'),
      pullHome: () => ipcRenderer.invoke('ic3:t:pullHome'),
      del: (ids) => ipcRenderer.invoke('ic3:t:delete', ids),
      exportCsv: (name, csv) => ipcRenderer.invoke('ic3:t:export', { name, csv }),
      importFiles: () => ipcRenderer.invoke('ic3:t:import'),
      ips: () => ipcRenderer.invoke('ic3:ips'),
      onEvent: (cb) => ipcRenderer.on('ic3:teacher', (_e, d) => cb(d)),
      newRecovery: () => ipcRenderer.invoke('ic3:t:newRecovery'),
      recover: (o) => ipcRenderer.invoke('ic3:t:recover', o),
      openData: () => ipcRenderer.invoke('ic3:t:openData'),
      dataPath: () => ipcRenderer.invoke('ic3:t:dataPath'),
      lib: () => ipcRenderer.invoke('ic3:t:lib'),
      putSet: (s) => ipcRenderer.invoke('ic3:t:putSet', s),
      libSync: (go) => ipcRenderer.invoke('ic3:t:libSync', go),
      cloudPub: (id) => ipcRenderer.invoke('ic3:t:cloudPub', id),
      delSet: (id) => ipcRenderer.invoke('ic3:t:delSet', id),
      setMemes: (m) => ipcRenderer.invoke('ic3:t:setMemes', m),
      match: (op, id, opt) => ipcRenderer.invoke('ic3:t:match', { op, id, opt }), // báo cáo các trận
      help: (op, arg) => ipcRenderer.invoke('ic3:t:help', op, arg), // Xưởng câu hỏi
      web: (op, a) => ipcRenderer.invoke('ic3:t:web', op, a), // website lớp học
      saveText: (name, text) => ipcRenderer.invoke('ic3:t:saveText', name, text),
      pdf: (name) => ipcRenderer.invoke('ic3:t:pdf', name),
      bank: (op, d) => ipcRenderer.invoke('ic3:t:bank', { op, ...d }), // đọc, ghi Excel cho ngân hàng câu hỏi
      saveMedia: (bytes) => ipcRenderer.invoke('ic3:t:saveMedia', bytes),
      mediaFromUrl: (u) => ipcRenderer.invoke('ic3:t:mediaFromUrl', u),
      sample: (k) => ipcRenderer.invoke('ic3:t:sample', k),
      readDocx: (bytes) => ipcRenderer.invoke('ic3:t:readDocx', bytes),
      readPptx: (bytes) => ipcRenderer.invoke('ic3:t:readPptx', bytes),
      readSheet: (bytes) => ipcRenderer.invoke('ic3:t:readSheet', bytes),
      ai: (o) => ipcRenderer.invoke('ic3:t:ai', o),
      giphy: (o) => ipcRenderer.invoke('ic3:t:giphy', o),
      pptxToPdf: (bytes) => ipcRenderer.invoke('ic3:t:pptxToPdf', bytes),
      pptxParts: (bytes) => ipcRenderer.invoke('ic3:t:pptxParts', bytes),
    },
  },
  content: {
    get: (name) => ipcRenderer.invoke('content:get', name),
    onUpdated: (cb) => ipcRenderer.on('content:updated', (_e, d) => cb(d)),
  },
});

// ===== Lớp học trực tiếp (hiện trên mọi trang của học sinh): tiết học, lời nhắn của thầy cô, nút xin trợ giúp =====
window.addEventListener('DOMContentLoaded', async () => {
  const m = location.href.match(/^(.*\/src\/)(.*?)([^/]*)\.html/); if (!m) return; const SRC = m[1], name = m[3], PG = { index: m[2] === 'office/' ? 'office' : 'index', world: 'world', ic3: 'ic3', login: 'login', word: 'office', excel: 'office', powerpoint: 'office', practice: 'office' };
  const page = PG[name] || name; let V = await ipcRenderer.invoke('ic3:live', 'page', page).catch(() => null); if (!V) return; // bản Giáo viên: không có phần này
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:2147482000;pointer-events:none'; document.body.appendChild(host); const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { all: initial; } * { box-sizing: border-box; } .w { font: 500 15px/1.45 'Inter DS', Inter, 'Segoe UI', system-ui, sans-serif; color: #12312f; } [hidden] { display: none !important; }
    .bar { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); display: flex; align-items: center; gap: 10px; background: #fff; border: 1px solid #cfdcd9; border-radius: 12px; padding: 6px 8px 6px 14px; box-shadow: 0 6px 18px rgba(10,40,38,.18); pointer-events: auto; max-width: calc(100vw - 24px); white-space: nowrap; }
    .bar.isle { bottom: 100px; } .bar.top { bottom: auto; top: 5px; left: auto; right: 500px; transform: none; padding: 3px 4px 3px 12px; box-shadow: none; } .bar.top button { padding: 7px 10px; } .bar.top b { max-width: 170px; } .cs { top: 62px; } .bar b { font-weight: 650; overflow: hidden; text-overflow: ellipsis; max-width: 260px; } .bar time { font-variant-numeric: tabular-nums; font-weight: 700; color: #0b6b5d; } .bar .late { color: #a32d20; }
    button { font: 600 14px/1.2 inherit; font-family: inherit; border: 1px solid #c3d3d0; background: #fff; color: #12312f; border-radius: 9px; padding: 9px 14px; cursor: pointer; } button:hover { background: #eef5f3; } button:focus-visible { outline: 3px solid #0b7d6e; outline-offset: 2px; } .p { background: #0b6b5d; border-color: #0b6b5d; color: #fff; } .p:hover { background: #09594d; } .h { background: #fff3cf; border-color: #e5c25b; } .m { border: 0; padding: 8px 9px; color: #54706d; }
    .cs { position: absolute; left: 50%; transform: translateX(-50%); display: grid; gap: 10px; width: min(480px, calc(100vw - 32px)); } .c { pointer-events: auto; background: #fff; border: 1px solid #cfdcd9; border-left: 6px solid #0b6b5d; border-radius: 12px; padding: 16px 18px; box-shadow: 0 14px 40px rgba(10,40,38,.28); animation: a .22s ease-out; } .c.praise { border-left-color: #e0a100; } .c small { display: block; color: #54706d; font-size: 13px; } .c p { margin: 4px 0 0; font-size: 18px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; } .c div { display: flex; gap: 8px; margin-top: 14px; }
    .eyes { position: absolute; inset: 0; background: #0f3b38; color: #fff; display: grid; place-content: center; text-align: center; pointer-events: auto; padding: 24px; } .eyes h1 { font-size: clamp(28px, 5vw, 52px); margin: 18px 0 8px; font-weight: 750; } .eyes p { font-size: clamp(16px, 2vw, 21px); margin: 0; color: #cfe6e2; } .eyes svg { width: 96px; height: 96px; margin: auto; }
    @keyframes a { from { opacity: 0; transform: translateY(-10px); } } @media (prefers-reduced-motion: reduce) { .c { animation: none; } }
  </style><div class="w"><div class="eyes" role="alert" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18v12H3ZM12 16v4M8 20h8M7 8h6M7 11h10"/></svg><h1>Nhìn lên bảng nhé</h1><p>Thầy cô đang giảng. Bài em đang làm vẫn được giữ nguyên.</p></div><div class="cs" role="alert"></div><div class="bar" hidden></div></div>`;
  const $ = (s) => root.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), bar = $('.bar'), eyes = $('.eyes'), cs = $('.cs'); let small = sessionStorage.getItem('thl.live.nho') === '1', key = '', shown = new Set();
  const mm = (s) => { const a = Math.abs(s); return `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; };
  const open = (c) => { const u = c.to === 'world' ? 'ic3/world/world.html' : c.to === 'arena' ? 'ic3/world/world.html?go=arena' : c.to === 'bai' ? `ic3/ic3.html#hoc=${encodeURIComponent(c.set)}` : c.to === 'set' ? `ic3/ic3.html#bai=${encodeURIComponent(c.set)}&kieu=${c.mode === 'exam' ? 'exam' : 'practice'}` : 'ic3/ic3.html'; if (page === 'ic3' && (c.to === 'set' || c.to === 'bai')) { location.hash = u.split('#')[1]; return; } if (!(page === 'ic3' && c.to === 'learn')) location.href = SRC + u; };
  const LBL = { set: 'Vào làm bài', bai: 'Vào bài học', learn: 'Về phần học', world: 'Lên đảo', arena: 'Tới Đấu trường' };
  const card = (c) => { // lệnh đã hiện mới báo đã nhận
    if (shown.has(c.id)) return; shown.add(c.id); const ack = () => ipcRenderer.invoke('ic3:live', 'seen', c.id); liveCbs.forEach((f) => { try { f({ type: 'cmd', c }); } catch (e) { console.error(e); } });
    if (c.t === 'help') return void ack(); const e = document.createElement('section'); e.className = 'c ' + c.t; const go = c.t === 'go';
    if (go && c.to === 'learn' && ['world', 'index'].includes(page)) { ack(); e.innerHTML = '<small>Thầy cô</small><p>Cả lớp về phần học nào</p>'; cs.appendChild(e); setTimeout(() => open(c), 1800); return; } // chỉ tự chuyển từ đảo, trang chủ; trang khác có thể đang làm dở nên để em bấm
    e.innerHTML = `<small>${c.t === 'praise' ? 'Thầy cô khen em' : 'Thầy cô nhắn'}</small><p>${esc(go ? c.to === 'set' || c.to === 'bai' ? `${c.to === 'bai' ? 'Học' : 'Làm'} bài “${c.text}”` : c.to === 'learn' ? 'Về phần học nào' : c.to === 'arena' ? `Vào Đấu trường${c.code ? `, mã phòng ${c.code}` : ''}` : 'Lên đảo gặp cả lớp' : c.t === 'time' ? `Em có thêm ${c.min} phút làm bài` : c.text)}</p><div>${go ? `<button class="p">${LBL[c.to]}</button><button data-x>Để sau</button>` : '<button class="p" data-x>Em đã đọc</button>'}</div>`;
    e.querySelectorAll('button').forEach((b) => (b.onclick = () => { e.remove(); if ('x' in b.dataset) return; open(c); })); cs.prepend(e); while (cs.children.length > 3) cs.lastChild.remove(); ack(); if (c.t === 'time') setTimeout(() => e.remove(), 9000);
  };
  const draw = () => {
    const s = V.on && V.st, ex = !!(s && s.eyes); if (eyes.hidden === ex) { eyes.hidden = !ex; if (ex && document.activeElement) document.activeElement.blur(); } for (const c of V.q || []) card(c);
    const need = V.help || (s && (s.ls || s.task || s.m !== 'free')); bar.hidden = !need || page === 'login'; if (bar.hidden) return; const l = s && s.ls, t = s && s.task, doing = page === 'ic3' && !!document.querySelector('.player'), k = JSON.stringify([small, doing, V.help, s && s.m, l && [l.n, l.i, l.c, l.run], t && [t.id, t.done], V.on]);
    if (k !== key) { const f = root.activeElement && root.activeElement.dataset.a; key = k; const todo = t && !t.done && !doing; bar.classList.toggle('top', page === 'ic3'); bar.classList.toggle('isle', page === 'world'); // phần học: nằm trên thanh đầu trang, không che nút Câu sau, Nộp bài
      bar.innerHTML = small ? `<button class="m" data-a="big" aria-label="Mở thanh tiết học">${esc(l ? l.n : (s && s.mn) || 'Trợ giúp')}</button><time></time>` : `<b>${esc(l ? l.n : (s && s.mn) || 'Lớp học')}</b>${l ? `<time></time>` : ''}${todo ? `<button class="p" data-a="task" title="${esc(t.title)}">Vào làm bài</button>` : t && t.done ? '<span>Em đã nộp bài</span>' : ''}<button class="${V.help ? 'h' : ''}" data-a="help" aria-pressed="${!!V.help}">${V.help ? 'Đã báo thầy cô' : page === 'ic3' ? 'Cần giúp' : 'Em cần thầy cô giúp'}</button><button class="m" data-a="small" aria-label="Thu gọn thanh tiết học">Ẩn</button>`;
      if (f) { const b = bar.querySelector(`[data-a="${f}"]`); if (b) b.focus(); } }
    const c = bar.querySelector('time'); if (c && l) { const n = l.left - (l.run ? Math.round((Date.now() - V.at) / 1000) : 0); c.textContent = l.run ? (n >= 0 ? 'còn ' + mm(n) : 'quá ' + mm(n)) : 'tạm dừng'; c.className = n < 0 ? 'late' : ''; } else if (c) c.textContent = '';
  };
  bar.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'big' || a === 'small') { small = a === 'small'; sessionStorage.setItem('thl.live.nho', small ? '1' : ''); return draw(); } if (a === 'help') { V.help = !V.help; ipcRenderer.invoke('ic3:live', 'help', V.help); return draw(); } if (a === 'task') open({ to: 'set', set: V.st.task.set, mode: V.st.task.mode }); };
  window.addEventListener('keydown', (e) => { if (!eyes.hidden) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // đang nhìn lên bảng: phím không lọt xuống trang phía dưới
  ipcRenderer.on('ic3:live', (_e, v) => { V = v; liveCbs.forEach((f) => { try { f({ type: 'state', v }); } catch (e) { console.error(e); } }); draw(); });
  setTimeout(() => { draw(); liveCbs.forEach((f) => f({ type: 'state', v: V })); }, 400); setInterval(draw, 1000);
});

// ===== Thông báo cập nhật (hiện trên mọi trang) =====
window.addEventListener('DOMContentLoaded', () => {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483000;';
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { all: initial; }
    .card { font: 13px -apple-system, 'Segoe UI', Inter, system-ui, sans-serif; color: #1d1d1f; width: 320px; background: rgba(255,255,255,.94); backdrop-filter: blur(20px); border-radius: 18px; box-shadow: 0 18px 50px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.06); padding: 14px 16px; margin-top: 10px; animation: in .35s cubic-bezier(.2,.8,.2,1); position: relative; }
    @keyframes in { from { opacity: 0; transform: translateY(14px) scale(.98); } }
    .t { font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; padding-right: 18px; }
    .d { color: #6e6e73; margin-top: 4px; line-height: 1.45; white-space: pre-line; max-height: 90px; overflow: auto; }
    .bar { height: 6px; background: #e5e5ea; border-radius: 6px; margin-top: 10px; overflow: hidden; }
    .bar i { display: block; height: 100%; background: linear-gradient(90deg, #0a84ff, #bf5af2); border-radius: 6px; transition: width .3s; }
    .row { display: flex; gap: 8px; margin-top: 12px; }
    button { font: 600 12.5px inherit; font-family: inherit; border: 0; border-radius: 980px; padding: 8px 14px; cursor: pointer; background: #f2f2f7; color: #1d1d1f; }
    button.p { background: #0071e3; color: #fff; }
    .x { position: absolute; top: 8px; right: 10px; background: none; padding: 4px 6px; color: #8e8e93; font-size: 14px; }
    .spin { width: 14px; height: 14px; border: 2px solid #d1d1d6; border-top-color: #0a84ff; border-radius: 50%; animation: sp .8s linear infinite; }
    @keyframes sp { to { transform: rotate(360deg); } }
  </style><div id="box"></div>`;
  const box = root.getElementById('box');
  const esc = (s) => String(s || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let appCard = '', contentCard = '', hideApp = null, hidden = {};
  const draw = () => { box.innerHTML = contentCard + appCard; bind(); };
  const bind = () => {
    root.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'install') ipcRenderer.invoke('upd:install');
      if (a === 'folder') ipcRenderer.invoke('upd:showFile');
      if (a === 'close-app') { hidden[b.dataset.key] = true; appCard = ''; draw(); }
      if (a === 'close-content') { contentCard = ''; draw(); }
      if (a === 'wiki') { const m = location.href.match(/^(.*\/src\/)/); if (m) location.href = m[1] + 'wiki/wiki.html' + (b.dataset.id ? '#/a/' + b.dataset.id : ''); contentCard = ''; draw(); }
    }));
  };
  const card = (key, icon, title, desc, extra = '') => `<div class="card"><button class="x" data-act="close-app" data-key="${key}">✕</button><div class="t">${icon} ${title}</div>${desc ? `<div class="d">${desc}</div>` : ''}${extra}</div>`;
  let lastKey = '';
  ipcRenderer.on('upd:state', (_e, s) => {
    clearTimeout(hideApp);
    const key = s.phase + (s.version || '');
    if (hidden[key]) return;
    // đang tải: chỉ nhích thanh tiến độ, không dựng lại thẻ (dựng lại = chạy lại hiệu ứng hiện ra → nhấp nháy)
    if (s.phase === 'downloading' && key === lastKey) { const i = root.querySelector('.bar i'), d = root.querySelector('.pct'); if (i) i.style.width = (s.percent || 0) + '%'; if (d) d.textContent = (s.percent || 0) + '%'; return; }
    lastKey = key;
    const v = esc(s.version);
    if (s.phase === 'checking') appCard = s.manual ? card(key, '<span class="spin"></span>', 'Đang kiểm tra cập nhật…', '') : '';
    else if (s.phase === 'downloading') appCard = card(key, '⬇️', `Đang tải phiên bản ${v}`, 'Em vẫn dùng phần mềm bình thường trong lúc tải.', `<div class="bar"><i style="width:${s.percent || 0}%"></i></div><div class="d pct">${s.percent || 0}%</div>`);
    else if (s.phase === 'ready') appCard = card(key, '✨', `Phiên bản ${v} đã sẵn sàng`, esc(s.notes) || 'Khởi động lại để dùng bản mới. Nếu để sau, bản mới sẽ được cài khi em tắt phần mềm.', `<div class="row"><button class="p" data-act="install">Khởi động lại &amp; cập nhật</button><button data-act="close-app" data-key="${key}">Để sau</button></div>`);
    else if (s.phase === 'manual') appCard = s.file
      ? card(key, '📦', `Đã tải bộ cài ${v}`, `Bộ cài đã nằm trong thư mục Tải xuống. Hãy đóng phần mềm rồi mở bộ cài để cập nhật.`, `<div class="row"><button class="p" data-act="install">Mở bộ cài</button><button data-act="folder">Xem trong thư mục</button></div>`)
      : card(key, '🆕', `Có phiên bản mới ${v}`, esc(s.notes), `<div class="row"><button class="p" data-act="install">Mở trang tải về</button></div>`);
    else if (s.phase === 'latest' && s.manual) { appCard = card(key, '✅', 'Em đang dùng phiên bản mới nhất', 'Phiên bản ' + esc(s.current)); hideApp = setTimeout(() => { appCard = ''; draw(); }, 4000); }
    else if (s.phase === 'error' && s.manual) { appCard = card(key, '⚠️', 'Chưa kiểm tra được cập nhật', 'Hãy kiểm tra kết nối Internet rồi thử lại.\n' + esc(s.error).slice(0, 160)); hideApp = setTimeout(() => { appCard = ''; draw(); }, 8000); }
    else appCard = '';
    draw();
  });
  ipcRenderer.on('content:updated', (_e, d) => {
    const n = d.added.length, m = d.updated.length; if (!n && !m) return;
    const first = d.added[0] || d.updated[0];
    const list = [...d.added.map((a) => '• Mới: ' + a.title), ...d.updated.map((a) => '• Cập nhật: ' + a.title)].slice(0, 5).map(esc).join('\n');
    contentCard = `<div class="card"><button class="x" data-act="close-content">✕</button><div class="t">📚 Bách khoa có kiến thức mới</div><div class="d">${list}</div><div class="row"><button class="p" data-act="wiki" data-id="${esc(first.id)}">Xem ngay</button></div></div>`;
    draw();
  });
  ipcRenderer.invoke('upd:state').then((s) => { if (s && (s.phase === 'ready' || s.phase === 'downloading' || (s.phase === 'manual' && s.file))) ipcRenderer.emit('upd:state', null, s); }).catch(() => {});
});

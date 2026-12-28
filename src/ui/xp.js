// ⭐ XP & NHIỆM VỤ HẰNG NGÀY dùng chung mọi phòng học (Ôn luyện, Đảo, Gõ phím, Lập trình, Scratch, Văn phòng, Phím tắt,
// Lắp ráp, Mạng, An toàn số…). Script thường (không phải module) → trang nào cũng gắn được: <script src="../ui/xp.js"></script>.
// XP cộng vào hồ sơ học sinh đang đăng nhập (sessionStorage 'thl.ic3.me' → localStorage 'thl.ic3.profiles').
// Chưa đăng nhập thì không cộng (phòng học vẫn dùng bình thường).
// Trang đang giữ hồ sơ trong bộ nhớ (Ôn luyện, Đảo) truyền `me` vào để cộng luôn vào bản trong bộ nhớ, tránh lưu đè mất XP.
(function () {
  if (window.THLXP) return;
  const SELF = document.currentScript && document.currentScript.src;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const meKey = () => { try { return sessionStorage.getItem('thl.ic3.me'); } catch { return null; } };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  // nguồn XP: tên hiện + trần XP mỗi ngày (chống "cày" một chỗ)
  const SRC = {
    quest: ['Nhiệm vụ', 1e9], quiz: ['Ôn luyện', 1e9], arena: ['Đấu trường', 150], typing: ['Luyện gõ phím', 80], space: ['Lập trình', 120], scratch: ['Scratch', 100],
    word: ['Word', 80], excel: ['Excel', 80], powerpoint: ['PowerPoint', 80], keys: ['Phím tắt', 60], pc: ['Lắp ráp máy tính', 80], net: ['Mạng máy tính', 80],
    table: ['Nhà trò chơi', 60], safety: ['An toàn số', 60], explore: ['Khám phá phần cứng', 60], wiki: ['Thư viện', 50], island: ['Đảo', 60],
  };
  // XP khi làm trọn một bài (score = max); làm được một phần thì nhận theo tỉ lệ (ít nhất 30%)
  const BASE = { typing: 12, space: 25, scratch: 20, word: 20, excel: 20, powerpoint: 20, keys: 10, pc: 20, net: 20, safety: 8, explore: 15, wiki: 10 };
  const TASK_OF = { word: 'office', excel: 'office', powerpoint: 'office', space: 'code' };
  // kho nhiệm vụ: [id, nhóm, icon, tên, việc, cần, XP, đi tới]
  const POOL = [
    ['quiz10', 'learn', '📘', 'Ôn luyện 10 câu', 'quiz', 10, 20, 'ic3'], ['quiz30', 'learn', '📚', 'Ôn luyện 30 câu', 'quiz', 30, 45, 'ic3'],
    ['exam1', 'learn', '📝', 'Làm xong 1 bài kiểm tra', 'exam', 1, 30, 'ic3'], ['fix5', 'learn', '🧠', 'Làm đúng lại 5 câu từng sai', 'fix', 5, 30, 'ic3'],
    ['arena1', 'arena', '⚔️', 'Chơi 1 trận Đấu trường', 'arena', 1, 25, 'island'], ['arena3', 'arena', '🏆', 'Chơi 3 trận Đấu trường', 'arena', 3, 60, 'island'],
    ['type1', 'skill', '⌨️', 'Hoàn thành 1 bài luyện gõ phím', 'typing', 1, 20, 'typing'], ['type3', 'skill', '⌨️', 'Hoàn thành 3 bài luyện gõ phím', 'typing', 3, 40, 'typing'],
    ['code1', 'skill', '🧩', 'Giải 1 thử thách lập trình', 'code', 1, 40, 'space'], ['scratch1', 'skill', '🐱', 'Qua 1 màn Scratch', 'scratch', 1, 30, 'scratch'],
    ['office1', 'skill', '📊', 'Làm 1 bài Word / Excel / PowerPoint', 'office', 1, 30, 'office'], ['keys1', 'skill', '⚡', 'Luyện xong 1 nhóm phím tắt', 'keys', 1, 20, 'keys'],
    ['pc1', 'skill', '🔧', 'Lắp và bật được 1 máy tính', 'pc', 1, 30, 'pc'], ['net1', 'skill', '🌐', 'Hoàn thành 1 nhiệm vụ mạng máy tính', 'net', 1, 30, 'net'],
    ['safe1', 'skill', '🛡️', 'Làm 1 bài An toàn số', 'safety', 1, 20, 'safety'], ['explore1', 'skill', '🖥️', 'Làm bài đố Khám phá phần cứng', 'explore', 1, 20, 'explore'],
    ['farm1', 'island', '🌾', 'Chăm Nông trại', 'farm', 1, 15, 'island'], ['water2', 'island', '🌷', 'Tưới hoa 2 lần ở Vườn hoa', 'water', 2, 15, 'island'],
    ['hi5', 'island', '🙌', 'Đập tay một bạn', 'hi5', 1, 10, 'island'], ['play1', 'island', '🎣', 'Vui chơi trên đảo', 'play', 1, 10, 'island'], ['closet1', 'island', '👕', 'Thay một bộ đồ mới', 'closet', 1, 10, 'island'],
  ];
  const LINK = { ic3: 'ic3/ic3.html', island: 'ic3/world/world.html', typing: 'typing/typing.html', space: 'space/space.html', scratch: 'scratch/scratch.html', office: 'office/index.html', keys: 'keys/keys.html', pc: 'pcbuild/pcbuild.html#practice', net: 'network/network.html', safety: 'safety/safety.html', explore: 'explore/explore.html' };
  const BONUS = 50; // làm hết nhiệm vụ trong ngày

  // nhiệm vụ tuần: [id, icon, tên, các việc được tính, cần, XP, đi tới]; tuần mới bắt đầu từ thứ Hai
  const SKILL = ['typing', 'code', 'scratch', 'office', 'keys', 'pc', 'net', 'safety', 'explore'];
  const WEEK = [
    ['wquiz', '📘', 'Ôn luyện 100 câu trong tuần', ['quiz'], 100, 80, 'ic3'], ['wexam', '📝', 'Làm xong 3 bài kiểm tra', ['exam'], 3, 80, 'ic3'], ['wskill', '🧰', 'Làm 6 bài ở các phòng thực hành', SKILL, 6, 90, 'space'],
    ['warena', '⚔️', 'Chơi 5 trận Đấu trường', ['arena'], 5, 60, 'island'], ['wtable', '🎲', 'Chơi xong 3 ván ở Nhà trò chơi', ['table'], 3, 40, 'island'],
  ];
  // cả lớp cùng góp: tổng XP tuần của lớp chạm mốc thì bạn nào có góp cũng được thưởng [mốc, XP]
  const GOALS = [[500, 20], [1500, 30], [3000, 40], [6000, 60]];
  const monday = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const weekly = (key) => { const all = get('thl.xp.week', {}), w = monday(); return all[key] && all[key].w === w ? all[key] : { w, cnt: {}, got: {}, goal: 0 }; };
  const saveWeek = (key, D) => { const all = get('thl.xp.week', {}); all[key] = D; set('thl.xp.week', all); };

  // chọn 8 nhiệm vụ trong ngày theo ngày + học sinh (cố định cả ngày): 2 học tập, 1 Đấu trường, 3 kỹ năng ngoài Đảo, 2 trên Đảo
  function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function pick(day, key) {
    let r = hash(day + '|' + key); const rnd = () => ((r = Math.imul(r ^ (r >>> 15), 2246822507) ^ Math.imul(r ^ (r >>> 13), 3266489909)) >>> 0) / 4294967296;
    const take = (g, n, fixed) => { const L = POOL.filter((q) => q[1] === g && q[0] !== fixed); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, n).map((q) => q[0]); };
    return ['quiz10', ...take('learn', 1, 'quiz10'), ...take('arena', 1), ...take('skill', 3), ...take('island', 2)];
  }
  function daily(key) {
    const all = get('thl.xp.daily', {}), d = today();
    let D = all[key];
    if (!D || D.day !== d) { D = { day: d, ids: pick(d, key), cnt: {}, xp: {}, got: {}, bonus: false }; all[key] = D; for (const k of Object.keys(all)) if (all[k].day !== d) delete all[k]; set('thl.xp.daily', all); }
    return D;
  }
  const saveDaily = (key, D) => { const all = get('thl.xp.daily', {}); all[key] = D; set('thl.xp.daily', all); };

  // thông báo nhỏ góc phải dưới (trang nào cũng hiện được, không phụ thuộc CSS của trang)
  function pop(txt) {
    if (!document.body) return;
    let box = document.getElementById('thlXpBox');
    if (!box) { box = document.createElement('div'); box.id = 'thlXpBox'; box.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483000;display:flex;flex-direction:column;gap:6px;align-items:flex-end;pointer-events:none;font:700 14px -apple-system,system-ui,sans-serif'; document.body.appendChild(box); }
    const t = document.createElement('div'); t.textContent = txt; t.style.cssText = 'background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;padding:9px 16px;border-radius:999px;box-shadow:0 8px 24px rgba(60,40,160,.35);transform:translateY(10px);opacity:0;transition:all .3s';
    box.appendChild(t); requestAnimationFrame(() => { t.style.transform = 'none'; t.style.opacity = '1'; });
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3200);
  }
  function addXP(key, n, me) {
    const P = get('thl.ic3.profiles', {}); const p = P[key]; if (!p) return false;
    p.xp = (p.xp || 0) + n; set('thl.ic3.profiles', P);
    if (me && me !== p) { me.xp = (me.xp || 0) + n; if (typeof me._b === 'number') me._b += n; } // đã ghi vào hồ sơ lưu → không tính lại khi trang lưu
    return true;
  }
  const API = {
    SRC, POOL, LINK, BONUS, GOALS,
    // cộng XP từ một nguồn (có trần mỗi ngày). Trả về số XP thực nhận.
    award(src, xp, why, me) {
      const key = meKey(); if (!key || !(xp > 0)) return 0;
      const D = daily(key), cap = (SRC[src] || ['', 60])[1], used = D.xp[src] || 0, give = Math.max(0, Math.min(Math.round(xp), cap - used));
      if (!give || !addXP(key, give, me)) { if (!give && why) pop(`Hôm nay đã đủ XP từ ${(SRC[src] || [src])[0]} – thử phòng học khác nhé!`); return 0; }
      D.xp[src] = used + give; saveDaily(key, D);
      try { const H = get('thl.xp.days', {}), day = today(), M = (H[key] = H[key] || {}); M[day] = (M[day] || 0) + give; for (const k of Object.keys(M).sort().slice(0, -60)) delete M[k]; set('thl.xp.days', H); } catch {} // lịch học 7 ngày ở trang chủ
      pop(`+${give} XP · ${why || (SRC[src] || [src])[0]}`);
      try { window.dispatchEvent(new CustomEvent('thl-xp', { detail: { src, give, why } })); } catch {}
      return give;
    },
    // ghi tiến độ việc trong ngày; xong nhiệm vụ nào thì tự nhận thưởng
    bump(task, n = 1, me) {
      const key = meKey(); if (!key) return;
      let D = daily(key); D.cnt[task] = (D.cnt[task] || 0) + n; saveDaily(key, D);
      for (const id of D.ids) { const q = POOL.find((x) => x[0] === id); if (!q || q[4] !== task || D.got[id] || (D.cnt[task] || 0) < q[5]) continue;
        D.got[id] = 1; saveDaily(key, D); API.award('quest', q[6], `Xong nhiệm vụ: ${q[3]}`, me); D = daily(key); } // award ghi D.xp → đọc lại, không lưu đè
      for (const [id, , t, tasks, need, xp] of WEEK) if (tasks.includes(task)) { const V = weekly(key); V.cnt[id] = (V.cnt[id] || 0) + n; const win = V.cnt[id] >= need && !V.got[id]; if (win) V.got[id] = 1; saveWeek(key, V); if (win) API.award('quest', xp, `Xong nhiệm vụ tuần: ${t}`, me); }
      if (!D.bonus && D.ids.every((id) => D.got[id])) { D.bonus = true; saveDaily(key, D); API.award('quest', BONUS, '🎁 Hoàn thành mọi nhiệm vụ hôm nay', me); }
      try { window.dispatchEvent(new CustomEvent('thl-quest', { detail: { task } })); } catch {}
    },
    // gọi từ Progress.record của các phòng học: XP theo tỉ lệ điểm + tính việc trong ngày
    record(app, id, score, max, me) {
      if (app === 'ppt') app = 'powerpoint'; // phòng PowerPoint ghi tiến độ với tên 'ppt'
      const base = BASE[app]; if (!base) return 0;
      const k = max > 0 ? Math.max(0, Math.min(1, score / max)) : 1;
      if (k < 0.3) return 0;
      const g = API.award(app, base * (0.4 + 0.6 * k), null, me);
      if (k >= 0.6) API.bump(TASK_OF[app] || app, 1, me);
      return g;
    },
    // huy hiệu lưu trong hồ sơ học sinh (đồng bộ lên mạng cùng hồ sơ); true = vừa nhận lần đầu
    badge(id, me) {
      const key = meKey(); if (!key) return false;
      const P = get('thl.ic3.profiles', {}); const p = P[key]; if (!p) return false;
      p.badges = p.badges || {}; if (p.badges[id]) return false;
      p.badges[id] = Date.now(); set('thl.ic3.profiles', P);
      if (me && me !== p) (me.badges = me.badges || {})[id] = p.badges[id];
      return true;
    },
    days() { const key = meKey(); return key ? get('thl.xp.days', {})[key] || {} : {}; },
    me() { const key = meKey(); return key ? get('thl.ic3.profiles', {})[key] || null : null; },
    // danh sách nhiệm vụ hôm nay cho giao diện
    state() {
      const key = meKey(); if (!key) return null;
      const D = daily(key);
      return { quests: D.ids.map((id) => { const q = POOL.find((x) => x[0] === id); return q && { id, group: q[1], ic: q[2], t: q[3], task: q[4], need: q[5], xp: q[6], go: q[7], have: Math.min(q[5], D.cnt[q[4]] || 0), done: !!D.got[id] }; }).filter(Boolean), bonus: D.bonus, xpToday: Object.values(D.xp).reduce((a, b) => a + b, 0) };
    },
    week() { const key = meKey(); if (!key) return null; const V = weekly(key); return { goal: V.goal, quests: WEEK.map(([id, ic, t, tasks, need, xp, go]) => ({ id, ic, t, task: tasks[0], need, xp, go, group: tasks.length > 1 ? 'skill' : '', have: Math.min(need, V.cnt[id] || 0), done: !!V.got[id] })) }; },
    // sum: tổng XP tuần của cả lớp; trả về số mốc vừa được thưởng
    classGoal(sum, me) { const key = meKey(); if (!key) return 0; const V = weekly(key), hit = GOALS.filter(([g]) => sum >= g).length, was = V.goal; if (hit <= was) return 0; V.goal = hit; saveWeek(key, V); for (let i = was; i < hit; i++) API.award('quest', GOALS[i][1], `Cả lớp đạt ${GOALS[i][0]} XP`, me); return hit - was; },
    // đường dẫn tới phòng học (tính từ thư mục src/)
    link(go, fromDepth = 1) { return '../'.repeat(fromDepth) + (LINK[go] || ''); },
  };
  window.THLXP = API;
  // phòng nào cũng nạp tệp này: có em đăng nhập thì cất tiến độ vào tủ hồ sơ trên máy thầy cô
  if (SELF && meKey() && window.desktop) import(new URL('bag.js', SELF).href).then((m) => m.keepLan()).catch(() => {});
})();

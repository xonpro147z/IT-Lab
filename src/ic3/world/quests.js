// 📜 Sổ nhiệm vụ: chuỗi nhiệm vụ học tập (đọc từ thành tích ôn luyện), nhiệm vụ khó, và
// "Ấn tri thức" – câu đố IC3 giấu ở các điểm khám phá; giải đủ 5 ấn mở Kho báu Học giả.
// Phần thưởng là XP (nhận một lần, lưu trong hồ sơ học sinh: me.quests).

import { platesOf, PLATES } from './turtle.js';
import { ico } from './ci.js';

// [id, nhóm, biểu tượng, tên, mô tả, hàm tiến độ (p) => [hiện tại, cần], XP]
const pct = (p) => (p.st.answered >= 50 ? Math.round((p.st.correct / p.st.answered) * 100) : 0);
export const QUESTS = [
  ['a20', 'learn', '📘', 'Khởi động', 'Trả lời 20 câu ôn luyện', (p) => [p.st.answered, 20], 30],
  ['a100', 'learn', '📗', 'Chăm chỉ', 'Trả lời 100 câu ôn luyện', (p) => [p.st.answered, 100], 80],
  ['a300', 'learn', '📙', 'Chuyên cần', 'Trả lời 300 câu ôn luyện', (p) => [p.st.answered, 300], 200],
  ['a1000', 'learn', '📚', 'Mọt sách', 'Trả lời 1000 câu ôn luyện', (p) => [p.st.answered, 1000], 600],
  ['c50', 'learn', '✅', 'Chính xác', 'Trả lời đúng 50 câu', (p) => [p.st.correct, 50], 50],
  ['c250', 'learn', '🎯', 'Thiện xạ', 'Trả lời đúng 250 câu', (p) => [p.st.correct, 250], 180],
  ['t1', 'learn', '📝', 'Bài kiểm tra đầu tiên', 'Làm xong 1 bài kiểm tra', (p) => [p.st.tests, 1], 40],
  ['t10', 'learn', '🗂️', 'Quen phòng thi', 'Làm xong 10 bài kiểm tra', (p) => [p.st.tests, 10], 150],
  ['pass5', 'learn', '🏅', 'Vượt ải', 'Đạt 5 bài kiểm tra', (p) => [p.st.passes, 5], 120],
  ['fix20', 'learn', '🔧', 'Sửa sai', 'Làm lại đúng 20 câu từng sai', (p) => [p.st.fixed || 0, 20], 100],
  ['day3', 'learn', '🔥', 'Giữ lửa', 'Học 3 ngày liên tiếp', (p) => [p.streak, 3], 60],
  ['day7', 'learn', '☄️', 'Một tuần bền bỉ', 'Học 7 ngày liên tiếp', (p) => [p.streak, 7], 200],
  ['tur6', 'learn', '🐢', 'Rùa Đồng trở mình', 'Thắp sáng 6 tấm mai Rùa Đồng (câu ôn luyện làm đúng)', (p) => [platesOf(p.st.correct), 6], 60],
  ['tur16', 'learn', '🌗', 'Rùa Đồng hé mắt', 'Thắp sáng 16 tấm mai Rùa Đồng', (p) => [platesOf(p.st.correct), 16], 180],
  // nhiệm vụ khó
  ['tur36', 'hard', '🌟', 'Rùa Đồng thức giấc', 'Thắp sáng cả 36 tấm mai', (p) => [platesOf(p.st.correct), PLATES], 700],
  ['combo15', 'hard', '⚡', 'Chuỗi sấm sét', 'Đúng liên tiếp 15 câu', (p) => [p.st.maxCombo, 15], 150],
  ['combo40', 'hard', '🌩️', 'Bất bại', 'Đúng liên tiếp 40 câu', (p) => [p.st.maxCombo, 40], 400],
  ['perfect3', 'hard', '💯', 'Điểm tuyệt đối', 'Đạt 100% ở 3 bài kiểm tra', (p) => [p.st.perfect, 3], 300],
  ['acc85', 'hard', '🧠', 'Bộ óc sắc bén', 'Tỉ lệ đúng từ 85% (sau ít nhất 50 câu)', (p) => [pct(p), 85], 250],
  ['hot20', 'hard', '🖱️', 'Thao tác thần tốc', 'Làm đúng 20 câu thực hành (bấm vào vùng)', (p) => [p.st.hotOk || 0, 20], 200],
  // khám phá & bí mật
  ['explore', 'secret', '🧭', 'Nhà thám hiểm', 'Đặt chân tới cả 5 điểm khám phá trên đảo', (p) => [Object.keys((p.quests || {}).visited || {}).length, 5], 150],
  ['runes', 'secret', '🔮', 'Ấn tri thức', 'Giải câu đố ở cả 5 điểm khám phá', (p) => [Object.keys((p.quests || {}).runes || {}).length, 5], 300],
  ['vault', 'secret', '👑', 'Kho báu Học giả', 'Giải hết 5 ấn rồi mở rương ở Đền Cổ lúc ban đêm', (p) => [(p.quests || {}).vault ? 1 : 0, 1], 800],
];
const GROUPS = [['learn', 'Học tập'], ['hard', 'Thử thách khó'], ['secret', 'Bí mật và khám phá']];
// câu đố ở các điểm khám phá (kiến thức IC3 / máy tính căn bản)
export const RUNES = {
  temple: { name: 'Đền Cổ', q: 'Bộ phận nào được ví như "bộ não" của máy tính?', o: ['RAM', 'CPU', 'Ổ cứng', 'Màn hình'], a: 1 },
  falls: { name: 'Thác Ngọc', q: 'Phím tắt nào dùng để DÁN nội dung vừa sao chép?', o: ['Ctrl + C', 'Ctrl + X', 'Ctrl + V', 'Ctrl + Z'], a: 2 },
  mill: { name: 'Cối Xay Gió', q: 'Mật khẩu nào an toàn nhất?', o: ['123456', 'ngaysinh2012', 'matkhau', 'T!nH0c#2026'], a: 3 },
  camp2: { name: 'Trại Bỏ Hoang', q: 'Trong Excel, hàm nào dùng để tính TỔNG?', o: ['=SUM()', '=AVERAGE()', '=MAX()', '=COUNT()'], a: 0 },
  stones: { name: 'Vòng Đá Cổ', q: 'Đuôi tệp nào là tệp trình chiếu PowerPoint?', o: ['.docx', '.xlsx', '.pptx', '.txt'], a: 2 },
};

export function createQuests({ W, P, getMe, saveMe, addXP, toast, modal, esc, audio, isNight, book: B }) {
  const Q = () => { const me = getMe(); if (!me) return null; me.quests = me.quests || { claimed: {}, visited: {}, runes: {} }; me.quests.claimed = me.quests.claimed || {}; me.quests.visited = me.quests.visited || {}; me.quests.runes = me.quests.runes || {}; return me.quests; };
  const pois = W.labels.filter((l) => RUNES[l.id]).map((l) => ({ id: l.id, x: l.pos.x, z: l.pos.z }));
  const ready = () => { const me = getMe(); if (!me) return 0; Q(); return QUESTS.filter(([id, , , , , f]) => { const [c, n] = f(me); return c >= n && !me.quests.claimed[id]; }).length; };
  let t = 0;
  function update(dt) {
    t += dt; if (t < 0.5) return; t = 0; const q = Q(); if (!q) return;
    for (const p of pois) if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 9) {
      if (!q.visited[p.id]) { q.visited[p.id] = Date.now(); saveMe(); toast(`🧭 Đã khám phá: ${RUNES[p.id].name}! Có một câu đố đang chờ em…`, 3200); audio && audio.sfx && audio.sfx('star'); }
      if (!q.runes[p.id] && !p.asked) { p.asked = true; setTimeout(() => ask(p.id), 600); }
    } else p.asked = false;
  }
  function ask(id) {
    const R = RUNES[id];
    const o = modal(`<div class="big">🔮</div><h2>Ấn tri thức · ${esc(R.name)}</h2><p class="muted" style="margin:0 0 12px">Giải đúng để khắc ấn. Đủ 5 ấn sẽ mở được Kho báu Học giả!</p>
      <p style="font:700 17px var(--sf);margin:0 0 12px">${esc(R.q)}</p><div class="runeopts">${R.o.map((x, i) => `<button class="btn ghost" data-o="${i}">${esc(x)}</button>`).join('')}</div>
      <div style="margin-top:12px"><button class="btn ghost sm" data-x>Để sau</button></div>`, 'dlg');
    o.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
      if (+b.dataset.o === R.a) { const q = Q(); q.runes[id] = Date.now(); saveMe(); o.parentElement.hidden = true; toast(`🔮 Chính xác! Đã khắc ấn ${R.name} (${Object.keys(q.runes).length}/5)`, 3200); audio && audio.sfx && audio.sfx('star'); }
      else { b.disabled = true; b.classList.add('wrong'); toast('❌ Chưa đúng – suy nghĩ thêm nhé!'); }
    }));
  }
  // rương kho báu ở Đền Cổ: mở được khi đủ 5 ấn và trời tối
  function tryVault() {
    const q = Q(); if (!q || q.vault) return false; const tp = pois.find((p) => p.id === 'temple'); if (!tp || Math.hypot(P.pos.x - tp.x, P.pos.z - tp.z) > 6) return false;
    if (Object.keys(q.runes).length < 5) { toast(`🔒 Rương cổ bị khoá bởi 5 ấn tri thức (${Object.keys(q.runes).length}/5)`); return true; }
    if (!isNight()) { toast('🌙 Rương chỉ mở khi ánh trăng chiếu vào đền…'); return true; }
    q.vault = Date.now(); saveMe(); toast('👑 KHO BÁU HỌC GIẢ đã mở! Mở Sổ nhiệm vụ để nhận thưởng.', 4500); audio && audio.sfx && audio.sfx('star'); return true;
  }
  // ---------- sổ nhiệm vụ: bài thầy cô, hôm nay, tuần này, thành tích ----------
  let tab = 'day';
  const line = (id, ic, t, d, have, need, xp, end) => `<div class="qrow ${end.done ? 'done' : ''} ${end.got ? 'got' : ''}">${ico(ic, 40)}<span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}<div class="g-bar"><i style="width:${Math.min(1, have / need) * 100}%"></i></div></span><div class="qr"><small>${Math.min(have, need)}/${need}</small>${end.html}</div></div>`;
  function open(to) {
    const me = getMe(); if (!me) return; Q(); if (to) tab = to; const X = window.THLXP, D = X && X.state(), W7 = X && X.week(), sets = B.sets(), P = B.prefs(), nR = ready();
    const daily = (q) => line(q.id, q.ic, q.t, q.go === 'ic3' || q.go === 'island' ? '' : 'Làm ở phòng học ngoài đảo', q.have, q.need, q.xp, { done: q.done, got: q.done, html: q.done ? `<span class="qok">Đã nhận ${q.xp} XP</span>` : `<span class="qxp">${q.xp} XP</span><button class="btn ghost sm" data-pin="${q.id}" aria-pressed="${P.track === q.id}">${P.track === q.id ? 'Đang ghim' : 'Ghim'}</button><button class="btn sm" data-go="${q.id}">Đi làm</button>` });
    const own = (x) => { const [c, n] = x[5](me), got = !!me.quests.claimed[x[0]]; return line(x[0], x[2], x[3], x[4], c, n, x[6], { done: c >= n && !got, got, html: got ? `<span class="qok">Đã nhận ${x[6]} XP</span>` : c >= n ? `<button class="btn sm" data-claim="${x[0]}">Nhận ${x[6]} XP</button>` : `<span class="qxp">${x[6]} XP</span>` }); };
    const can = QUESTS.filter((x) => { const [c, n] = x[5](me); return c >= n && !me.quests.claimed[x[0]]; }), day = (s) => Math.round((new Date(s) - new Date(new Date().toDateString())) / 864e5);
    const V = {
      gv: () => (sets === null ? '<p class="g-empty">Cần nối máy thầy cô hoặc Internet để xem bài được giao.</p>' : sets.length ? sets.map((s) => { const d = s.due ? day(s.due) : null; return `<div class="qrow">${ico('teacher', 40)}<span><b>${esc(s.title)}</b><small>${(s.qs || []).length} câu${d === null ? '' : d < 0 ? ', đã quá hạn' : d === 0 ? ', hết hạn hôm nay' : `, còn ${d} ngày`}</small></span><div class="qr"><button class="btn sm" data-study>Làm bài</button></div></div>`; }).join('') : '<p class="g-empty">Chưa có bài mới. Em làm nhiệm vụ hôm nay nhé.</p>'),
      day: () => (D ? `<p class="g-lead">${D.bonus ? 'Em đã nhận thưởng xong hết việc hôm nay.' : `Xong cả ${D.quests.length} việc: thưởng thêm ${X.BONUS} XP.`}</p>${D.quests.map(daily).join('')}` : '<p class="g-empty">Đăng nhập để nhận nhiệm vụ.</p>'),
      week: () => (W7 ? W7.quests.map(daily).join('') : '<p class="g-empty">Đăng nhập để nhận nhiệm vụ.</p>'),
      book: () => `${can.length ? `<h3>Chờ em nhận thưởng</h3>${can.map(own).join('')}` : ''}${GROUPS.map(([g, gn]) => { const L = QUESTS.filter((x) => x[1] === g && !can.includes(x) && !me.quests.claimed[x[0]]); return L.length ? `<h3>${gn}</h3>${L.map(own).join('')}` : ''; }).join('')}<p class="g-fine">Có 5 điểm khám phá trên bản đồ, mỗi nơi giấu một Ấn tri thức. Kho báu nằm trong Đền Cổ.</p>`,
      done: () => QUESTS.filter((x) => me.quests.claimed[x[0]]).map(own).join('') || '<p class="g-empty">Phần thưởng em đã nhận sẽ nằm ở đây.</p>',
    };
    const o = modal(`<header class="g-h"><h2>Nhiệm vụ</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><div class="g-seg wide" role="tablist">${[['gv', 'Thầy cô giao', sets && sets.length], ['day', 'Hôm nay'], ['week', 'Tuần này'], ['book', 'Thành tích', nR], ['done', 'Đã nhận']].map(([k, t, n]) => `<button role="tab" aria-selected="${k === tab}" data-tab="${k}">${t}${n ? `<b class="n">${n}</b>` : ''}</button>`).join('')}</div><div class="g-scroll">${V[tab]()}</div>`, 'g-big');
    o.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, shut = () => { o.parentElement.hidden = true; };
      if (d.tab) { open(d.tab); document.querySelector(`#ovModal [data-tab="${d.tab}"]`).focus({ preventScroll: true }); } else if (d.go) { shut(); B.goQuest(d.go); } else if (d.pin) { B.pin(d.pin); open(); } else if ('study' in d) { shut(); B.study(); }
      else if (d.claim) { const it = QUESTS.find((x) => x[0] === d.claim), m = getMe(), [c, n] = it[5](m); Q(); if (m.quests.claimed[it[0]] || c < n) return; /* bấm đúp không nhận hai lần */ m.quests.claimed[it[0]] = Date.now(); saveMe(); addXP(it[6]); audio && audio.sfx && audio.sfx('star'); B.cheer(`+${it[6]} XP`, it[3], it[2]); open(); }
    };
  }
  return { update, open, ready, tryVault };
}

// tự kiểm tra nhỏ: mọi nhiệm vụ trả về [số, số], câu đố có đáp án hợp lệ
{ const p = { st: { answered: 0, correct: 0, tests: 0, passes: 0, maxCombo: 0, perfect: 0 }, streak: 0 }; for (const q of QUESTS) { const r = q[5](p); console.assert(r.length === 2 && r.every((v) => typeof v === 'number'), 'quest ' + q[0]); } for (const k in RUNES) console.assert(RUNES[k].a < RUNES[k].o.length, 'rune ' + k); }

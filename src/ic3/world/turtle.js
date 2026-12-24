// 🐢 Rùa Đồng thức giấc: 36 tấm mai quanh đảo sáng dần theo số câu ôn luyện làm ĐÚNG (me.st.correct).
// Mai sáng theo từng em (chỉ em thấy mai của mình); hình và ánh sáng nằm ở isle.js.
export const PLATES = 36;
// tổng số câu đúng để tấm thứ n sáng: 10, 21, 33, 46 … 990 (tấm sau cần nhiều hơn tấm trước 1 câu)
export const plateNeed = (n) => (n * (n + 19)) / 2;
export const platesOf = (correct) => { let n = 0; while (n < PLATES && correct >= plateNeed(n + 1)) n++; return n; };
export const STAGES = [
  [0, 'Đang ngủ say', 'Khò… khò… Hoa văn trên mai ta đã tắt từ lâu. Chỉ tri thức mới thắp sáng lại được.'],
  [6, 'Trở mình', 'Ưm… ai đang học bài đó? Ta thấy ấm trên lưng rồi. Cố thêm chút nữa nhé!'],
  [16, 'Hé mắt', 'Chào em! Mắt ta vẫn còn díp lại, nhưng ta đã nhìn thấy em rồi.'],
  [28, 'Tỉnh giấc', 'Ta tỉnh rồi! Mai ta sáng gần hết, đêm nay cả đảo sẽ lung linh.'],
  [PLATES, 'Thức giấc hoàn toàn', 'Cả 36 tấm mai đã sáng! Cảm ơn em, người bạn thông thái của Rùa Đồng.'],
];
export const stageOf = (n) => STAGES.reduce((k, s, i) => (n >= s[0] ? i : k), 0);

export function createTurtle({ W, P, getMe, saveMe, toast, modal, audio, onStudy }) {
  let t = 1, gfxN = -1;
  function talk() {
    const me = getMe(); if (!me) return; const c = me.st.correct, n = platesOf(c), s = STAGES[stageOf(n)], full = n >= PLATES, a = plateNeed(n), b = plateNeed(n + 1);
    const o = modal(`<div class="big">🐢</div><h2>Rùa Đồng · ${s[1]}</h2><p style="font:600 16px var(--sf);margin:0 0 12px">“${s[2]}”</p>
      <p style="margin:0 0 8px"><b>${n}/${PLATES}</b> tấm mai đã sáng</p>
      ${full ? '' : `<div class="qrow"><i>✨</i><span><b>Tấm mai thứ ${n + 1}</b><small>Làm đúng thêm ${b - c} câu ôn luyện</small><em><u style="width:${((c - a) / (b - a)) * 100}%"></u></em></span></div>`}
      <div style="margin-top:14px;display:flex;gap:8px;justify-content:center"><button class="btn" data-study>📚 Ôn luyện ngay</button><button class="btn ghost" data-x>Tạm biệt</button></div>`, 'dlg');
    o.querySelector('[data-study]').onclick = () => { o.parentElement.hidden = true; onStudy(); };
  }
  W.triggers.push({ id: 'turtle', x: W.turtle.spot[0], z: W.turtle.spot[1], r: 2.6, pr: { ic: '🐢', t: 'Rùa Đồng', s: 'Xem các tấm mai em đã thắp sáng', b: 'Trò chuyện' }, fn: talk });
  return { talk, update(dt, T, quiet) {
    W.turtle.update(dt, T, P.pos);
    t += dt; if (t < 1) return; t = 0; const me = getMe(); if (!me || !me.st) return;
    const n = platesOf(me.st.correct); if (n !== gfxN) { W.turtle.set(n, stageOf(n)); gfxN = n; }
    const seen = me.turtle || 0; if (n <= seen || quiet) return; // đợi em đóng bảng ôn luyện rồi mới báo
    me.turtle = n; saveMe(); W.turtle.flash(); audio.sfx('star');
    toast(stageOf(n) > stageOf(seen) ? `🐢 Rùa Đồng: ${STAGES[stageOf(n)][1]}! ${n}/${PLATES} tấm mai đã sáng` : `✨ Tấm mai thứ ${n} của Rùa Đồng đã sáng!`, 4200);
  } };
}

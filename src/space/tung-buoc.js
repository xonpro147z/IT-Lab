// Xem chương trình chạy từng bước. Mọi thứ hiện ở đây lấy từ vết chạy thật (run/vet.js), không đoán, không dựng cảnh.
import { esc } from './chung.js';
const chu = (v, d = 0) => { switch (v[0]) { case 'n': case 'k': return `<b class="v-${v[0]}">${esc(v[1])}</b>`; case 's': return `<b class="v-s">"${esc(v[1])}${v[2] > 200 ? '…' : ''}"</b>`; case 'l': case 't': case 'b': { const [a, b] = { l: '[]', t: '()', b: '{}' }[v[0]]; return a + v[1].map((x) => chu(x, d + 1)).join(', ') + (v[2] > v[1].length ? ', …' : '') + b; } case 'd': return '{' + v[1].map(([k, x]) => chu(k, 1) + ': ' + chu(x, 1)).join(', ') + (v[2] > v[1].length ? ', …' : '') + '}'; case 'f': return `<i>hàm ${esc(v[1])}</i>`; case 'c': return `<i>lớp ${esc(v[1])}</i>`; case 'o': return `<i>${esc(v[1])}</i>(${v[2].map(([k, x]) => esc(k) + ' = ' + chu(x, 1)).join(', ')})`; default: return `<i>${esc(v[1])}</i>`; } };
const KIEU = { n: (v) => (/[.e]/i.test(v[1]) ? 'số thực' : 'số nguyên'), s: () => 'chữ', k: (v) => (v[1] === 'None' ? 'chưa có gì' : 'đúng/sai'), l: () => 'danh sách', t: () => 'bộ giá trị', d: () => 'từ điển', b: () => 'tập hợp', f: () => 'hàm', c: () => 'lớp', o: () => 'đối tượng', e: () => '' };
const J = JSON.stringify;
function gia(v, cu) {
  if ((v[0] === 'l' || v[0] === 't') && v[1].length && v[1].every((x) => 'nsk'.includes(x[0]))) {
    const so = v[1].every((x) => x[0] === 'n' && isFinite(+x[1])), cao = so ? Math.max(1, ...v[1].map((x) => Math.abs(+x[1]))) : 0, doi = (i) => cu && cu[0] === v[0] && J(cu[1][i]) !== J(v[1][i]);
    return `<div class="tb-mang ${so && v[1].length > 1 ? 'cot' : ''}">${v[1].map((x, i) => `<span class="${doi(i) ? 'doi' : ''}">${so && v[1].length > 1 ? `<u style="height:${Math.round(6 + (Math.abs(+x[1]) / cao) * 44)}px"></u>` : ''}<b>${esc(x[1])}</b><small>${i}</small></span>`).join('')}${v[2] > v[1].length ? `<em>còn ${v[2] - v[1].length} phần tử</em>` : ''}</div>`;
  }
  return chu(v);
}
export function mo(el, { trace, cut, out, ma, dong, khiBuoc, loi }) {
  const S = trace.s, P = trace.p, N = S.length, kt = [...out], ML = ma.split('\n'); let i = 0, tm = 0, nhip = 700;
  if (!N) { el.innerHTML = '<p class="tb-trong">Chương trình không có dòng lệnh nào để chạy.</p>'; return { dung() {} }; }
  el.innerHTML = `<div class="tb-dk"><button data-k="dau" title="Về bước đầu" aria-label="Về bước đầu">|◀</button><button data-k="lui" title="Lùi một bước" aria-label="Lùi một bước">◀</button><button data-k="chay" class="pri">Tự chạy</button><button data-k="toi" title="Tới một bước" aria-label="Tới một bước">▶</button><button data-k="cuoi" title="Tới bước cuối" aria-label="Tới bước cuối">▶|</button>
    <input type="range" min="0" max="${N - 1}" value="0" aria-label="Chọn bước"><span class="tb-so"></span><label>Tốc độ <select><option value="1500">Chậm</option><option value="700" selected>Vừa</option><option value="200">Nhanh</option></select></label></div>
    <div class="tb-ke" role="status" aria-live="polite"></div><div class="tb-2"><div><h4>Biến</h4><div class="tb-bien"></div></div><div class="tb-ng"><h4>Hàm đang chạy</h4><div class="tb-nx"></div></div><div><h4>Đã in ra</h4><pre class="tb-out"></pre></div></div>${cut ? `<p class="tb-cat">${esc(cut)}</p>` : ''}`;
  const q = (s) => el.querySelector(s), bien = (k) => { const g = S[k] && S[k][1].at(-1); return g ? Object.fromEntries(P[g[2]] || []) : {}; };
  function ke() { // câu kể: dòng vừa chạy làm gì, dòng sắp chạy là dòng nào
    const s = S[i], t = S[i - 1], c = []; if (t && t[0]) c.push(`Vừa chạy dòng <b>${t[0]}</b>.`);
    for (const [d, v] of s[3]) c.push(`Điều kiện <code>${esc(d)}</code> là <b class="${v ? 'dung' : 'sai'}">${v ? 'đúng' : 'sai'}</b>.`);
    if (t && t[1].length === s[1].length) { const a = bien(i - 1), b = bien(i); for (const k of Object.keys(b)) if (!(k in a)) { if (!'fc'.includes(b[k][0])) c.push(`Tạo biến <code>${esc(k)}</code> = ${chu(b[k])}.`); } else if (J(a[k]) !== J(b[k])) c.push(a[k][0] === 'l' ? `Danh sách <code>${esc(k)}</code> thay đổi.` : `<code>${esc(k)}</code> đổi từ ${chu(a[k])} thành ${chu(b[k])}.`); }
    if (t && s[1].length > t[1].length) c.push(`Vào hàm <code>${esc(s[1].at(-1)[0])}</code>.`);
    if (s[5] === 'r') c.push(`Hàm <code>${esc(s[1].at(-1)[0])}</code> trả về ${chu(s[6])}.`);
    if (t && s[2] > t[2]) c.push('Có chữ mới được in ra.');
    if (s[5] === 'h') c.push('Chương trình kết thúc.'); else if (i === N - 1 && loi) c.push(`Dòng <b>${s[0]}</b> gây lỗi nên chương trình dừng.`); else if (s[5] === 'l') c.push(`Sắp chạy dòng <b>${s[0]}</b>: <code>${esc((ML[s[0] - 1] || '').trim())}</code>`);
    return c.join(' ');
  }
  function ve() {
    const s = S[i], a = i ? bien(i - 1) : {}, b = bien(i), cung = i && S[i - 1][1].length === s[1].length; q('input').value = i; q('.tb-so').textContent = `Bước ${i + 1}/${N}`; q('.tb-ke').innerHTML = ke();
    q('.tb-bien').innerHTML = Object.entries(b).filter(([, v]) => !'fc'.includes(v[0])).map(([k, v]) => `<div class="${cung && J(a[k]) !== J(v) ? 'doi' : ''}"><span><b>${esc(k)}</b><small>${KIEU[v[0]](v)}</small></span><div>${gia(v, cung ? a[k] : null)}</div></div>`).join('') || '<p class="tb-trong">Chưa có biến nào.</p>';
    const ng = s[1].filter((g) => g[0] !== '<module>'); q('.tb-ng').hidden = !S.some((x) => x[1].length > 1); q('.tb-nx').innerHTML = ng.slice().reverse().map((g, k) => `<div class="${k ? '' : 'on'}">${esc(g[0])}(${(P[g[2]] || []).slice(0, 3).map(([n, v]) => `${esc(n)} = ${chu(v)}`).join(', ')})</div>`).join('') || '<p class="tb-trong">Đang ở phần chính.</p>';
    const o = q('.tb-out'), moi = i ? S[i - 1][2] : 0; o.innerHTML = esc(kt.slice(0, Math.min(moi, s[2])).join('')) + (s[2] > moi ? `<mark>${esc(kt.slice(moi, s[2]).join(''))}</mark>` : ''); o.scrollTop = o.scrollHeight;
    dong(s[5] === 'h' ? 0 : s[0], i ? S[i - 1][0] : 0, i === N - 1 && loi); if (khiBuoc) khiBuoc(i, s);
  }
  const dung = () => { clearInterval(tm); tm = 0; const b = q('[data-k=chay]'); if (b) b.textContent = 'Tự chạy'; }, den = (k) => { i = Math.max(0, Math.min(N - 1, k)); ve(); };
  const chay = () => { if (tm) return dung(); if (i === N - 1) i = 0; q('[data-k=chay]').textContent = 'Tạm dừng'; tm = setInterval(() => { if (!el.isConnected || i >= N - 1) return dung(); den(i + 1); }, nhip); };
  el.querySelector('.tb-dk').onclick = (e) => { const k = e.target.dataset.k; if (!k) return; if (k === 'chay') return chay(); dung(); den({ dau: 0, lui: i - 1, toi: i + 1, cuoi: N - 1 }[k]); };
  q('input').oninput = (e) => { dung(); den(+e.target.value); }; q('select').onchange = (e) => { nhip = +e.target.value; if (tm) { dung(); chay(); } };
  ve(); return { dung, den, chay, get i() { return i; }, n: N };
}

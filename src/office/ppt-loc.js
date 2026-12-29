// PowerPoint: gắn liên kết từ một đối tượng tới trang chiếu khác (Insert > Link to Slide), dùng cho trò chơi ô chữ, đố vui, truyện tự chọn.
(() => {
  PRO.addGroups('insert', PRO.grp('Links', PRO.big('btnLienKet', 'slidelink', 'Link to<br>Slide', 'Link to Slide')));
  const ten = (s, i) => `${i + 1}. ${(document.createRange().createContextualFragment(((s.els.find((e) => e.ph === 'title') || {}).html) || '').textContent || 'Trang chưa có tiêu đề').slice(0, 40)}`;
  $('#btnLienKet').onclick = async () => {
    commitText(); const e = findEl(selId); if (!e) return toast('Bấm chọn một hình hoặc ô chữ trước, rồi mới gắn liên kết.', 'warn');
    const r = await modal(`<h3>Link to Slide</h3><p>Khi trình chiếu, bấm vào đối tượng này thì chuyển tới trang:</p><select class="rs" style="width:100%;height:30px"><option value="">(Không liên kết)</option>${P.slides.map((s, i) => `<option value="${s.id}" ${e.toi === s.id ? 'selected' : ''}>${escapeHtml(ten(s, i))}</option>`).join('')}</select>`, [['Cancel'], ['OK', 'primary']]);
    if (r.i !== 1) return; snap(); if (r.v[0]) e.toi = r.v[0]; else delete e.toi; renderAll();
  };
  const _sd = slideDOM; slideDOM = function (s, o = {}) { const d = _sd(s, o); s.els.forEach((e) => { if (!e.toi) return; const n = d.querySelector(`.el[data-id="${e.id}"]`); if (n) { n.classList.add('co-lk'); n.dataset.toi = e.toi; if (!o.forShow) n.title = 'Có liên kết tới trang khác'; } }); return d; };
  $('#show').addEventListener('click', (ev) => { const n = ev.target.closest('.co-lk'); if (!n) return; const i = P.slides.findIndex((s) => s.id === n.dataset.toi); if (i < 0) return; ev.stopImmediatePropagation(); showIdx = i; showStep = 0; drawShow(true); }, true);
  document.head.insertAdjacentHTML('beforeend', '<style>#show .co-lk{cursor:pointer}#slideHost .co-lk::after,#thumbs .co-lk::after{content:"";position:absolute;right:-4px;top:-4px;width:14px;height:14px;border-radius:50%;background:#0f6cbd;border:2px solid #fff}</style>');
})();

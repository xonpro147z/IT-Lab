// Nền sáng, tối và chế độ nhẹ, áp trước khi trang vẽ. Lựa chọn dùng chung cho trang chủ, Lập trình, Scratch, Thư viện dự án, Robot. 'tu-dong' theo máy.
(function () {
  const h = document.documentElement, doc = () => { try { return localStorage.getItem('thl.ds.theme') || 'light'; } catch { return 'light'; } }, may = matchMedia('(prefers-color-scheme: dark)');
  const ap = () => { const t = doc(); h.dataset.theme = t === 'tu-dong' ? (may.matches ? 'dark' : 'light') : t; dispatchEvent(new CustomEvent('thl-nen', { detail: h.dataset.theme })); };
  const nhe = () => { let v = ''; try { v = localStorage.getItem('thl.nhe') || ''; } catch {} return v ? v === '1' : (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2); };
  window.Nen = { dang: () => h.dataset.theme, chon: doc, dat(t) { try { localStorage.setItem('thl.ds.theme', t); } catch {} ap(); }, nhe, datNhe(v) { try { localStorage.setItem('thl.nhe', v ? '1' : '0'); } catch {} h.classList.toggle('ds-lite', !!v); } };
  ap(); h.classList.toggle('ds-lite', !!nhe()); may.addEventListener('change', ap); addEventListener('storage', (e) => e.key === 'thl.ds.theme' && ap());
})();

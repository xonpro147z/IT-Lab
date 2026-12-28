// Trình duyệt giấu vài hàm khi trang chạy trên http của phòng máy. Bù đúng những hàm mã chung đang gọi: mã ngẫu nhiên và bộ nhớ tạm.
if (!crypto.randomUUID) crypto.randomUUID = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
if (!navigator.clipboard) { let last = ''; Object.defineProperty(navigator, 'clipboard', { value: { // đọc lại được phần vừa chép trong app; phần chép từ ứng dụng khác thì dán bằng Ctrl+V
  writeText: async (t) => { last = String(t); const a = document.createElement('textarea'), f = document.activeElement; a.value = last; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (f && f.focus) f.focus({ preventScroll: true }); if (!ok) throw new Error('Trình duyệt không cho chép.'); },
  readText: async () => last,
} }); }

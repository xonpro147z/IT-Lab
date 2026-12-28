// Chỉ chạy khi trang có HTTPS hoặc localhost (trình duyệt quy định). Tệp của app: hỏi máy chủ trước bằng ETag, mất mạng mới dùng bản đã lưu.
// Không lưu: tài khoản, điểm, đề, ảnh đề (/api, /web, /media) và trang của giáo viên.
const C = 'it-island-1', KEEP = /^\/src\/(?!ic3\/(teacher|play-teacher|arena-teacher|editor|lessons|modes-hub)|web\/(teacher|present))/, OFF = '/src/web/offline.html';
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll([OFF, '/src/web/icon-192.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((L) => Promise.all(L.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || q.headers.has('range') || !(KEEP.test(u.pathname) || u.pathname === '/web/platform.js')) return;
  const key = u.origin + u.pathname;
  e.respondWith(fetch(q).then((r) => { if (r.ok && r.status === 200) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(key, k)).catch(() => {})); } return r; }).catch(async () => (await caches.match(key)) || (q.mode === 'navigate' ? caches.match(OFF) : Response.error())));
});

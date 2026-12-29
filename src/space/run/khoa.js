// Tháo quyền mạng, kho dữ liệu và worker khỏi nơi chạy mã của học sinh. Gọi sau khi trình chạy đã nạp xong và TRƯỚC khi chạy mã.
// Dùng được ở cả worker thường (importScripts) lẫn module (import để lấy globalThis.khoaMay).
globalThis.khoaMay = function () {
  const bo = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'importScripts', 'localStorage', 'sessionStorage', 'RTCPeerConnection', 'FileReaderSync', 'showOpenFilePicker'];
  for (const k of bo) {
    for (let o = globalThis; o; o = Object.getPrototypeOf(o)) if (Object.prototype.hasOwnProperty.call(o, k)) { try { delete o[k]; } catch {} }
    try { Object.defineProperty(globalThis, k, { value: undefined, writable: false, configurable: false }); } catch {}
  }
  for (const k of ['sendBeacon', 'storage', 'serviceWorker', 'locks']) try { for (let o = navigator; o; o = Object.getPrototypeOf(o)) if (Object.prototype.hasOwnProperty.call(o, k)) delete o[k]; } catch {}
};

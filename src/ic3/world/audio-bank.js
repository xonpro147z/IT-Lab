// Kho mẫu âm (thư mục audio/, đi kèm ứng dụng): chỉ tải và giải mã khi cần, giữ trong bộ nhớ tới mức trần rồi bỏ cái lâu không dùng.
import { SHOTS, NOTES } from './audio-list.js';
export function createBank(getCtx, limitMB) {
  const M = new Map(), pend = new Map(), bad = new Set(), last = {}; let bytes = 0, loads = 0;
  const trim = () => { for (const [k, b] of M) { if (bytes <= limitMB * 1048576 || M.size < 2) break; M.delete(k); bytes -= b.length * b.numberOfChannels * 4; } };
  function get(name) { const b = M.get(name); if (b) { M.delete(name); M.set(name, b); return b; } load(name); return null; }
  function load(name) {
    if (M.has(name)) return Promise.resolve(M.get(name)); if (pend.has(name)) return pend.get(name); if (bad.has(name)) return Promise.resolve(null);
    const p = fetch(new URL(`./audio/${name}.ogg`, import.meta.url)).then((r) => r.arrayBuffer()).then((a) => getCtx().decodeAudioData(a)).then((b) => { loads++; M.set(name, b); bytes += b.length * b.numberOfChannels * 4; trim(); return b; }).catch((e) => { bad.add(name); console.warn('Mẫu âm:', name, e.message); return null; }).finally(() => pend.delete(name));
    pend.set(name, p); return p;
  }
  return {
    get, load,
    shot(kind) { const n = SHOTS[kind]; if (!n) return null; let i = Math.floor(Math.random() * n); if (n > 1 && i === last[kind]) i = (i + 1) % n; last[kind] = i; return get(kind + i); }, // không lặp đúng một mẫu hai lần liền
    note(inst, midi) { const L = NOTES[inst]; if (!L) return null; let m = L[0]; for (const x of L) if (Math.abs(x - midi) < Math.abs(m - midi)) m = x; const b = get(`i-${inst}-${m}`); return b && { b, rate: Math.pow(2, (midi - m) / 12) }; },
    warm(kinds, insts = []) { return Promise.all([...kinds.flatMap((k) => (SHOTS[k] ? Array.from({ length: SHOTS[k] }, (_, i) => load(k + i)) : [load(k)])), ...insts.flatMap((i) => (NOTES[i] || []).map((m) => load(`i-${i}-${m}`)))]); },
    get stats() { return { files: M.size, mb: +(bytes / 1048576).toFixed(1), loads, bad: bad.size }; },
  };
}

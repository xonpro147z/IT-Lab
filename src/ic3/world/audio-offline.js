// Kết xuất âm thanh không cần loa: chạy đúng audio.js trên OfflineAudioContext theo kịch bản, rồi đo đỉnh, độ to, khoảng lặng.
// Dùng cho công cụ Audio & VFX Studio, kiểm thử tự động và các đoạn nghe thử. Đây là số đo và tệp kết xuất, không phải bản thu lúc chơi.
import { createAudio } from './audio.js';
export const CALM = { want: 'main', rain: 0, wind: 0.3, shore: 0, stream: 0, fall: 0, park: 1, fire: 0, pc: 0, inside: false, day: 1, night: 0, ride: '', mps: 0, ph: 0, step: 0, onGround: true, surf: 'grass', others: [], animals: [], duck: 1 };
// o: { sec, dt, replay (e.ph do kịch bản tự đặt), cfg, tier, warm: [mẫu], inst: [nhạc cụ], frame(t, dt, audio, e) sửa e tại chỗ }
export async function render(o) {
  const SR = o.rate || 44100, ctx = new OfflineAudioContext(2, Math.ceil(o.sec * SR), SR), mem = { 'thl.ic3.audio': { on: true, master: 1, ...o.cfg } };
  const audio = createAudio({ get: (k, d) => mem[k] ?? d, set() {} }, { ctx, tier: o.tier ?? 2 }), e = { ...CALM }, DT = o.dt || 1 / 30; await audio.ready(o.warm || [], o.inst || []);
  let t = 0, peakV = 0, peakS = 0; const tick = () => { if (o.frame) o.frame(t, DT, audio, e); if (e.step > 0 && !o.replay) e.ph += DT * (5 + 4.5 * Math.min(1.6, e.step)); audio.update(DT, e); const s = audio.stats(); peakV = Math.max(peakV, s.voices); peakS = Math.max(peakS, s.sources); };
  const next = () => { t += DT; if (t < o.sec - 0.02) ctx.suspend(t).then(() => { tick(); next(); ctx.resume(); }); };
  tick(); next(); const t0 = performance.now(), buf = await ctx.startRendering(); return { buf, audio, ms: performance.now() - t0, voices: peakV, sources: peakS, ...measure(buf) };
}
const dB = (x) => +(20 * Math.log10(Math.max(x, 1e-6))).toFixed(1);
export function measure(buf) {
  const A = buf.getChannelData(0), B = buf.numberOfChannels > 1 ? buf.getChannelData(1) : A, n = A.length, w = Math.floor(buf.sampleRate * 0.05); let peak = 0, sum = 0, clip = 0, jump = 0, bad = 0; const env = [];
  for (let i = 0, a = 0; i < n; i++) { const x = A[i], y = B[i], m = Math.max(Math.abs(x), Math.abs(y)); if (!(m < 10)) bad++; if (m > peak) peak = m; if (m >= 0.99) clip++; const q = (x * x + y * y) / 2; sum += q; a += q; if (i) jump = Math.max(jump, Math.abs(x - A[i - 1])); if ((i + 1) % w === 0) { env.push(Math.sqrt(a / w)); a = 0; } }
  return { peak: +peak.toFixed(3), peakDb: dB(peak), rmsDb: dB(Math.sqrt(sum / n)), clip, bad, jump: +jump.toFixed(3), env };
}
export function wav(buf) { // WAV 16 bit
  const n = buf.length, c = buf.numberOfChannels, D = new DataView(new ArrayBuffer(44 + n * c * 2)), s = (o, t) => [...t].forEach((x, i) => D.setUint8(o + i, x.charCodeAt(0))), sr = buf.sampleRate; s(0, 'RIFF'); D.setUint32(4, 36 + n * c * 2, true); s(8, 'WAVEfmt '); D.setUint32(16, 16, true); D.setUint16(20, 1, true); D.setUint16(22, c, true); D.setUint32(24, sr, true); D.setUint32(28, sr * c * 2, true); D.setUint16(32, c * 2, true); D.setUint16(34, 16, true); s(36, 'data'); D.setUint32(40, n * c * 2, true);
  const ch = Array.from({ length: c }, (_, i) => buf.getChannelData(i)); for (let i = 0, o = 44; i < n; i++) for (let k = 0; k < c; k++, o += 2) D.setInt16(o, Math.max(-1, Math.min(1, ch[k][i])) * 32767, true); return D.buffer;
}

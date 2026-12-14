// IT Island – âm thanh: nhạc nền tự soạn (tổng hợp bằng WebAudio, không dùng tệp nhạc có bản quyền),
// tiếng con vật, tiếng tương tác, âm thanh môi trường (sóng biển, chim hót, dế, mưa, gió, đài phun nước, lửa trại).
import { JINGLE } from './seasons.js';
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function prng(seed) { let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; s = s || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---------- các bài nhạc nền ----------
// deg: bậc hợp âm trong gam (0 = I); bass/beat/arp: kiểu đệm; lead: nhạc cụ giai điệu
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
// giai điệu [nốt MIDI (sẽ chơi cao hơn 1 quãng tám), số phách]; nốt 0 = lặng
const PD = (() => {
  const odeA = [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1]];
  const odeEnd1 = [[64, 1.5], [62, 0.5], [62, 2]], odeEnd2 = [[62, 1.5], [60, 0.5], [60, 2]];
  const odeB = [[62, 1], [62, 1], [64, 1], [60, 1], [62, 1], [64, 0.5], [65, 0.5], [64, 1], [60, 1], [62, 1], [64, 0.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [55, 2]];
  const tw1 = [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]];
  const tw2 = [[67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2]];
  const cv1 = [[66, 4], [64, 4], [62, 4], [61, 4], [59, 4], [57, 4], [59, 4], [61, 4]];
  const cv2 = [[62, 2], [61, 2], [59, 2], [57, 2], [55, 2], [54, 2], [55, 2], [52, 2], [50, 2], [54, 2], [57, 2], [55, 2], [54, 2], [50, 2], [54, 2], [52, 2]];
  const cv3 = [[50, 1], [54, 1], [57, 1], [55, 1], [54, 1], [50, 1], [54, 1], [52, 1], [50, 1], [47, 1], [50, 1], [57, 1], [55, 1], [59, 1], [57, 1], [55, 1], [54, 1], [50, 1], [52, 1], [61, 1], [62, 1], [66, 1], [69, 1], [57, 1], [59, 1], [55, 1], [57, 1], [54, 1], [50, 1], [62, 1], [62, 1.5], [61, 0.5]];
  const gr = [[67, 1], [64, 0.5], [62, 0.5], [60, 0.5], [62, 0.5], [64, 1], [67, 1], [64, 0.5], [62, 0.5], [60, 0.5], [62, 0.5], [64, 0.5], [62, 0.5], [64, 0.5], [67, 0.5], [64, 0.5], [67, 0.5], [69, 1], [64, 0.5], [69, 0.5], [67, 0.5], [64, 0.5], [62, 0.5], [60, 2.5]];
  const tA = [[59, 0.25], [57, 0.25], [56, 0.25], [57, 0.25], [60, 0.5], [0, 0.5], [62, 0.25], [60, 0.25], [59, 0.25], [60, 0.25], [64, 0.5], [0, 0.5], [65, 0.25], [64, 0.25], [63, 0.25], [64, 0.25], [71, 0.25], [69, 0.25], [68, 0.25], [69, 0.25], [71, 0.25], [69, 0.25], [68, 0.25], [69, 0.25], [72, 1]];
  const tB = [[69, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [64, 1]];
  return {
    ode: [...odeA, ...odeEnd1, ...odeA, ...odeEnd2, ...odeB, ...odeA, ...odeEnd2],
    twinkle: [...tw1, ...tw2, ...tw2, ...tw1],
    canon: [...cv1, ...cv2, ...cv3, ...cv1],
    grieg: [...gr, ...gr.map(([n, b]) => [n ? n + 12 : 0, b]), ...gr],
    turkish: [...tA, ...tB, ...tA, [0, 1]],
  };
})();
export const TRACKS = {
  morning: { name: 'Buổi sáng trên đảo', bpm: 104, root: 60, scale: MAJ, prog: [0, 4, 5, 3], lead: 'marimba', comp: 'uke', beat: 'shaker', bass: 'pop' },
  farm: { name: 'Nông trại vui vẻ', bpm: 116, root: 67, scale: MAJ, prog: [0, 3, 0, 4], lead: 'whistle', comp: 'strum', beat: 'country', bass: 'walk' },
  beach: { name: 'Gió biển', bpm: 94, root: 65, scale: MAJ, prog: [0, 5, 1, 4], lead: 'steel', comp: 'uke', beat: 'conga', bass: 'reggae' },
  sunset: { name: 'Chiều hoàng hôn', bpm: 84, root: 62, scale: MAJ, prog: [0, 5, 3, 4], lead: 'bell', comp: 'pad', beat: 'soft', bass: 'long' },
  night: { name: 'Đêm đầy sao', bpm: 68, root: 57, scale: MIN, prog: [0, 5, 2, 6], lead: 'musicbox', comp: 'pad', beat: 'none', bass: 'long' },
  rain: { name: 'Ngày mưa', bpm: 76, root: 64, scale: MIN, prog: [0, 3, 6, 2], lead: 'piano', comp: 'arp', beat: 'none', bass: 'long' },
  xmas: { name: 'Jingle Bells (Giáng sinh)', bpm: 132, root: 60, scale: MAJ, prog: [0, 0, 0, 0, 3, 0, 1, 4, 0, 0, 0, 0, 3, 0, 4, 0], lead: 'bell', comp: 'strum', beat: 'shaker', bass: 'pop', song: JINGLE },
  teacher: { name: 'Tri ân thầy cô (20/11)', bpm: 78, root: 62, scale: MAJ, prog: [0, 5, 3, 4], lead: 'musicbox', comp: 'arp', beat: 'soft', bass: 'long' },
  // nhạc cổ điển / dân gian đã hết bản quyền (phạm vi công cộng) – giai điệu chép lại, IT Island tự phối & chơi bằng WebAudio
  ode: { name: 'Hoan ca – Beethoven (1824)', classic: true, bpm: 100, root: 60, scale: MAJ, prog: [0, 4, 0, 4, 0, 4, 0, 0, 4, 0, 4, 4, 0, 4, 0, 0], lead: 'bell', comp: 'uke', beat: 'soft', bass: 'pop', song: PD.ode },
  twinkle: { name: 'Ngôi sao lấp lánh – dân ca Pháp', classic: true, bpm: 96, root: 60, scale: MAJ, prog: [0, 3, 3, 4, 0, 4, 0, 4, 0, 3, 3, 4], lead: 'musicbox', comp: 'arp', beat: 'none', bass: 'long', song: PD.twinkle },
  canon: { name: 'Canon cung Rê – Pachelbel', classic: true, bpm: 132, root: 62, scale: MAJ, prog: [0, 4, 5, 2, 3, 0, 3, 4], lead: 'piano', comp: 'arp', beat: 'none', bass: 'long', song: PD.canon },
  grieg: { name: 'Buổi sáng – phỏng theo Grieg (1875)', classic: true, bpm: 92, root: 60, scale: MAJ, prog: [0, 0, 3, 0], lead: 'whistle', comp: 'pad', beat: 'none', bass: 'long', song: PD.grieg },
  turkish: { name: 'Hành khúc Thổ Nhĩ Kỳ – Mozart', classic: true, bpm: 112, root: 57, scale: MIN, prog: [0], lead: 'piano', comp: 'none', beat: 'none', bass: 'none', song: PD.turkish },
  festival: { name: 'Lễ hội sân khấu', bpm: 122, root: 62, scale: MAJ, prog: [0, 4, 5, 3], lead: 'synth', comp: 'stab', beat: 'dance', bass: 'octave' },
};
// tạo giai điệu: 4 câu nhạc (A, A', B, C) mỗi câu 1 ô nhịp 16 nốt móc kép, hợp với hợp âm của ô nhịp đó
function composeMelody(T, key) {
  const rnd = prng(key), sc = T.scale, rhythms = [[1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0], [1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0], [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0], [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0]];
  const slow = T.bpm < 80;
  const phrase = (deg, start) => {
    const r = rhythms[Math.floor(rnd() * rhythms.length)], out = []; let d = start;
    for (let i = 0; i < 16; i++) {
      if (!r[i] || (slow && i % 2)) { out.push(null); continue; }
      const strong = i % 4 === 0;
      if (strong) { const ct = [0, 2, 4][Math.floor(rnd() * 3)] + deg; d = Math.abs(ct - d) > 4 ? ct + (ct > d ? -7 : 7) * (Math.abs(ct - d) > 6 ? 1 : 0) : ct; }
      else d += [-1, 1, -1, 1, 2, -2][Math.floor(rnd() * 6)];
      d = clamp(d, -2, 11); out.push(d);
    }
    return out;
  };
  const P = T.prog.map((deg, i) => phrase(deg, deg + 2 + (i % 2) * 2));
  const v = P.map((p) => p.map((n, i) => (n !== null && i > 8 && rnd() < 0.35 ? n + (rnd() < 0.5 ? 1 : -1) : n)));
  return [P, v, P.map((p, i) => (i === 3 ? p.map((n, k) => (k >= 12 ? null : n)) : p))];
}
const degToMidi = (T, d, oct = 0) => { const n = ((d % 7) + 7) % 7, o = Math.floor(d / 7); return T.root + T.scale[n] + 12 * (o + oct); };

export function createAudio(store) {
  const cfg = Object.assign({ on: true, music: 0.45, sfx: 0.8, amb: 0.6, track: 'auto' }, store.get('thl.ic3.audio', {}));
  if (store.get('thl.ic3.mute', false) && cfg.on) cfg.on = false;
  const save = () => store.set('thl.ic3.audio', cfg);
  let ctx = null, master, musicBus, sfxBus, ambBus, verb, noiseBuf;
  const listener = { x: 0, z: 0, yaw: 0 };

  function init() {
    if (ctx) return true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    master = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); sfxBus = ctx.createGain(); ambBus = ctx.createGain();
    for (const b of [musicBus, sfxBus, ambBus]) b.connect(master);
    // vang (reverb) nhân tạo
    verb = ctx.createConvolver(); const L = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
    verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.28; verb.connect(vg); vg.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    applyVol(); startAmbient();
    return true;
  }
  function applyVol() { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(cfg.on ? 1 : 0, t, 0.1); musicBus.gain.setTargetAtTime(cfg.music * musicDuck, t, 0.4); sfxBus.gain.setTargetAtTime(cfg.sfx, t, 0.1); ambBus.gain.setTargetAtTime(cfg.amb, t, 0.3); }
  let musicDuck = 1;
  const unlock = () => { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);

  // ---------- khối tổng hợp âm ----------
  function env(g, t, a, peak, d, sustain = 0.0001, rel = 0) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + d); if (rel) g.gain.exponentialRampToValueAtTime(0.0001, t + a + d + rel); }
  function osc(type, f, t, dur, out, vol, a = 0.005, d) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, a, vol, d ?? dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + (d ?? dur) + 0.05); return o; }
  function noise(t, dur, out, vol, ftype = 'highpass', f = 6000, q = 0.7, a = 0.002) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = ftype; fl.frequency.value = f; fl.Q.value = q; env(g, t, a, vol, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); return { s, fl, g }; }
  const send = (node, amt) => { const g = ctx.createGain(); g.gain.value = amt; node.connect(g); g.connect(verb); };
  // nhạc cụ
  const INST = {
    marimba(f, t, out, v) { osc('sine', f, t, 0.5, out, v * 0.9, 0.003, 0.45); osc('sine', f * 4, t, 0.06, out, v * 0.25, 0.002, 0.06); },
    steel(f, t, out, v) { osc('sine', f, t, 0.7, out, v * 0.7, 0.004, 0.7); osc('sine', f * 2.01, t, 0.4, out, v * 0.3, 0.004, 0.35); osc('triangle', f * 3, t, 0.15, out, v * 0.12, 0.003, 0.12); },
    bell(f, t, out, v) { osc('sine', f, t, 1.4, out, v * 0.6, 0.003, 1.4); osc('sine', f * 2.76, t, 0.5, out, v * 0.2, 0.002, 0.5); },
    musicbox(f, t, out, v) { osc('sine', f * 2, t, 1.1, out, v * 0.5, 0.002, 1.0); osc('sine', f * 6, t, 0.2, out, v * 0.08, 0.002, 0.2); },
    piano(f, t, out, v) { osc('triangle', f, t, 1.2, out, v * 0.55, 0.004, 1.2); osc('sine', f * 2, t, 0.6, out, v * 0.2, 0.004, 0.5); },
    whistle(f, t, out, v, dur = 0.25) { const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 2, t); lfo.frequency.value = 5.5; lg.gain.value = f * 0.012; lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.04); g.gain.setValueAtTime(v * 0.35, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08); o.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1); },
    synth(f, t, out, v) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(3000, t); fl.frequency.exponentialRampToValueAtTime(600, t + 0.3); fl.connect(out); osc('sawtooth', f, t, 0.3, fl, v * 0.28, 0.005, 0.3); osc('square', f * 1.005, t, 0.3, fl, v * 0.15, 0.005, 0.3); },
    pluck(f, t, out, v) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * 6, t); fl.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25); fl.connect(out); osc('triangle', f, t, 0.45, fl, v * 0.5, 0.002, 0.45); osc('square', f, t, 0.12, fl, v * 0.12, 0.002, 0.12); },
    pad(fs, t, dur, out, v) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; fl.connect(out); for (const f of fs) for (const dt of [-4, 4]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.05, t + dur * 0.3); g.gain.setValueAtTime(v * 0.05, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3); o.connect(g); g.connect(fl); o.start(t); o.stop(t + dur + 0.4); } },
    bass(f, t, dur, out, v) { osc('sine', f, t, dur, out, v * 0.7, 0.01, dur); osc('triangle', f, t, dur * 0.6, out, v * 0.25, 0.01, dur * 0.6); },
    kick(t, out, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15); env(g, t, 0.002, v * 0.9, 0.25); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3); },
    hat(t, out, v) { noise(t, 0.05, out, v * 0.18, 'highpass', 8000); },
    shaker(t, out, v) { noise(t, 0.07, out, v * 0.12, 'bandpass', 6000, 1.2, 0.015); },
    snare(t, out, v) { noise(t, 0.16, out, v * 0.35, 'bandpass', 1800, 0.8); osc('triangle', 190, t, 0.08, out, v * 0.25, 0.002, 0.08); },
    conga(f, t, out, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04); env(g, t, 0.002, v * 0.5, 0.22); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3); },
  };

  // ---------- trình phát nhạc ----------
  const M = { cur: null, T: null, mel: null, out: null, step: 0, next: 0, timer: null, want: 'morning' };
  function startTrack(id) {
    if (!init()) return;
    const T = TRACKS[id]; if (!T || (M.cur === id && M.out)) return;
    const old = M.out; if (old) { old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.6); setTimeout(() => old.disconnect(), 3000); }
    const out = ctx.createGain(); out.gain.value = 0.0001; out.gain.setTargetAtTime(0.9, ctx.currentTime + 0.3, 0.8); out.connect(musicBus); send(out, 0.35);
    Object.assign(M, { cur: id, T, out, mel: composeMelody(T, id), song: T.song ? T.song.flatMap(([n, b]) => [n, ...Array(Math.round(b * 4) - 1).fill(null)]) : null, step: 0, next: ctx.currentTime + 0.4 });
    M.since = ctx.currentTime; M.dur = (M.song ? M.song.length : 16 * T.prog.length * 4) * (60 / T.bpm / 4);
    if (!M.timer) M.timer = setInterval(schedule, 40);
  }
  function stopMusic() { if (M.out) { const o = M.out; o.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); setTimeout(() => o.disconnect(), 2000); } M.out = null; M.cur = null; }
  function schedule() {
    if (!ctx || !M.out || !cfg.on || !cfg.music) return;
    const T = M.T, s16 = 60 / T.bpm / 4, out = M.out;
    while (M.next < ctx.currentTime + 0.25) {
      const t = M.next, st = M.step, bar = Math.floor(st / 16), i = st % 16, ci = bar % T.prog.length, deg = T.prog[ci];
      const loop = Math.floor(bar / 4) % 4, chord = [0, 2, 4].map((k) => degToMidi(T, deg + k, 0));
      // giai điệu (tắt ở vòng thứ 4 để có đoạn nghỉ)
      if (M.song) { const n = M.song[st % M.song.length]; if (n) INST[T.lead](midiHz(n + 12), t, out, 0.55); } // bài hát có sẵn (Jingle Bells)
      else if (loop !== 3) { const ph = M.mel[[0, 1, 2][loop] ?? 0][ci][i]; if (ph !== null && ph !== undefined) { const f = midiHz(degToMidi(T, ph, 0) + 12); T.lead === 'whistle' ? INST.whistle(f / 2, t, out, 0.55, s16 * 1.8) : INST[T.lead](f, t, out, 0.5); } }
      // đệm
      if (T.comp === 'pad' && i === 0) INST.pad(chord.map(midiHz), t, s16 * 16, out, 1);
      if (T.comp === 'uke' && [0, 3, 6, 8, 11, 14].includes(i)) INST.pluck(midiHz(chord[[0, 1, 2, 1, 2, 0][[0, 3, 6, 8, 11, 14].indexOf(i)]] + (i > 7 ? 12 : 0)), t, out, 0.32);
      if (T.comp === 'strum' && [2, 6, 10, 14].includes(i)) chord.forEach((m, k) => INST.pluck(midiHz(m), t + k * 0.012, out, 0.22));
      if (T.comp === 'arp' && i % 2 === 0) INST.piano(midiHz(chord[(i / 2) % 3] + (i >= 8 ? 12 : 0)), t, out, 0.22);
      if (T.comp === 'stab' && [2, 6, 10, 14].includes(i)) chord.forEach((m) => INST.synth(midiHz(m), t, out, 0.22));
      // bass
      const r = midiHz(degToMidi(T, deg, -2));
      if (T.bass === 'pop' && (i === 0 || i === 8)) INST.bass(r, t, s16 * 6, out, 0.6);
      if (T.bass === 'walk' && i % 4 === 0) INST.bass(midiHz(degToMidi(T, deg + [0, 2, 4, 2][i / 4], -2)), t, s16 * 3, out, 0.6);
      if (T.bass === 'reggae' && (i === 0 || i === 6 || i === 10)) INST.bass(i === 6 ? r * 1.5 : r, t, s16 * 3, out, 0.55);
      if (T.bass === 'long' && i === 0) INST.bass(r, t, s16 * 15, out, 0.4);
      if (T.bass === 'octave' && i % 2 === 0) INST.bass(i % 4 ? r * 2 : r, t, s16 * 1.5, out, 0.5);
      // trống
      if (T.beat === 'shaker') { if (i % 2 === 0) INST.shaker(t, out, i % 4 ? 0.6 : 1); if (i === 4 || i === 12) INST.conga(200, t, out, 0.35); }
      if (T.beat === 'country') { if (i === 0 || i === 8) INST.kick(t, out, 0.5); if (i === 4 || i === 12) INST.snare(t, out, 0.5); if (i % 2 === 0) INST.hat(t, out, 0.6); }
      if (T.beat === 'conga') { if ([0, 3, 6, 10, 12].includes(i)) INST.conga([0, 6].includes(i) ? 180 : 260, t, out, 0.5); if (i % 4 === 2) INST.shaker(t, out, 0.7); }
      if (T.beat === 'soft' && i % 8 === 4) INST.shaker(t, out, 0.5);
      if (T.beat === 'dance') { if (i % 4 === 0) INST.kick(t, out, 0.8); if (i % 4 === 2) INST.hat(t, out, 1); if (i === 4 || i === 12) INST.snare(t, out, 0.6); }
      M.step++; M.next += s16;
      if (!M.song && M.step % (16 * T.prog.length * 4) === 0) M.mel = composeMelody(T, M.cur + ':' + M.step); // hết 4 vòng: soạn giai điệu mới
    }
  }

  // ---------- âm thanh môi trường ----------
  const A = {};
  function loopNoise(ftype, f, q = 0.7) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = ftype; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ambBus); s.start(); return { s, fl, g }; }
  function startAmbient() {
    A.waves = loopNoise('lowpass', 450); A.wind = loopNoise('bandpass', 380, 0.5); A.rain = loopNoise('highpass', 1400); A.fount = loopNoise('bandpass', 2400, 0.6); A.fire = loopNoise('bandpass', 900, 1.5);
    // tiếng sóng lên xuống
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 180; lfo.connect(lg); lg.connect(A.waves.fl.frequency); lfo.start();
    A.engine = (() => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; fl.type = 'lowpass'; fl.frequency.value = 500; g.gain.value = 0; o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(sfxBus); o.start(); o2.start(); return { o, o2, fl, g }; })();
    A.jet = loopNoise('bandpass', 700, 0.8); A.jet.g.disconnect(); A.jet.g.connect(sfxBus);
    A.roll = loopNoise('bandpass', 1800, 2); A.roll.g.disconnect(); A.roll.g.connect(sfxBus);
  }
  const lvl = (node, v, tc = 0.4) => node && node.g.gain.setTargetAtTime(v, ctx.currentTime, tc);
  let birdT = 3, crickT = 0, stepT = 0, animalT = 4, fireT = 0;
  function chirp(pan = 0, v = 0.08) { const t = ctx.currentTime, p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(ambBus); const n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 2200; for (let k = 0; k < n; k++) { const o = ctx.createOscillator(), g = ctx.createGain(), tt = t + k * (0.09 + Math.random() * 0.05); o.frequency.setValueAtTime(base * (1 + Math.random() * 0.3), tt); o.frequency.exponentialRampToValueAtTime(base * (0.7 + Math.random() * 0.6), tt + 0.07); env(g, tt, 0.005, v, 0.07); o.connect(g); g.connect(p); o.start(tt); o.stop(tt + 0.1); } }
  function cricket(v = 0.04) { const t = ctx.currentTime, f = 4200 + Math.random() * 600; for (let k = 0; k < 6; k++) { const tt = t + k * 0.045; osc('sine', f, tt, 0.025, ambBus, v, 0.003, 0.025); } }

  // ---------- âm thanh có vị trí (to/nhỏ, trái/phải theo vị trí trên đảo) ----------
  function spatial(pos, maxD = 30) {
    if (!pos) return { out: sfxBus, gain: 1 };
    const dx = pos.x - listener.x, dz = pos.z - listener.z, d = Math.hypot(dx, dz); if (d > maxD) return null;
    const p = ctx.createStereoPanner(), g = ctx.createGain(); const rx = Math.cos(listener.yaw) * dx - Math.sin(listener.yaw) * dz;
    p.pan.value = clamp(rx / 14, -0.8, 0.8); g.gain.value = Math.pow(1 - d / maxD, 1.6); g.connect(p); p.connect(sfxBus); return { out: g, gain: 1 };
  }

  // ---------- tiếng con vật ----------
  const ANIMAL = {
    // ----- thú cưng -----
    bark(out, t, k = 1) { for (let n = 0; n < 2; n++) { const tt = t + n * 0.22, o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420 * k, tt); o.frequency.exponentialRampToValueAtTime(230 * k, tt + 0.11); fl.type = 'bandpass'; fl.frequency.value = 900 * k; fl.Q.value = 1.4; env(g, tt, 0.006, 0.35, 0.12); o.connect(fl); fl.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.16); noise(tt, 0.06, out, 0.12, 'bandpass', 1400 * k, 1.2); } },
    yip(out, t) { ANIMAL.bark(out, t, 1.7); },
    howl(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(560, t + 0.5); o.frequency.linearRampToValueAtTime(520, t + 1.3); o.frequency.linearRampToValueAtTime(380, t + 1.8);
      v.frequency.value = 5.5; vg.gain.value = 9; v.connect(vg); vg.connect(o.frequency); fl.type = 'lowpass'; fl.frequency.value = 1600; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.25); g.gain.setValueAtTime(0.22, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9); o.connect(fl); fl.connect(g); g.connect(out); g.connect(verb); o.start(t); v.start(t); o.stop(t + 2); v.stop(t + 2); },
    meow(out, t) { const o = ctx.createOscillator(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(780, t + 0.18); o.frequency.linearRampToValueAtTime(560, t + 0.55);
      f1.type = 'bandpass'; f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1600, t + 0.2); f1.frequency.linearRampToValueAtTime(900, t + 0.55); f1.Q.value = 3; f2.type = 'lowpass'; f2.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.06); g.gain.setValueAtTime(0.28, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62); o.connect(f1); f1.connect(f2); f2.connect(g); g.connect(out); o.start(t); o.stop(t + 0.65); },
    purr(out, t) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), am = ctx.createOscillator(), ag = ctx.createGain(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = 'lowpass'; fl.frequency.value = 260; am.frequency.value = 24; ag.gain.value = 0.5; g.gain.value = 0.5;
      am.connect(ag); ag.connect(g.gain); const e = ctx.createGain(); env(e, t, 0.15, 0.6, 1.4); s.connect(fl); fl.connect(g); g.connect(e); e.connect(out); s.start(t); am.start(t); s.stop(t + 1.6); am.stop(t + 1.6); },
    hoot(out, t) { for (const [d, f] of [[0, 420], [0.38, 380], [0.62, 380]]) { const tt = t + d, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, tt); o.frequency.linearRampToValueAtTime(f * 0.92, tt + 0.22); env(g, tt, 0.04, 0.3, 0.22); o.connect(g); g.connect(out); g.connect(verb); o.start(tt); o.stop(tt + 0.3); } },
    neigh(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.9); o.frequency.exponentialRampToValueAtTime(300, t + 1.2);
      v.frequency.value = 14; vg.gain.value = 60; v.connect(vg); vg.connect(o.frequency); fl.type = 'bandpass'; fl.frequency.value = 1300; fl.Q.value = 1.2; env(g, t, 0.05, 0.25, 1.15); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 1.25); v.stop(t + 1.25); },
    hum(out, t) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(360, t + 0.3); o.frequency.linearRampToValueAtTime(310, t + 0.7); fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 4; env(g, t, 0.08, 0.2, 0.7); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + 0.8); },
    bleat(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(700, t + 0.35); v.frequency.value = 22; vg.gain.value = 40; v.connect(vg); vg.connect(o.frequency); fl.type = 'bandpass'; fl.frequency.value = 1500; fl.Q.value = 2; env(g, t, 0.03, 0.18, 0.4); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 0.45); v.stop(t + 0.45); },
    bloop(out, t) { for (let n = 0; n < 2; n++) { const tt = t + n * 0.16, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(260 + n * 140, tt); o.frequency.exponentialRampToValueAtTime(760 + n * 200, tt + 0.1); env(g, tt, 0.005, 0.35, 0.14); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.16); } },
    beep(out, t) { [880, 1320, 990].forEach((f, n) => osc('square', f, t + n * 0.1, 0.07, out, 0.09, 0.003, 0.07)); },
    whoo(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(300, t); o.frequency.linearRampToValueAtTime(520, t + 0.6); o.frequency.linearRampToValueAtTime(260, t + 1.3); v.frequency.value = 6; vg.gain.value = 18; v.connect(vg); vg.connect(o.frequency); env(g, t, 0.2, 0.2, 1.1); o.connect(g); g.connect(out); g.connect(verb); o.start(t); v.start(t); o.stop(t + 1.4); v.stop(t + 1.4); noise(t, 0.9, out, 0.04, 'bandpass', 900, 0.8, 0.2); },
    growl(out, t) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(140, t + 0.3); o.frequency.linearRampToValueAtTime(80, t + 0.8); fl.type = 'lowpass'; fl.frequency.value = 700; env(g, t, 0.05, 0.35, 0.8); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + 0.9); noise(t, 0.8, out, 0.15, 'lowpass', 500, 0.7, 0.05); },
    tweet(out, t) { for (let n = 0; n < 4; n++) { const tt = t + n * 0.09, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2400 + n * 300, tt); o.frequency.exponentialRampToValueAtTime(3600, tt + 0.05); env(g, tt, 0.004, 0.12, 0.06); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.08); } },
    chime(out, t) { [1046, 1318, 1568].forEach((f, n) => osc('sine', f, t + n * 0.08, 0.6, out, 0.12, 0.005, 0.6)); },
    munch(out, t) { for (let n = 0; n < 4; n++) noise(t + n * 0.14, 0.05, out, 0.18, 'bandpass', 1800 + Math.random() * 800, 2); },
    chicken(out, t) { for (let k = 0; k < 3; k++) { const tt = t + k * 0.13; const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520 + k * 40, tt); o.frequency.linearRampToValueAtTime(760, tt + 0.05); o.frequency.linearRampToValueAtTime(480, tt + 0.1); fl.type = 'bandpass'; fl.frequency.value = 1400; fl.Q.value = 2; env(g, tt, 0.008, 0.35, 0.1); o.connect(fl); fl.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.13); } },
    cow(out, t) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(105, t); o.frequency.linearRampToValueAtTime(125, t + 0.4); o.frequency.linearRampToValueAtTime(92, t + 1.3); fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(250, t); fl.frequency.linearRampToValueAtTime(900, t + 0.45); fl.frequency.linearRampToValueAtTime(350, t + 1.3); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.15); g.gain.setValueAtTime(0.5, t + 1.0); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + 1.5); },
    pig(out, t) { for (let k = 0; k < 2; k++) { const tt = t + k * 0.22; const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(170, tt); o.frequency.linearRampToValueAtTime(240, tt + 0.06); o.frequency.linearRampToValueAtTime(150, tt + 0.15); fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 3; env(g, tt, 0.01, 0.5, 0.15); o.connect(fl); fl.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.2); noise(tt, 0.12, out, 0.08, 'bandpass', 500, 2); } },
    sheep(out, t) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(300, t + 0.8); fl.type = 'bandpass'; fl.frequency.value = 1000; fl.Q.value = 1.5; am.frequency.value = 9; ag.gain.value = 0.25; am.connect(ag); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.06); g.gain.setValueAtTime(0.3, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85); ag.connect(g.gain); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); am.start(t); o.stop(t + 0.9); am.stop(t + 0.9); },
    rabbit(out, t) { for (let k = 0; k < 2; k++) osc('sine', 1900 + k * 300, t + k * 0.09, 0.05, out, 0.18, 0.003, 0.05); },
    duck(out, t) { for (let k = 0; k < 2; k++) { const tt = t + k * 0.18; const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(380, tt); o.frequency.linearRampToValueAtTime(300, tt + 0.13); fl.type = 'bandpass'; fl.frequency.value = 1300; fl.Q.value = 5; env(g, tt, 0.005, 0.45, 0.13); o.connect(fl); fl.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.16); } },
  };

  // ---------- hiệu ứng tương tác ----------
  const notes = (out, t, ms, type = 'triangle', gap = 0.08, v = 0.25, dur = 0.14) => ms.forEach((m, k) => osc(type, midiHz(m), t + k * gap, dur, out, v, 0.004, dur));
  const FX = {
    click: (o, t) => osc('sine', 1200, t, 0.04, o, 0.12, 0.002, 0.04),
    open: (o, t) => notes(o, t, [72, 79], 'sine', 0.06, 0.15, 0.12), close: (o, t) => notes(o, t, [79, 72], 'sine', 0.06, 0.12, 0.1),
    pop: (o, t) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.frequency.setValueAtTime(500, t); x.frequency.exponentialRampToValueAtTime(1500, t + 0.06); env(g, t, 0.003, 0.3, 0.08); x.connect(g); g.connect(o); x.start(t); x.stop(t + 0.1); },
    step: (o, t, v = 1) => noise(t, 0.05, o, 0.05 * v, 'bandpass', 900 + Math.random() * 500, 1.5),
    stepSand: (o, t) => noise(t, 0.09, o, 0.06, 'highpass', 2500, 0.5, 0.01),
    stepRoad: (o, t) => noise(t, 0.035, o, 0.06, 'bandpass', 2200, 2),
    jump: (o, t) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.type = 'square'; x.frequency.setValueAtTime(300, t); x.frequency.exponentialRampToValueAtTime(700, t + 0.12); env(g, t, 0.005, 0.08, 0.13); x.connect(g); g.connect(o); x.start(t); x.stop(t + 0.15); },
    land: (o, t) => noise(t, 0.12, o, 0.12, 'lowpass', 500),
    flap: (o, t) => noise(t, 0.2, o, 0.15, 'bandpass', 600, 0.8, 0.05),
    hi5: (o, t) => { noise(t, 0.08, o, 0.5, 'bandpass', 2000, 1); noise(t + 0.01, 0.06, o, 0.3, 'highpass', 4000); notes(o, t + 0.08, [84, 88, 91, 96], 'sine', 0.05, 0.15, 0.25); },
    gift: (o, t) => notes(o, t, [72, 76, 79, 84, 88], 'triangle', 0.07, 0.2, 0.2),
    harvest: (o, t) => notes(o, t, [67, 72, 76, 79, 84], 'triangle', 0.06, 0.2, 0.15),
    plant: (o, t) => { noise(t, 0.12, o, 0.15, 'lowpass', 600); notes(o, t + 0.1, [76, 79], 'sine', 0.07, 0.15, 0.12); },
    water: (o, t) => { for (let k = 0; k < 6; k++) noise(t + k * 0.04, 0.06, o, 0.12, 'bandpass', 2500 + Math.random() * 1500, 4); },
    splash: (o, t) => { noise(t, 0.4, o, 0.35, 'lowpass', 1800, 0.7, 0.01); for (let k = 0; k < 5; k++) osc('sine', 900 + Math.random() * 900, t + 0.05 + k * 0.05, 0.04, o, 0.06, 0.002, 0.04); },
    bite: (o, t) => { osc('sine', 1400, t, 0.05, o, 0.2, 0.002, 0.05); osc('sine', 1400, t + 0.12, 0.05, o, 0.2, 0.002, 0.05); },
    reel: (o, t) => { for (let k = 0; k < 10; k++) noise(t + k * 0.035, 0.015, o, 0.15, 'bandpass', 3500, 6); },
    coin: (o, t) => notes(o, t, [88, 95], 'square', 0.07, 0.08, 0.18),
    unlock: (o, t) => notes(o, t, [72, 76, 79, 84, 79, 84, 88], 'triangle', 0.08, 0.2, 0.2),
    kick: (o, t) => { noise(t, 0.08, o, 0.4, 'lowpass', 900); osc('sine', 120, t, 0.08, o, 0.3, 0.002, 0.08); },
    goal: (o, t) => { notes(o, t, [72, 76, 79, 84, 84, 88, 91, 96], 'square', 0.07, 0.1, 0.16); noise(t, 1.2, o, 0.12, 'bandpass', 1500, 0.4, 0.2); },
    creak: (o, t) => { const x = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); x.type = 'sawtooth'; x.frequency.setValueAtTime(90, t); x.frequency.linearRampToValueAtTime(130, t + 0.3); fl.type = 'bandpass'; fl.frequency.value = 1200; fl.Q.value = 8; env(g, t, 0.05, 0.05, 0.3); x.connect(fl); fl.connect(g); g.connect(o); x.start(t); x.stop(t + 0.4); },
    whee: (o, t) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.frequency.setValueAtTime(900, t); x.frequency.exponentialRampToValueAtTime(300, t + 1.0); env(g, t, 0.02, 0.12, 1.0); x.connect(g); g.connect(o); x.start(t); x.stop(t + 1.1); },
    thunder: (o, t) => { const n = noise(t, 3.5, o, 0.7, 'lowpass', 300, 0.5, 0.05); n.fl.frequency.setValueAtTime(800, t); n.fl.frequency.exponentialRampToValueAtTime(120, t + 3); },
    seat: (o, t) => noise(t, 0.1, o, 0.12, 'lowpass', 700),
    swish: (o, t) => { const n = noise(t, 0.35, o, 0.3, 'bandpass', 3000, 0.6, 0.03); n.fl.frequency.setValueAtTime(5000, t); n.fl.frequency.exponentialRampToValueAtTime(1500, t + 0.3); notes(o, t + 0.25, [79, 84, 91], 'triangle', 0.06, 0.12, 0.2); },
    rim: (o, t) => { osc('triangle', 420, t, 0.25, o, 0.25, 0.002, 0.25); osc('sine', 1130, t, 0.18, o, 0.12, 0.002, 0.18); },
    shutter: (o, t) => { noise(t, 0.05, o, 0.35, 'highpass', 2500); noise(t + 0.08, 0.06, o, 0.3, 'highpass', 1800); },
    whoosh: (o, t) => { const n = noise(t, 1.0, o, 0.12, 'bandpass', 900, 0.9, 0.05); n.fl.frequency.setValueAtTime(600, t); n.fl.frequency.exponentialRampToValueAtTime(3500, t + 0.9); },
    boom: (o, t) => { osc('sine', 80, t, 0.9, o, 0.6, 0.005, 0.9); noise(t, 1.2, o, 0.45, 'lowpass', 900, 0.7, 0.005); for (let k = 0; k < 10; k++) noise(t + 0.25 + Math.random() * 0.9, 0.05, o, 0.12, 'highpass', 3000); },
    star: (o, t) => notes(o, t, [76, 83, 88, 95], 'triangle', 0.08, 0.1, 0.25),
    boot: (o, t) => notes(o, t, [64, 71, 76, 83], 'sine', 0.12, 0.15, 0.4),
    gameUnlock: (o, t) => notes(o, t, [72, 76, 79, 84, 88, 91, 96], 'square', 0.07, 0.08, 0.15),
    shell: (o, t) => notes(o, t, [91, 96, 100], 'sine', 0.05, 0.12, 0.2),
    // biểu cảm
    wave: (o, t) => notes(o, t, [79, 84], 'sine', 0.09, 0.14, 0.2),
    dance: (o, t) => { INST.kick(t, o, 0.5); INST.hat(t + 0.12, o, 1); INST.kick(t + 0.25, o, 0.5); INST.snare(t + 0.37, o, 0.5); },
    clap: (o, t) => { for (let k = 0; k < 4; k++) noise(t + k * 0.16, 0.06, o, 0.35, 'bandpass', 1500, 1.2); },
    heart: (o, t) => notes(o, t, [84, 88, 91], 'sine', 0.06, 0.15, 0.3),
    cheer: (o, t) => notes(o, t, [72, 76, 79, 84], 'square', 0.08, 0.08, 0.15),
    sad: (o, t) => notes(o, t, [76, 72, 69], 'triangle', 0.16, 0.12, 0.25),
    highfive: (o, t) => FX.hi5(o, t),
    join: (o, t) => notes(o, t, [79, 86], 'sine', 0.1, 0.08, 0.25),
  };

  let lastSfx = {};
  const api = {
    get cfg() { return cfg; },
    set(k, v) { cfg[k] = v; save(); applyVol(); if (k === 'track' || k === 'music') { M.cur = null; } if (!cfg.on && ctx) stopMusic(); },
    unlock,
    tracks: TRACKS,
    get playing() { return M.cur; },
    sfx(name, pos, maxD) {
      if (!cfg.on || !init()) return; const f = FX[name]; if (!f) return;
      const now = performance.now(); if (now - (lastSfx[name] || 0) < 40) return; lastSfx[name] = now;
      const sp = spatial(pos, maxD || 28); if (!sp) return; f(sp.out, ctx.currentTime + 0.01);
    },
    animal(kind, pos) { if (!cfg.on || !init() || !ANIMAL[kind]) return; const sp = spatial(pos, 34); if (sp) ANIMAL[kind](sp.out, ctx.currentTime + 0.01); },
    note(midi, pos, inst = 'piano') { if (!cfg.on || !init()) return; const sp = spatial(pos, 40); if (sp) INST[inst](midiHz(midi), ctx.currentTime + 0.01, sp.out, 0.6); },
    tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.15) { if (!cfg.on || !init()) return; const t = ctx.currentTime; freqs.forEach((f, i) => osc(type, f, t + i * gap, dur, sfxBus, vol * 1.4, 0.01, dur)); },
    setListener(x, z, yaw) { listener.x = x; listener.z = z; listener.yaw = yaw; },
    // gọi mỗi khung hình: e = { want, rain, wind, shore, fount, fire, night, day, ride, mps, jet, step, ground, animals: [{kind,pos}], duck }
    update(dt, e) {
      if (!ctx || ctx.state !== 'running') return;
      musicDuck = e.duck ?? 1; musicBus.gain.setTargetAtTime(cfg.on ? cfg.music * musicDuck : 0, ctx.currentTime, 0.5);
      let want = cfg.track !== 'auto' ? cfg.track : e.want;
      // tự chọn: nghe nhạc khu vực ~3 phút thì xen 1 bài cổ điển (phát 2 lượt) rồi quay lại – chơi lâu không nhàm
      if (cfg.track === 'auto' && e.want !== 'festival') {
        if (M.inter && ctx.currentTime < M.interEnd) want = M.inter;
        else { M.inter = null; if (M.cur === want && M.since != null && ctx.currentTime - M.since > 180) { const C = Object.keys(TRACKS).filter((k) => TRACKS[k].classic && k !== M.last); M.inter = M.last = C[Math.floor(Math.random() * C.length)]; want = M.inter; M.interEnd = ctx.currentTime + 2 * TRACKS[want].song.reduce((a, x) => a + x[1], 0) * 60 / TRACKS[want].bpm + 2; } }
      }
      if (cfg.on && cfg.music > 0 && want !== M.cur) startTrack(want);
      lvl(A.waves, 0.05 + 0.3 * e.shore); lvl(A.wind, 0.015 + 0.08 * e.wind); lvl(A.rain, 0.25 * e.rain, 1); lvl(A.fount, 0.12 * e.fount); lvl(A.fire, 0.18 * e.fire);
      if (e.fire > 0.05) { fireT -= dt; if (fireT <= 0) { fireT = 0.05 + Math.random() * 0.3; noise(ctx.currentTime, 0.02, ambBus, 0.15 * e.fire, 'highpass', 3000); } }
      // xe & bay
      const R = e.ride, eg = A.engine;
      const GAS = ['vintage', 'gto', 'm6', 'mustang', 'mustang69', 'gt500', 'hyper', 'pcx', 'aerox', 'r12'], ELEC = ['tesla', 'blade'];
      if (ELEC.includes(R)) { eg.o.frequency.setTargetAtTime(180 + e.mps * 22, ctx.currentTime, 0.15); eg.o2.frequency.setTargetAtTime(90 + e.mps * 11, ctx.currentTime, 0.15); eg.g.gain.setTargetAtTime(e.mps > 0.5 ? 0.02 : 0.004, ctx.currentTime, 0.2); }
      else if (GAS.includes(R)) { const base = R === 'pcx' || R === 'aerox' ? 58 : R === 'r12' ? 48 : R === 'hyper' || R === 'gt500' ? 62 : 45; eg.o.frequency.setTargetAtTime(base + e.mps * 5, ctx.currentTime, 0.1); eg.o2.frequency.setTargetAtTime((base + e.mps * 5) * 0.5, ctx.currentTime, 0.1); eg.g.gain.setTargetAtTime(0.05 + Math.min(0.08, e.mps * 0.006), ctx.currentTime, 0.2); }
      else eg.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      if (R === 'ufo' || R === 'cloud') { eg.o.frequency.setTargetAtTime(220 + Math.sin(ctx.currentTime * 3) * 30, ctx.currentTime, 0.05); eg.g.gain.setTargetAtTime(R === 'ufo' ? 0.025 : 0, ctx.currentTime, 0.3); }
      lvl(A.roll, (R === 'skate' || R === 'scooter' || R === 'bike') ? Math.min(0.12, e.mps * 0.01) : 0, 0.1);
      lvl(A.jet, e.jet ? 0.25 : 0, 0.08);
      // bước chân
      if (!R && e.step > 0.5 && e.onGround) { stepT -= dt * e.step; if (stepT <= 0) { stepT = 0.34; FX[e.ground === 'sand' ? 'stepSand' : e.ground === 'road' ? 'stepRoad' : 'step'](sfxBus, ctx.currentTime); } }
      // chim, dế
      birdT -= dt; if (birdT <= 0) { birdT = 1.5 + Math.random() * 4; if (e.day > 0.5 && e.rain < 0.3) chirp((Math.random() - 0.5) * 1.6, 0.04 + Math.random() * 0.05); }
      if (e.night > 0.5 && e.rain < 0.3) { crickT -= dt; if (crickT <= 0) { crickT = 0.4 + Math.random() * 1.2; cricket(0.025); } }
      // con vật kêu khi em đứng gần
      animalT -= dt; if (animalT <= 0 && e.animals && e.animals.length) { animalT = 2.5 + Math.random() * 4; const a = e.animals[Math.floor(Math.random() * e.animals.length)]; api.animal(a.kind, a.pos); }
    },
  };
  return api;
}

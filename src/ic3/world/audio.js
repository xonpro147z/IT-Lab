// IT Island – âm thanh. Một AudioContext duy nhất cho cả đảo.
// nguồn → nhóm (bus) → [lọc khi vào nhà] → tổng → nén chống to → giới hạn cứng → loa
// Tắt tiếng, rời cửa sổ, hay mọi thanh về 0: tổng về 0 trong 20 ms rồi treo cả AudioContext, máy không phải tính gì nữa.
import { TRACKS, STING, composeMelody, degToMidi, midiHz, clamp } from './audio-music.js';
import { BUSES, readCfg, readClass, gains, director, admit, rpmOf, strideOf, soft } from './audio-mix.js';
import { createBank } from './audio-bank.js';
import { banFx, BAN_KIND, BAN_CAP } from './audio-ban.js';
export { TRACKS };

// o: { tier: 0 máy 2 GB, 1 yếu, 2 khá trở lên; ctx: OfflineAudioContext khi kết xuất bằng công cụ }
export function createAudio(store, o = {}) {
  const tier = o.tier ?? (globalThis.THL_TINY ? 0 : globalThis.THL_LOW ? 1 : 2), off = !!o.ctx, MAXV = [10, 18, 30][tier];
  const cfg = readCfg(store.get('thl.ic3.audio', {}), store.get('thl.ic3.mute', false));
  const save = () => { store.set('thl.ic3.audio', { ...cfg, sfx: cfg.ui }); store.set('thl.ic3.mute', false); };
  let cls = null, G = gains(cfg, cls), ctx = null, master, muffle, verb, room, noiseBuf, tap = null, away = false, first = true, gateT = 0, endT = 0, alive = 0, made = 0, onCap = null;
  const B = {}, solo = {}, listener = { x: 0, z: 0, yaw: 0 }, duck = { music: 1, until: 0, k: 1 };
  const bank = createBank(() => ctx, [9, 16, 40][tier]), ms = () => (off ? (ctx ? ctx.currentTime * 1000 : 0) : performance.now());

  function init() {
    if (ctx) return true;
    try { ctx = o.ctx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: tier ? 'interactive' : 'balanced' }); } catch { return false; }
    // đếm nguồn đang phát và biết lúc nào một hiệu ứng kêu xong để tháo dây
    for (const k of ['createOscillator', 'createBufferSource']) { const f = ctx[k].bind(ctx); ctx[k] = () => { const s = f(), st = s.start.bind(s), sp = s.stop.bind(s); s.start = (...a) => { alive++; made++; s.onended = () => { alive--; s.disconnect(); }; st(...a); }; s.stop = (t) => { if (t > endT) endT = t; sp(t); }; return s; }; }
    master = ctx.createGain(); master.gain.value = 0; const comp = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper(); comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.22;
    clip.curve = Float32Array.from({ length: 2049 }, (_, i) => soft((i - 1024) / 1024 * 1.6)); const pre = ctx.createGain(); pre.gain.value = 1 / 1.6; master.connect(comp); comp.connect(pre); pre.connect(clip); clip.connect(ctx.destination); tap = clip;
    muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = 0.3; muffle.connect(master);
    for (const b of BUSES) { B[b] = ctx.createGain(); B[b].gain.value = G[b]; B[b].connect(['amb', 'weather', 'veh'].includes(b) ? muffle : master); }
    if (tier === 2) { // vang: chỉ máy khá trở lên. verb = ngoài trời thoáng, room = trong phòng
      const mk = (sec, pow, wet) => { const c = ctx.createConvolver(), L = Math.floor(ctx.sampleRate * sec), ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, pow); } c.buffer = ir; const g = ctx.createGain(); g.gain.value = wet; c.connect(g); g.connect(master); return { c, g }; };
      const v = mk(1.7, 3.4, 0.24), r = mk(0.55, 2.6, 0); verb = v.c; room = { in: r.c, g: r.g };
      const mg = ctx.createGain(); mg.gain.value = 0.22; B.music.connect(mg); mg.connect(verb); const cg = ctx.createGain(); cg.gain.value = 0.5; B.chr.connect(cg); cg.connect(room.in); B.mini.connect(cg);
    } else verb = null;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    if (off) master.gain.value = G.master; else { ctx.onstatechange = () => { if (ctx.state === 'running' && (away || G.silent)) gate(); }; gate(); }
    bank.warm(['knock', 'grass'], ['marimba', 'kalimba']); return true;
  }
  const level = (p, v, tc) => { const t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); };
  let frame = false; const tell = () => { if (!off) store.set('thl.ic3.vol', frame && !G.silent ? +(G.master * G.mini).toFixed(2) : 0); }; // khung Ôn luyện là trang riêng, đọc mức này
  let roomQ = 0;
  const busOn = (b) => (roomQ === 2 || (roomQ === 1 && b === 'music') || solo[b] === false || (Object.values(solo).includes(true) && solo[b] !== true) ? 0 : 1);
  function applyVol() { G = gains(cfg, cls); tell(); if (!ctx) return; for (const b of BUSES) level(B[b].gain, G[b] * busOn(b) * (b === 'music' ? duck.music * duck.k : 1), 0.08); if (!off) gate(); else master.gain.value = G.master; }
  // cổng tắt mở: im thì treo hẳn, có tiếng lại thì chạy tiếp đúng chỗ cũ
  function gate() {
    if (!ctx || off) return; clearTimeout(gateT); const g = master.gain, t = ctx.currentTime;
    if (G.silent || away) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.02); clearInterval(M.timer); M.timer = null; gateT = setTimeout(() => { if (G.silent || away) ctx.suspend(); }, 70); return; }
    if (ctx.state === 'suspended') ctx.resume(); g.cancelScheduledValues(t); g.setValueAtTime(Math.min(g.value, G.master), t); g.setTargetAtTime(G.master, t, first ? 0.9 : 0.12); first = false; if (M.out && !M.timer) M.timer = setInterval(schedule, 90);
  }
  const unlock = () => { if (G.silent || away) return; if (!ctx) init(); else if (ctx.state === 'suspended') gate(); };
  if (!off) {
    addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
    const seen = () => { const a = document.hidden || !document.hasFocus(); if (a !== away) { away = a; gate(); } }; // khung Ôn luyện nằm trong đảo vẫn tính là đang xem
    document.addEventListener('visibilitychange', seen); addEventListener('focus', seen); addEventListener('blur', () => setTimeout(seen, 60));
  }
  const live = () => !!ctx && !G.silent && !away;

  // ---------- khối tổng hợp âm ----------
  function env(g, t, a, peak, d, sustain = 0.0001, rel = 0) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + d); if (rel) g.gain.exponentialRampToValueAtTime(0.0001, t + a + d + rel); }
  function osc(type, f, t, dur, out, vol, a = 0.005, d) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, a, vol, d ?? dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + (d ?? dur) + 0.05); return o; }
  function noise(t, dur, out, vol, ftype = 'highpass', f = 6000, q = 0.7, a = 0.002) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = ftype; fl.frequency.value = f; fl.Q.value = q; env(g, t, a, vol, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); return { s, fl, g }; }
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

  // phát một mẫu đã tải; chưa tải kịp thì trả false để dùng tiếng tổng hợp thay
  function play(b, t, out, v, rate = 1, dur = 0) { if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); s.connect(g); g.connect(out); const len = b.duration / rate; if (dur && dur < len) { g.gain.setValueAtTime(v, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12); s.start(t); s.stop(t + dur + 0.15); } else { s.start(t); if (t + len > endT) endT = t + len; } return true; }
  const S = (kind, t, out, v, rate = 1) => play(bank.shot(kind), t, out, v, rate * (0.96 + Math.random() * 0.08));
  const SAMPLE = { marimba: 'marimba', steel: 'steel', bell: 'vibraphone', vibraphone: 'vibraphone', musicbox: 'musicbox', piano: 'piano', whistle: 'ocarina', ocarina: 'ocarina', pluck: 'guitar', guitar: 'guitar', bass: 'bass', epiano: 'epiano', kalimba: 'kalimba', glock: 'glock', xylo: 'xylo', harp: 'harp', strings: 'strings' };
  const FALL = { vibraphone: 'bell', ocarina: 'whistle', guitar: 'pluck', epiano: 'piano', kalimba: 'marimba', glock: 'musicbox', xylo: 'marimba', harp: 'pluck' };
  // một nốt: ưu tiên mẫu nhạc cụ thật, chưa có thì tổng hợp
  function N(inst, midi, t, out, v, dur = 0) {
    const s = SAMPLE[inst] && bank.note(SAMPLE[inst], midi); if (s) return play(s.b, t, out, v * 0.62, s.rate, dur);
    const f = midiHz(midi); if (inst === 'strings') return INST.pad([f], t, dur || 1.4, out, v * 2); if (inst === 'bass') return INST.bass(f, t, dur || 0.5, out, v); const k = FALL[inst] || inst; if (k === 'whistle') return INST.whistle(f / 2, t, out, v, dur || 0.3); (INST[k] || INST.marimba)(f, t, out, v);
  }

  // ---------- trình phát nhạc ----------
  // bốn lớp riêng: giai điệu, hoà âm, trống, trầm. Mỗi 4 ô nhịp đổi cách phối nên nghe lâu không lặp nguyên xi
  const ARR = [[-1, 0.3], [0, 0.6], [0, 1], [1, 1], [-1, 0.8], [2, 1], [0, 0.7], [-1, 0.2]];
  const M = { cur: null, T: null, out: null, step: 0, next: 0, timer: null }, D = director();
  function startTrack(id) {
    const T = TRACKS[id]; if (!T || !init()) return; stopMusic(1.1);
    const out = ctx.createGain(), L = {}, t = ctx.currentTime; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(T.gain || 1, t + (T.game ? 0.7 : 2.4)); out.connect(B.music); for (const k of ['mel', 'har', 'per', 'bas']) { L[k] = ctx.createGain(); L[k].gain.value = 1; L[k].connect(out); }
    Object.assign(M, { cur: id, T, out, L, mel: composeMelody(T, id), song: T.song ? T.song.flatMap(([n, b]) => [n, ...Array(Math.round(b * 4) - 1).fill(null)]) : null, step: 0, next: t + 0.15, since: t });
    bank.warm(T.beat === 'lofi' ? ['knock'] : [], [...new Set([SAMPLE[T.lead], { uke: 'guitar', strum: 'guitar', arp: 'harp', epiano: 'epiano', pulse: 'marimba' }[T.comp], T.bass !== 'none' && 'bass', (T.pad || T.comp === 'pad') && 'strings'].filter(Boolean))]);
    if (!off && !M.timer && live()) M.timer = setInterval(schedule, 90);
  }
  function stopMusic(sec = 0.8) { const q = M.out; M.out = null; M.cur = null; clearInterval(M.timer); M.timer = null; if (!q) return; const t = ctx.currentTime; q.gain.cancelScheduledValues(t); q.gain.setValueAtTime(q.gain.value, t); q.gain.linearRampToValueAtTime(0, t + sec); old.push([q, t + sec + 0.1]); }
  const old = [];
  function schedule() {
    if (!ctx || !M.out || !G.music || !G.master) return; const T = M.T, s16 = 60 / T.bpm / 4, L = M.L, now = ctx.currentTime;
    if (M.next < now - 0.05) { const n = Math.ceil((now - M.next) / s16); M.step += n; M.next += n * s16; } // máy khựng: bỏ các nốt lỡ, không dồn vào một lúc
    while (M.next < now + 0.36) {
      const st = M.step, bar = Math.floor(st / 16), i = st % 16, ci = bar % T.prog.length, deg = T.prog[ci], sec = ARR[Math.floor(bar / 4) % 8], w = i % 2 ? (T.swing || 0) * s16 : 0, t = Math.max(now, M.next + w + Math.random() * 0.006), vel = (i % 4 ? 0.86 : 1) * (0.92 + Math.random() * 0.14);
      const chord = (T.sev ? [0, 2, 4, 6] : [0, 2, 4]).map((k) => degToMidi(T, deg + k, 0)), p = T.game ? 1 : sec[1];
      if (M.song) { const n = M.song[st % M.song.length], rest = !T.classic && Math.floor(st / M.song.length) % 3 === 2; if (n && !rest) N(T.lead, n + (T.lead === 'marimba' ? 12 : 12), t, L.mel, 0.55 * vel); }
      else { const v = T.game ? Math.floor(bar / 4) % 3 : sec[0]; if (v >= 0) { const n = M.mel[v][ci][i]; if (n !== null && n !== undefined) N(T.lead, degToMidi(T, n, 0) + 12, t, L.mel, (T.calm ? 0.4 : 0.52) * vel, T.lead === 'whistle' ? s16 * 2 : 0); } }
      // hoà âm
      if ((T.comp === 'pad' || T.pad) && i === 0) for (const m of chord) N('strings', m - (m > 67 ? 12 : 0), t, L.har, T.pad ? 0.1 : 0.2, s16 * 16);
      if (T.comp === 'uke' && [0, 3, 6, 8, 11, 14].includes(i)) N('guitar', chord[[0, 1, 2, 1, 2, 0][[0, 3, 6, 8, 11, 14].indexOf(i)]] + (i > 7 ? 12 : 0), t, L.har, 0.36 * vel);
      if (T.comp === 'strum' && [2, 6, 10, 14].includes(i)) chord.forEach((m, k) => N('guitar', m, t + k * 0.014, L.har, 0.24 * vel));
      if (T.comp === 'arp' && i % 2 === 0) N('harp', chord[(i / 2) % 3] + (i >= 8 ? 12 : 0), t, L.har, 0.3 * vel);
      if (T.comp === 'epiano' && (i === 0 || i === 7 || i === 10)) chord.forEach((m, k) => N('epiano', m - (k === 3 ? 12 : 0), t + k * 0.012, L.har, (i ? 0.16 : 0.24) * vel));
      if (T.comp === 'pulse' && i % 2 === 0) N('marimba', chord[[0, 1, 2, 1, 0, 2, 1, 2][i / 2]] - 12, t, L.har, 0.26 * vel);
      if (T.comp === 'stab' && [2, 6, 10, 14].includes(i)) chord.forEach((m) => INST.synth(midiHz(m), t, L.har, 0.16));
      // trầm
      const r = degToMidi(T, deg, -2), bs = (m, d, v) => N('bass', m < 28 ? m + 12 : m, t, L.bas, v, d);
      if (T.bass === 'pop' && (i === 0 || i === 8)) bs(i ? r + 7 : r, s16 * 6, 0.62);
      if (T.bass === 'walk' && i % 4 === 0) bs(degToMidi(T, deg + [0, 2, 4, 2][i / 4], -2), s16 * 3.4, 0.55);
      if (T.bass === 'reggae' && (i === 0 || i === 6 || i === 10)) bs(i === 6 ? r + 7 : r, s16 * 3, 0.55);
      if (T.bass === 'lofi' && (i === 0 || i === 10)) bs(r, s16 * 5, 0.5);
      if (T.bass === 'long' && i === 0) bs(r, s16 * 15, 0.42);
      if (T.bass === 'octave' && i % 2 === 0) bs(i % 4 ? r + 12 : r, s16 * 1.7, 0.46);
      // trống
      if (p > 0.25) {
        if (T.beat === 'shaker') { if (i % 2 === 0) INST.shaker(t, L.per, (i % 4 ? 0.55 : 0.95) * p); if (i === 4 || i === 12) INST.conga(200, t, L.per, 0.32 * p); }
        if (T.beat === 'country') { if (i === 0 || i === 8) INST.kick(t, L.per, 0.4 * p); if (i === 4 || i === 12) INST.snare(t, L.per, 0.36 * p); if (i % 2 === 0) INST.hat(t, L.per, 0.5 * p); }
        if (T.beat === 'conga') { if ([0, 3, 6, 10, 12].includes(i)) INST.conga([0, 6].includes(i) ? 180 : 260, t, L.per, 0.42 * p); if (i % 4 === 2) INST.shaker(t, L.per, 0.6 * p); }
        if (T.beat === 'soft' && i % 8 === 4) INST.shaker(t, L.per, 0.5 * p);
        if (T.beat === 'lofi') { if (i === 0 || i === 7) INST.kick(t, L.per, 0.34 * p); if (i === 4 || i === 12) S('knock', t, L.per, 0.16 * p, 0.8) || INST.snare(t, L.per, 0.2 * p); if (i % 2 === 0) INST.hat(t, L.per, 0.35 * p); }
        if (T.beat === 'tick') { if (i % 4 === 0) INST.hat(t, L.per, 0.7); if (i === 0 || i === 8) INST.kick(t, L.per, 0.45); if (i === 12) INST.conga(220, t, L.per, 0.4); }
        if (T.beat === 'tet') { if (i === 0 || i === 6 || i === 8) INST.conga(i ? 130 : 95, t, L.per, (i ? 0.42 : 0.62) * p); if (i === 12 || i === 14) INST.conga(165, t, L.per, 0.34 * p); if (i === 4 || i === 12) INST.hat(t, L.per, 0.7 * p); if (i === 10) S('knock', t, L.per, 0.2 * p, 1.5); }
        if (T.beat === 'dance') { if (i % 4 === 0) INST.kick(t, L.per, 0.6); if (i % 4 === 2) INST.hat(t, L.per, 0.8); if (i === 4 || i === 12) INST.snare(t, L.per, 0.4); }
      }
      M.step++; M.next += s16; if (!M.song && M.step % (16 * T.prog.length * 8) === 0) M.mel = composeMelody(T, M.cur + ':' + M.step);
    }
  }

  // ---------- âm thanh môi trường: mỗi lớp chỉ sống khi nghe thấy, im 3 giây thì tháo ----------
  const LAY = { // [bus, độ to, tiếng tổng hợp dự phòng cho máy 2 GB: loại lọc, tần số]
    sea: ['amb', 0.8, 'lowpass', 520], leaves: ['amb', 0.55, 'bandpass', 900], birds: ['amb', 0.6], stream: ['amb', 0.7, 'bandpass', 1500], fall: ['amb', 0.9, 'bandpass', 1100], cricket: ['amb', 0.32], fire: ['amb', 0.7, 'bandpass', 900], pcfan: ['amb', 0.3, 'lowpass', 260], rain: ['weather', 0.8, 'highpass', 1500], roof: ['weather', 0.5, 'lowpass', 420],
  };
  const SAMP = tier === 2 ? { sea: 1, leaves: 1, birds: 1, stream: 1, fall: 1, cricket: 1, fire: 1, pcfan: 1, rain: 1 } : tier === 1 ? { sea: 1, stream: 1, pcfan: 1, cricket: 1 } : {}, lay = {};
  function setLayer(k, v) {
    const [bus, k0, ft, ff] = LAY[k]; v *= k0; let L = lay[k]; const on = v > 0.004 && G[bus] > 0;
    if (!L) { if (!on) return; const buf = SAMP[k] ? bank.get(k) : ft ? noiseBuf : null; if (!buf) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; if (!SAMP[k]) { const f = ctx.createBiquadFilter(); f.type = ft; f.frequency.value = ff; f.Q.value = 0.6; s.connect(f); f.connect(g); } else s.connect(g); g.connect(B[bus]); s.start(0, Math.random() * buf.duration * 0.8); L = lay[k] = { s, g, v: 0, quiet: 0, k: SAMP[k] ? 1 : 0.35 }; }
    const to = on ? v * L.k : 0; if (Math.abs(to - L.v) > 0.004 || (!to && L.v)) { L.v = to; L.g.gain.setTargetAtTime(to, ctx.currentTime, 0.7); }
    if (!on) { if ((L.quiet += 0.125) > 3) { L.s.stop(); L.g.disconnect(); delete lay[k]; } } else L.quiet = 0;
  }
  function chirp(pan = 0, v = 0.08) { const t = ctx.currentTime, p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(B.amb); const n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 2200; for (let k = 0; k < n; k++) { const q = ctx.createOscillator(), g = ctx.createGain(), tt = t + k * (0.09 + Math.random() * 0.05); q.frequency.setValueAtTime(base * (1 + Math.random() * 0.3), tt); q.frequency.exponentialRampToValueAtTime(base * (0.7 + Math.random() * 0.6), tt + 0.07); env(g, tt, 0.005, v, 0.07); q.connect(g); g.connect(p); q.start(tt); q.stop(tt + 0.1); } }

  // ---------- mỗi hiệu ứng là một "tiếng": có nhóm, mức ưu tiên, vị trí. Đầy thì tiếng kém quan trọng nhường chỗ ----------
  const V = [];
  function sweep() { const t = ctx.currentTime; for (let i = V.length - 1; i >= 0; i--) if (V[i].end < t) { V[i].out.disconnect(); if (V[i].tail) V[i].tail.disconnect(); V.splice(i, 1); } for (let i = old.length - 1; i >= 0; i--) if (old[i][1] < t) { old[i][0].disconnect(); old.splice(i, 1); } }
  function voice(bus, prio, pos, maxD, run, trim = 1) {
    if (!ctx || (!live() && !off)) return false; if (!off && ctx.state !== 'running') return false; /* chưa có thao tác nào: không dồn tiếng lại rồi bật ra một lượt */ if (!G[bus] || !busOn(bus)) return false; sweep(); let gain = 1, pan = 0, far = 0;
    if (pos && 'pan' in pos) { pan = clamp(pos.pan, -0.8, 0.8); gain = pos.vol ?? 1; } else if (pos) { const dx = pos.x - listener.x, dz = pos.z - listener.z, d = Math.hypot(dx, dz); if (d > maxD) return false; far = d / maxD; gain = Math.pow(1 - far, 1.6); pan = clamp((Math.cos(listener.yaw) * dx - Math.sin(listener.yaw) * dz) / 14, -0.8, 0.8); }
    const k = admit(V, MAXV, prio); if (k === null) return false; const t = ctx.currentTime; if (k >= 0) { const q = V.splice(k, 1)[0]; q.out.gain.cancelScheduledValues(t); q.out.gain.setTargetAtTime(0, t, 0.008); old.push([q.out, t + 0.06]); if (q.tail) old.push([q.tail, t + 0.06]); }
    const out = ctx.createGain(); out.gain.value = gain * trim; let tail = null; if (pos) { tail = ctx.createStereoPanner(); tail.pan.value = pan; if (far > 0.35 && tier === 2) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000 - far * 7000; out.connect(f); f.connect(tail); } else out.connect(tail); tail.connect(B[bus]); } else out.connect(B[bus]);
    endT = 0; run(out, t + 0.008); V.push({ out, tail, prio, end: Math.max(endT, t + 0.05) + 0.12 }); return true;
  }

  // ---------- tiếng con vật ----------
  const ANIMAL = {
    // ----- thú cưng -----
    bark(out, t, k = 1) { for (let n = 0; n < 2; n++) { const tt = t + n * 0.22, o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420 * k, tt); o.frequency.exponentialRampToValueAtTime(230 * k, tt + 0.11); fl.type = 'bandpass'; fl.frequency.value = 900 * k; fl.Q.value = 1.4; env(g, tt, 0.006, 0.35, 0.12); o.connect(fl); fl.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.16); noise(tt, 0.06, out, 0.12, 'bandpass', 1400 * k, 1.2); } },
    yip(out, t) { ANIMAL.bark(out, t, 1.7); },
    howl(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(560, t + 0.5); o.frequency.linearRampToValueAtTime(520, t + 1.3); o.frequency.linearRampToValueAtTime(380, t + 1.8);
      v.frequency.value = 5.5; vg.gain.value = 9; v.connect(vg); vg.connect(o.frequency); fl.type = 'lowpass'; fl.frequency.value = 1600; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.25); g.gain.setValueAtTime(0.22, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 2); v.stop(t + 2); },
    meow(out, t) { const o = ctx.createOscillator(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(780, t + 0.18); o.frequency.linearRampToValueAtTime(560, t + 0.55);
      f1.type = 'bandpass'; f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1600, t + 0.2); f1.frequency.linearRampToValueAtTime(900, t + 0.55); f1.Q.value = 3; f2.type = 'lowpass'; f2.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.06); g.gain.setValueAtTime(0.28, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62); o.connect(f1); f1.connect(f2); f2.connect(g); g.connect(out); o.start(t); o.stop(t + 0.65); },
    purr(out, t) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), am = ctx.createOscillator(), ag = ctx.createGain(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = 'lowpass'; fl.frequency.value = 260; am.frequency.value = 24; ag.gain.value = 0.5; g.gain.value = 0.5;
      am.connect(ag); ag.connect(g.gain); const e = ctx.createGain(); env(e, t, 0.15, 0.6, 1.4); s.connect(fl); fl.connect(g); g.connect(e); e.connect(out); s.start(t); am.start(t); s.stop(t + 1.6); am.stop(t + 1.6); },
    hoot(out, t) { for (const [d, f] of [[0, 420], [0.38, 380], [0.62, 380]]) { const tt = t + d, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, tt); o.frequency.linearRampToValueAtTime(f * 0.92, tt + 0.22); env(g, tt, 0.04, 0.3, 0.22); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.3); } },
    neigh(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.9); o.frequency.exponentialRampToValueAtTime(300, t + 1.2);
      v.frequency.value = 14; vg.gain.value = 60; v.connect(vg); vg.connect(o.frequency); fl.type = 'bandpass'; fl.frequency.value = 1300; fl.Q.value = 1.2; env(g, t, 0.05, 0.25, 1.15); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 1.25); v.stop(t + 1.25); },
    hum(out, t) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(360, t + 0.3); o.frequency.linearRampToValueAtTime(310, t + 0.7); fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 4; env(g, t, 0.08, 0.2, 0.7); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + 0.8); },
    bleat(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(700, t + 0.35); v.frequency.value = 22; vg.gain.value = 40; v.connect(vg); vg.connect(o.frequency); fl.type = 'bandpass'; fl.frequency.value = 1500; fl.Q.value = 2; env(g, t, 0.03, 0.18, 0.4); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 0.45); v.stop(t + 0.45); },
    bloop(out, t) { for (let n = 0; n < 2; n++) { const tt = t + n * 0.16, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(260 + n * 140, tt); o.frequency.exponentialRampToValueAtTime(760 + n * 200, tt + 0.1); env(g, tt, 0.005, 0.35, 0.14); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.16); } },
    squeak(out, t) { [[1500, 2100], [1700, 2400]].forEach(([f, f2], n) => { const tt = t + n * 0.13, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, tt); o.frequency.exponentialRampToValueAtTime(f2, tt + 0.05); env(g, tt, 0.006, 0.14, 0.1); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.14); }); },
    quack(out, t) { for (let n = 0; n < 2; n++) { const tt = t + n * 0.2, o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(340, tt); o.frequency.exponentialRampToValueAtTime(230, tt + 0.13); fl.type = 'bandpass'; fl.frequency.value = 1100; fl.Q.value = 2.5; env(g, tt, 0.01, 0.3, 0.15); o.connect(fl); fl.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.2); } },
    beep(out, t) { [880, 1320, 990].forEach((f, n) => osc('square', f, t + n * 0.1, 0.07, out, 0.09, 0.003, 0.07)); },
    whoo(out, t) { const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(300, t); o.frequency.linearRampToValueAtTime(520, t + 0.6); o.frequency.linearRampToValueAtTime(260, t + 1.3); v.frequency.value = 6; vg.gain.value = 18; v.connect(vg); vg.connect(o.frequency); env(g, t, 0.2, 0.2, 1.1); o.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 1.4); v.stop(t + 1.4); noise(t, 0.9, out, 0.04, 'bandpass', 900, 0.8, 0.2); },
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

  // ---------- hiệu ứng tương tác. Bộ tiếng riêng "Mai Rùa": gõ gỗ + marimba, kalimba theo thang ngũ cung ----------
  const run = (inst, out, t, ms, gap = 0.08, v = 0.3) => ms.forEach((m, k) => N(inst, m, t + k * gap, out, v));
  const sting = (id) => (out, t) => { for (const [i, m, b, v] of STING[id]) N(i, m, t + b * 0.125, out, v * 0.9, i === 'strings' ? 0.9 : 0); };
  const FX = {
    hover: (o, t) => S('knock', t, o, 0.05, 2),
    click: (o, t) => { S('knock', t, o, 0.2, 1.35) || INST.marimba(900, t, o, 0.06); N('marimba', 84, t, o, 0.1); },
    confirm: (o, t) => { S('knock', t, o, 0.2, 1.1); run('marimba', o, t, [72, 79], 0.075, 0.32); }, back: (o, t) => { S('knock', t, o, 0.16, 0.95); run('marimba', o, t, [76, 71], 0.07, 0.22); }, cancel: (o, t) => FX.back(o, t),
    open: (o, t) => { S('cloth', t, o, 0.1, 1.2); run('kalimba', o, t, [67, 74], 0.06, 0.26); }, close: (o, t) => run('kalimba', o, t, [74, 67], 0.06, 0.2),
    toggle: (o, t) => { S('knock', t, o, 0.22, 1.7); N('kalimba', 79, t + 0.02, o, 0.18); }, toggleOff: (o, t) => { S('knock', t, o, 0.2, 1.25); N('kalimba', 67, t + 0.02, o, 0.16); }, slider: (o, t) => S('knock', t, o, 0.08, 1.9),
    notify: (o, t) => run('kalimba', o, t, [79, 84], 0.14, 0.4), error: (o, t) => run('kalimba', o, t, [64, 62], 0.12, 0.26), success: (o, t) => run('marimba', o, t, [72, 76, 79], 0.08, 0.36),
    equip: (o, t) => { S('cloth', t, o, 0.35); run('kalimba', o, t + 0.1, [76, 83], 0.07, 0.24); }, page: (o, t) => S('page', t, o, 0.3), tick: (o, t) => N('marimba', 88, t, o, 0.12), xp: (o, t) => N('kalimba', 84, t, o, 0.2),
    count: (o, t) => { N('marimba', 67, t, o, 0.55); S('knock', t, o, 0.3, 0.8); }, go: (o, t) => { run('marimba', o, t, [72, 79, 84], 0.04, 0.55); }, hurry: (o, t) => { N('marimba', 76, t, o, 0.3); N('marimba', 76, t + 0.14, o, 0.2); },
    right: (o, t) => run('glock', o, t, [79, 84, 88], 0.07, 0.3), wrong: sting('soft'), combo: (o, t) => run('glock', o, t, [84, 88, 91, 96], 0.06, 0.26),
    level: sting('level'), achieve: sting('achieve'), victory: sting('victory'), lose: sting('soft'),
    pop: (o, t) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.frequency.setValueAtTime(420, t); x.frequency.exponentialRampToValueAtTime(980, t + 0.06); env(g, t, 0.003, 0.2, 0.08); x.connect(g); g.connect(o); x.start(t); x.stop(t + 0.1); },
    step: (o, t, v = 1) => noise(t, 0.05, o, 0.05 * v, 'bandpass', 900 + Math.random() * 500, 1.5), stepSand: (o, t) => noise(t, 0.09, o, 0.06, 'highpass', 2500, 0.5, 0.01), stepRoad: (o, t) => noise(t, 0.035, o, 0.06, 'bandpass', 2200, 2),
    jump: (o, t) => { S('cloth', t, o, 0.3, 1.25); noise(t, 0.12, o, 0.05, 'bandpass', 700, 0.8, 0.02); }, land: (o, t) => S('soft', t, o, 0.4) || noise(t, 0.12, o, 0.12, 'lowpass', 500), sit: (o, t) => { S('cloth', t, o, 0.3, 0.9); S('plank', t + 0.05, o, 0.12, 0.8); }, seat: (o, t) => FX.sit(o, t), stand: (o, t) => S('cloth', t, o, 0.25, 1.1),
    flap: (o, t) => noise(t, 0.2, o, 0.15, 'bandpass', 600, 0.8, 0.05), door: (o, t) => S('door', t, o, 0.4), swim: (o, t) => S('wade', t, o, 0.2, 0.8),
    hi5: (o, t) => { noise(t, 0.08, o, 0.42, 'bandpass', 2000, 1); run('glock', o, t + 0.08, [84, 88, 91], 0.05, 0.24); },
    gift: (o, t) => run('harp', o, t, [72, 76, 79, 84, 88], 0.07, 0.4), harvest: (o, t) => { S('leaf', t, o, 0.35); run('marimba', o, t + 0.06, [67, 72, 76, 79], 0.06, 0.34); },
    plant: (o, t) => { S('dirt', t, o, 0.4, 0.8); run('kalimba', o, t + 0.12, [76, 79], 0.07, 0.26); }, water: (o, t) => S('wade', t, o, 0.3, 1.2) || noise(t, 0.3, o, 0.1, 'bandpass', 2500, 2),
    splash: (o, t) => { S('splash', t, o, 0.5) || noise(t, 0.4, o, 0.3, 'lowpass', 1800, 0.7, 0.01); }, bubble: (o, t) => S('bubble', t, o, 0.35),
    cast: (o, t) => { S('whoosh', t, o, 0.3, 1.3); for (let k = 0; k < 9; k++) noise(t + 0.12 + k * 0.05, 0.012, o, 0.05, 'bandpass', 4200, 6); }, plop: (o, t) => { S('wade', t, o, 0.28, 1.5); osc('sine', 420, t, 0.09, o, 0.16, 0.003, 0.09); },
    bite: (o, t) => { S('bubble', t, o, 0.3, 1.2); run('marimba', o, t, [79, 79, 84], 0.11, 0.42); }, reel: (o, t) => { for (let k = 0; k < 16; k++) noise(t + k * (0.03 + k * 0.0012), 0.012, o, 0.11, 'bandpass', 3000 + (k % 3) * 300, 7); }, tension: (o, t) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.type = 'triangle'; x.frequency.setValueAtTime(180, t); x.frequency.linearRampToValueAtTime(260, t + 0.35); env(g, t, 0.05, 0.06, 0.35); x.connect(g); g.connect(o); x.start(t); x.stop(t + 0.45); },
    coin: (o, t) => { S('coins', t, o, 0.22, 1.2); run('glock', o, t, [88, 93], 0.07, 0.24); }, unlock: (o, t) => { run('harp', o, t, [67, 71, 74, 79, 83], 0.055, 0.4); run('glock', o, t + 0.3, [86, 91], 0.12, 0.28); }, gameUnlock: (o, t) => FX.unlock(o, t),
    kick: (o, t) => S('kickball', t, o, 0.6) || osc('sine', 120, t, 0.08, o, 0.3, 0.002, 0.08), bounce: (o, t) => S('soft', t, o, 0.4, 1.3), net: (o, t) => noise(t, 0.28, o, 0.16, 'bandpass', 2600, 0.7, 0.03),
    goal: (o, t) => { S('applause', t, o, 0.3); sting('achieve')(o, t); }, crowd: (o, t) => S('applause', t, o, 0.25), whistle: (o, t) => { for (const [a, d] of [[0, 0.14], [0.22, 0.42]]) { const e = t + a, x = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(); x.type = 'triangle'; x.frequency.value = 2150; m.frequency.value = 28; mg.gain.value = 60; m.connect(mg); mg.connect(x.frequency); g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(0.13, e + 0.02); g.gain.setValueAtTime(0.13, e + d); g.gain.linearRampToValueAtTime(0, e + d + 0.05); x.connect(g); g.connect(o); x.start(e); m.start(e); x.stop(e + d + 0.06); m.stop(e + d + 0.06); } },
    creak: (o, t) => S('creak', t, o, 0.2), whee: (o, t) => { S('whoosh', t, o, 0.4, 0.8); run('kalimba', o, t, [84, 81, 79, 76, 74, 72], 0.13, 0.2); },
    thunder: (o, t) => { if (S('thunder', t, o, 0.7, 0.9)) return; const n = noise(t, 3.5, o, 0.55, 'lowpass', 300, 0.5, 0.05); n.fl.frequency.setValueAtTime(800, t); n.fl.frequency.exponentialRampToValueAtTime(120, t + 3); },
    swish: (o, t) => { FX.net(o, t); run('glock', o, t + 0.22, [79, 84, 91], 0.06, 0.24); }, rim: (o, t) => S('metal', t, o, 0.45) || osc('triangle', 420, t, 0.25, o, 0.2, 0.002, 0.25), shutter: (o, t) => { noise(t, 0.04, o, 0.28, 'highpass', 2500); noise(t + 0.08, 0.05, o, 0.22, 'highpass', 1800); },
    whoosh: (o, t) => S('whoosh', t, o, 0.45) || noise(t, 0.6, o, 0.12, 'bandpass', 900, 0.9, 0.05), boom: (o, t) => { osc('sine', 80, t, 0.7, o, 0.45, 0.005, 0.7); noise(t, 1.0, o, 0.32, 'lowpass', 900, 0.7, 0.005); for (let k = 0; k < 8; k++) noise(t + 0.25 + Math.random() * 0.9, 0.04, o, 0.08, 'highpass', 3000); },
    star: (o, t) => run('glock', o, t, [79, 84, 88, 91], 0.08, 0.3), boot: (o, t) => run('epiano', o, t, [64, 71, 76, 83], 0.12, 0.4), shell: (o, t) => run('glock', o, t, [91, 96], 0.07, 0.26), join: (o, t) => run('kalimba', o, t, [79, 86], 0.1, 0.24),
    goldBell: (o, t) => { for (let k = 0; k < 3; k++) { N('vibraphone', 55, t + k * 1.1, o, 0.85); N('vibraphone', 67, t + k * 1.1, o, 0.4); N('glock', 79, t + k * 1.1 + 0.01, o, 0.16); } },
    schoolBell: (o, t) => { for (let k = 0; k < 3; k++) { N('vibraphone', 72, t + k * 0.62, o, 0.7); N('glock', 84, t + k * 0.62, o, 0.2); } },
    mount: (o, t) => { S('cloth', t, o, 0.3); S('metal', t + 0.12, o, 0.14, 0.8); }, carStart: (o, t) => S('carstart', t, o, 0.4), bikeBell: (o, t) => S('bell', t, o, 0.3), dismount: (o, t) => { S('cloth', t, o, 0.3); S('soft', t + 0.12, o, 0.25); }, skid: (o, t) => S('skid', t, o, 0.22), bump: (o, t) => S('bump', t, o, 0.4), boost: (o, t) => { S('whoosh', t, o, 0.5, 1.2); run('xylo', o, t, [79, 84, 88], 0.04, 0.24); },
    drift: (o, t) => S('skid', t, o, 0.14, 1.15), card: (o, t) => S('card', t, o, 0.5), chip: (o, t) => S('chip', t, o, 0.4), dice: (o, t) => S('dice', t, o, 0.5), piece: (o, t) => S('plank', t, o, 0.35, 1.3), swap: (o, t) => run('marimba', o, t, [69, 64], 0.1, 0.2), turn: (o, t) => run('kalimba', o, t, [76, 81], 0.1, 0.36),
    wave: (o, t) => run('kalimba', o, t, [79, 84], 0.09, 0.26), dance: (o, t) => { INST.kick(t, o, 0.4); INST.hat(t + 0.12, o, 1); INST.kick(t + 0.25, o, 0.4); INST.snare(t + 0.37, o, 0.35); }, clap: (o, t) => { for (let k = 0; k < 4; k++) noise(t + k * 0.16, 0.06, o, 0.3, 'bandpass', 1500, 1.2); }, heart: (o, t) => run('harp', o, t, [84, 88, 91], 0.06, 0.32), cheer: (o, t) => run('marimba', o, t, [72, 76, 79, 84], 0.07, 0.32), sad: sting('soft'), highfive: (o, t) => FX.hi5(o, t),
    // chùa: chuông đồng ngân theo các hoạ âm lệch của chuông thật, mõ gỗ, khánh nhỏ
    chuong: (o, t) => { const f = 98; for (const [k, v, d] of [[0.5, 0.16, 11], [1, 0.34, 12], [1.19, 0.12, 7], [2, 0.2, 9], [2.76, 0.12, 6], [4.07, 0.07, 3.4], [5.43, 0.045, 2]]) { osc('sine', f * k, t, d, o, v, 0.006, d); osc('sine', f * k * 1.004, t, d, o, v * 0.6, 0.006, d); } noise(t, 0.05, o, 0.16, 'bandpass', 520, 1.2); },
    mo: (o, t) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.type = 'sine'; x.frequency.setValueAtTime(690, t); x.frequency.exponentialRampToValueAtTime(520, t + 0.06); env(g, t, 0.002, 0.2, 0.13); x.connect(g); g.connect(o); x.start(t); x.stop(t + 0.2); S('knock', t, o, 0.14, 1.1); },
    khanh: (o, t) => { for (const [k, v, d] of [[1, 0.13, 3.2], [2.4, 0.06, 2.2], [4.1, 0.03, 1.2]]) osc('sine', 1046 * k, t, d, o, v, 0.004, d); },
    pour: (o, t) => { S('wade', t, o, 0.22, 1.7) || noise(t, 0.5, o, 0.08, 'bandpass', 2200, 1.5, 0.08); run('kalimba', o, t + 0.35, [79, 84], 0.08, 0.2); }, howl: (o, t) => ANIMAL.howl(o, t), rooster: (o, t) => { ANIMAL.chicken(o, t); run('kalimba', o, t + 0.5, [72, 76, 79], 0.12, 0.2); },
    trong: (o, t) => { for (const [a, f, v] of [[0, 92, 0.5], [0.28, 92, 0.4], [0.42, 128, 0.34], [0.56, 92, 0.5], [0.84, 128, 0.36], [0.98, 128, 0.36], [1.12, 92, 0.55]]) { INST.conga(f, t + a, o, v); noise(t + a, 0.05, o, 0.05, 'highpass', 5200); } },
    floor: (o, t) => S('plank', t, o, 0.1, 1.25) || FX.step(o, t), stone: (o, t) => FX.step(o, t, 0.8), rug: (o, t) => noise(t, 0.06, o, 0.03, 'lowpass', 700, 0.7, 0.01), sand: (o, t) => FX.stepSand(o, t), stepGrass: (o, t) => noise(t, 0.07, o, 0.04, 'bandpass', 2600, 0.8, 0.01),
    gull: (o, t) => S('gull', t, o, 0.35), frog: (o, t) => S('frog', t, o, 0.25), rustle: (o, t) => S('leaf', t, o, 0.3), typing: (o, t) => S('typing', t, o, 0.22),
  };
  // nhóm và mức ưu tiên từng hiệu ứng: [bus, ưu tiên]. Không ghi = [mini, 2]
  const KIND = {}; for (const [b, p, L] of [['ui', 3, 'hover click confirm back cancel open close toggle toggleOff slider error page tick xp shutter equip boot pop'], ['note', 4, 'notify success unlock gameUnlock level achieve victory star gift join turn schoolBell goldBell coin'], ['chr', 2, 'jump land sit seat stand flap swim splash hi5 highfive wave dance clap heart cheer sad creak whee door shell harvest plant water'], ['veh', 2, 'mount carStart bikeBell dismount skid bump'], ['weather', 2, 'thunder'], ['amb', 0, 'gull frog rustle typing'], ['mini', 4, 'bite count go whistle hurry goal right wrong'], ['teacher', 5, 'teacher'], ['note', 4, 'chuong khanh pour rooster howl'], ['note', 1, 'mo trong'], ['chr', 1, 'floor stone rug sand stepGrass']]) for (const n of L.split(' ')) KIND[n] = [b, p];
  Object.assign(FX, banFx({ S, N, run, noise, osc, env, INST, ctx: () => ctx })); Object.assign(KIND, BAN_KIND);
  FX.teacher = (o, t) => run('vibraphone', o, t, [72, 76, 79], 0.22, 0.6);
  const TRIM = { click: 1.6, tick: 1.8, reel: 3, chip: 2.4, dice: 1.7, kick: 1.6, bump: 2, bounce: 1.6, tension: 1.4, sit: 0.6, seat: 0.6, equip: 0.7, card: 0.6, dance: 0.45, thunder: 0.62, boot: 0.6, schoolBell: 0.75, harvest: 0.75, splash: 0.75, dismount: 0.7, page: 0.7, bThue: 0.7, bCup: 0.8, bNo: 0.85, bGiay: 1.8, bNguoc: 1.5, bDanh: 1.3, bChuoi: 1.4, bQuan: 1.5, bCaro: 1.4, bDienMat: 1.4, bBom: 1.5, bSoi: 1.3, bLac: 1.3 }; // cân theo số đo ở tools/audio (docs/AUDIO_REPORT.md)
  const LONG = { goldBell: 3.6, level: 2.2, achieve: 1.6, victory: 2.8, goal: 2, teacher: 3 }; // đang phát thì nhạc nền nhỏ lại
  const CAPS = { thunder: 'Tiếng sấm', whistle: 'Tiếng còi', bite: 'Cá cắn câu', schoolBell: 'Chuông trường', goldBell: 'Tiếng chuông vàng', teacher: 'Thầy cô gọi cả lớp', join: 'Có bạn vào đảo', level: 'Lên cấp', unlock: 'Mở khoá đồ mới', goal: 'Vào lưới', splash: 'Tiếng nước', hurry: 'Sắp hết giờ', turn: 'Tới lượt em', gull: 'Tiếng hải âu', frog: 'Tiếng ếch', skid: 'Tiếng phanh', count: 'Đếm ngược', victory: 'Nhạc chiến thắng', notify: 'Có thông báo', ...BAN_CAP };

  // ---------- bước chân và xe ----------
  const STEP = { grass: ['grass', 0.24, 'step'], sand: ['sand', 0.2, 'stepSand'], dirt: ['dirt', 0.2, 'step'], wood: ['wood', 0.2, 'stepRoad'], brick: ['stone', 0.21, 'stepRoad'], stone: ['stone', 0.21, 'stepRoad'], road: ['stone', 0.19, 'stepRoad'], floor: ['floor', 0.18, 'step'], water: ['wade', 0.18, 'stepSand'] }, RATE = { brick: 1.08, road: 0.92 };
  const foot = (surf, v, pos, side) => voice('chr', pos ? 1 : 2, pos, 13, (o, t) => { const [k, g, f] = STEP[surf] || STEP.grass; if (!S(k, t, o, g * v, (RATE[surf] || 1) * (side ? 1.03 : 0.97))) FX[f](o, t, v); });
  const RIDE = { vintage: ['engine', 0.86], gto: ['engine', 0.95], m6: ['engine', 1.05], mustang: ['engine', 0.9], mustang69: ['engine', 0.84], gt500: ['engine', 0.8], hyper: ['engine', 1.2], pcx: ['moped', 1], aerox: ['moped', 1.12], r12: ['moped', 0.8], kart: ['moped', 1.25], tesla: ['ev', 1], blade: ['ev', 1.12], bike: ['wheel', 1], scooter: ['skate', 1.15], skate: ['skate', 1], ufo: ['hover', 1], cloud: ['air', 1] };
  const ENG = new Map(); // người ngồi xe → tiếng máy đang chạy
  function drive(id, ride, mps, dt, vol, pan) {
    let E = ENG.get(id); const R = RIDE[ride]; if (E && (!R || E.ride !== ride || !G.veh)) { E.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); const q = E; for (const s of q.s) s.stop(ctx.currentTime + 0.5); old.push([q.p, ctx.currentTime + 0.6]); ENG.delete(id); E = null; } if (!R || !G.veh) return null;
    if (!E) {
      const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), s = []; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; f.connect(g); g.connect(p); p.connect(B.veh);
      const kind = R[0], buf = kind === 'ev' || kind === 'air' || kind === 'hover' ? noiseBuf : bank.get(kind); if (!buf) return null; const b = ctx.createBufferSource(); b.buffer = buf; b.loop = true; b.connect(f); b.start(0, Math.random()); s.push(b);
      if (kind === 'ev' || kind === 'hover') { const q = ctx.createOscillator(), qg = ctx.createGain(); q.type = 'sine'; qg.gain.value = 0.5; q.connect(qg); qg.connect(g); q.start(); s.push(q); f.type = 'bandpass'; }
      E = { ride, s, f, g, p, kind, base: R[1], v: mps, a: 0, cd: 0 }; ENG.set(id, E);
    }
    const t = ctx.currentTime, a = (mps - E.v) / Math.max(dt, 0.004); E.a += (a - E.a) * Math.min(1, dt * 7); E.v = mps; E.cd -= dt; const load = clamp(E.a / 9, -1, 1), v = Math.abs(mps), k = E.kind; let rate, out, cut;
    if (k === 'engine' || k === 'moped') { rate = rpmOf(v) * E.base; out = 0.36 + 0.3 * Math.min(1, v / 14) + 0.3 * Math.max(0, load) - 0.14 * Math.max(0, -load); cut = 380 + v * 55 + Math.max(0, load) * 900; } // nhả ga thì máy dịu xuống, tiếng tối lại
    else if (k === 'ev') { rate = 0.5; out = 0.03 + Math.min(0.06, v * 0.006); cut = 500 + v * 50; E.s[1].frequency.setTargetAtTime(150 + v * 17 * E.base, t, 0.12); }
    else if (k === 'hover') { rate = 0.4; out = 0.07; cut = 420; E.s[1].frequency.setTargetAtTime(196 + Math.sin(t * 2.2) * 9 + v * 3, t, 0.1); }
    else if (k === 'air') { rate = 0.4; out = Math.min(0.13, v * 0.009); cut = 500 + v * 40; }
    else { rate = clamp(0.45 + v / 11, 0.4, 1.7) * E.base; out = Math.min(k === 'wheel' ? 0.6 : 0.4, v * (k === 'wheel' ? 0.055 : 0.036)); cut = k === 'wheel' ? 3600 : 900 + v * 160; }
    if (t - (E.at || 0) > 0.05) { E.at = t; E.s[0].playbackRate.setTargetAtTime(rate, t, 0.09); E.g.gain.setTargetAtTime(out * vol, t, 0.1); E.f.frequency.setTargetAtTime(cut, t, 0.1); E.p.pan.setTargetAtTime(pan, t, 0.1); }
    if (id === 'me' && E.cd <= 0) { if (a < -45 && v < 3) { E.cd = 1.2; api.sfx('bump'); } else if (E.a < -11 && v > 4 && k !== 'air' && k !== 'hover') { E.cd = 1.6; api.sfx('skid'); } } return E;
  }

  // ---------- phần còn lại của đảo gọi vào đây ----------
  const lastSfx = {}, foots = new Map(); let sim = {}, layT = 0, birdT = 2, evT = 6, animalT = 4, inT = 0, wasRide = '';
  const api = {
    at: 0, // lúc phát tiếng gần nhất
    get cfg() { return cfg; }, get cls() { return cls; }, get playing() { return M.cur; }, tracks: TRACKS, names: Object.keys(FX), rides: Object.keys(RIDE), kinds: KIND, bank,
    set(k, v) { if (k === 'sfx') for (const x of ['chr', 'veh', 'ui', 'mini', 'note']) cfg[x] = v; else cfg[k] = v; save(); applyVol(); if (k === 'track') D.reset(); if (cfg.on) unlock(); },
    preset(v) { Object.assign(cfg, v); save(); applyVol(); if (cfg.on) unlock(); },
    // lệnh âm thanh của lớp ({ m, max }) hoặc null khi rời lớp. Chỉ nhân nhỏ lại, thiết lập riêng của em không bị ghi đè
    setClass(v) { const c = readClass(v), a = JSON.stringify(c), b = JSON.stringify(cls); if (a === b) return false; cls = c; applyVol(); return true; },
    // hoạt động của lớp xin tắt nhạc hoặc tắt hết tiếng. Chỉ có tác dụng khi đang trong phòng, không đụng thiết lập riêng của em
    room(v) { const k = v === 'all' ? 2 : v === 'music' ? 1 : 0; if (k === roomQ) return; roomQ = k; applyVol(); },
    unlock, frame(v) { frame = v; tell(); }, onCaption(f) { onCap = f; },
    // pos: chỗ trong cảnh { x, z } hoặc đã tính sẵn { pan, vol }; n: số đi kèm của tiếng bàn chơi
    sfx(name, pos, maxD, n) {
      const f = FX[name]; if (!f) return false; const now = ms(), gap = name === 'hover' ? 110 : KIND[name] && KIND[name][0] === 'ui' ? 60 : 40; if (now - (lastSfx[name] ?? -1e9) < gap) return false; lastSfx[name] = api.at = now;
      if (cfg.cap && onCap && CAPS[name] && (!pos || 'pan' in pos || Math.hypot(pos.x - listener.x, pos.z - listener.z) < (maxD || 28))) onCap(CAPS[name]); // phụ đề hiện cả khi đang tắt tiếng
      const [b, p] = KIND[name] || ['mini', 2]; if (!voice(b, p, pos, maxD || 28, n === undefined ? f : (o, t) => f(o, t, n), TRIM[name] || 1)) return false; if (LONG[name]) api.duck(0.35, LONG[name]); return true;
    },
    duck(k, sec) { if (!ctx) return; duck.k = k; duck.until = ctx.currentTime + sec; level(B.music.gain, G.music * busOn('music') * duck.music * k, 0.06); },
    animal(kind, pos) { if (ANIMAL[kind]) voice('amb', 1, pos, 34, (g, t) => { const h = ctx.createGain(); h.gain.value = 0.7; h.connect(g); ANIMAL[kind](h, t); }); },
    note(midi, pos, inst = 'piano') { voice('chr', 2, pos, 40, (g, t) => N(inst, midi, t, g, 0.8)); },
    // các chỗ cũ gọi bằng tần số: đổi ra nốt và chơi bằng marimba, kalimba thay cho tiếng bíp
    tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.15) { api.at = ms(); voice('ui', 2, null, 0, (g, t) => freqs.forEach((f, i) => N(type === 'sine' ? 'kalimba' : 'marimba', Math.round(69 + 12 * Math.log2(f / 440)), t + i * gap, g, Math.min(0.5, vol * 2.4)))); },
    setListener(x, z, yaw) { listener.x = x; listener.z = z; listener.yaw = yaw; },
    // gọi mỗi khung hình. e: { want, force, rain, wind, shore, stream, fall, park, fire, pc, inside, day, night, ride, mps, jet, ph, step, onGround, swim, surf, others, animals, duck }
    update(dt, e) {
      if (!ctx || (!off && ctx.state !== 'running') || (!off && !live())) return; if (Object.keys(sim).length) e = { ...e, ...sim }; const now = ctx.currentTime; sweep();
      if (duck.until && now > duck.until) { duck.until = 0; duck.k = 1; duck.music = -1; } if ((e.duck ?? 1) !== duck.music) { duck.music = e.duck ?? 1; level(B.music.gain, G.music * busOn('music') * duck.music * duck.k, 0.5); }
      // nhạc: khu vực → chờ cho chắc → chuyển êm. Nghe một bài khu vực 3 phút thì xen một bài cổ điển
      let want = cfg.track !== 'auto' ? cfg.track : e.want; if (cfg.track === 'auto' && !e.force) { if (M.inter && now < M.interEnd) want = M.inter; else { M.inter = null; if (M.cur === want && now - M.since > 200) { const C = Object.keys(TRACKS).filter((k) => TRACKS[k].classic && k !== M.last), id = C[Math.floor(Math.random() * C.length)]; M.inter = M.last = want = id; M.interEnd = now + 2 * TRACKS[id].song.reduce((q, x) => q + x[1], 0) * 60 / TRACKS[id].bpm + 2; } } }
      if (G.music > 0) { const id = D.pick(want, now, !!e.force || cfg.track !== 'auto' || (D.cur && TRACKS[D.cur].game)); if (id) startTrack(id); else if (!M.out && D.cur) startTrack(D.cur); } else if (M.out) stopMusic(0.3);
      if (M.out && Math.abs((M.en ?? 0.6) - (e.step > 0.5 || e.ride ? 1 : 0.55)) > 0.1) { M.en = e.step > 0.5 || e.ride ? 1 : 0.55; if (!M.T.game) M.L.per.gain.setTargetAtTime(M.en, now, 1.5); } // đứng yên thì trống lùi lại, đi thì vào nhịp
      // lớp môi trường, 8 lần mỗi giây là đủ
      layT -= dt; if (layT <= 0) {
        layT = 0.125; const out = e.inside ? 0.35 : 1, dry = 1 - Math.min(1, e.rain * 1.3); if ((e.inside ? 1 : 0) !== inT) { inT = e.inside ? 1 : 0; muffle.frequency.setTargetAtTime(inT ? 950 : 20000, now, 0.25); if (room) room.g.gain.setTargetAtTime(inT ? 0.32 : 0, now, 0.3); }
        const L = { sea: 0.06 + 0.94 * e.shore, leaves: (0.16 + 0.5 * e.wind) * (1 - e.shore * 0.6), birds: e.day * dry * (0.35 + 0.65 * (e.park || 0)) * (1 - e.shore * 0.7), stream: e.stream || 0, fall: e.fall || 0, cricket: e.night * dry * (1 - e.shore * 0.6), fire: e.fire, pcfan: e.pc || 0, rain: e.rain * (e.inside ? 0.6 : 1), roof: e.inside ? e.rain : 0 };
        for (const k in LAY) setLayer(k, (k === 'pcfan' || k === 'roof' ? 1 : out) * L[k]);
      }
      // xe của em và nhiều nhất hai xe gần nhất
      drive('me', e.ride, e.mps, dt, 1, 0); const near = tier ? (e.others || []) : [], seen = new Set(['me']); let nv = 0;
      if (e.ride !== wasRide) { if (e.ride && !e.game) { const k = (RIDE[e.ride] || [])[0]; api.sfx(k === 'engine' || k === 'moped' ? 'carStart' : k === 'wheel' ? 'bikeBell' : 'mount'); } else if (wasRide && !e.ride && !e.game) api.sfx('dismount'); wasRide = e.ride; }
      for (const n of near) {
        const dx = n.x - listener.x, dz = n.z - listener.z, d = Math.hypot(dx, dz);
        if (n.ride && nv < 2 && d < 30) { nv++; seen.add(n.id); drive(n.id, n.ride, n.mps, dt, 0.5 * Math.pow(1 - d / 30, 1.6), clamp((Math.cos(listener.yaw) * dx - Math.sin(listener.yaw) * dz) / 14, -0.8, 0.8)); }
        else if (!n.ride && d < 13 && n.step > 0.2) { const k = strideOf(n.ph); if (foots.get(n.id) !== k) { if (foots.has(n.id)) foot(n.surf || 'grass', 0.55, n, k & 1); foots.set(n.id, k); } }
      }
      for (const id of [...ENG.keys()]) if (!seen.has(id)) drive(id, '', 0, dt, 0, 0); if (foots.size > 12) foots.clear();
      // chân em chạm đất đúng lúc hoạt ảnh đặt chân xuống
      const k = strideOf(e.ph || 0); if (!e.ride && e.step > 0.2 && e.onGround && !e.swim && foots.get('me') !== k) foot(e.surf, clamp(0.5 + e.step * 0.4, 0.5, 1.15), null, k & 1); foots.set('me', k);
      if (e.jet) voice('veh', 1, null, 0, (g, t) => noise(t, 0.09, g, 0.12, 'bandpass', 700, 0.8, 0.02));
      // tiếng lẻ quanh em, thưa và ngẫu nhiên
      const spot = (r) => { const a = Math.random() * 6.283; return { x: listener.x + Math.sin(a) * r, z: listener.z + Math.cos(a) * r }; };
      if (!SAMP.birds) { birdT -= dt; if (birdT <= 0) { birdT = 2 + Math.random() * 5; if (e.day > 0.5 && e.rain < 0.3 && !e.inside && G.amb) chirp((Math.random() - 0.5) * 1.6, 0.03 + Math.random() * 0.03); } }
      evT -= dt; if (evT <= 0) { evT = 7 + Math.random() * 11; if (e.pc) api.sfx('typing', spot(7), 20); else if (!e.inside) { if (e.shore > 0.3 && e.day > 0.4 && e.rain < 0.4) api.sfx('gull', spot(16), 34); else if ((e.stream || 0) > 0.15 && (e.night > 0.5 || e.rain > 0.3)) api.sfx('frog', spot(9), 24); else if (e.wind > 0.4) api.sfx('rustle', spot(8), 22); } }
      animalT -= dt; if (animalT <= 0 && e.animals && e.animals.length) { animalT = 3 + Math.random() * 5; const a = e.animals[Math.floor(Math.random() * e.animals.length)]; api.animal(a.kind, a.pos); }
      if (off) schedule();
    },
    // ---------- cho công cụ và kiểm thử ----------
    sim(v) { sim = v || {}; }, solo(b, v) { if (v === undefined) delete solo[b]; else solo[b] = v; applyVol(); }, get muted() { return G.silent; }, get gains() { return G; },
    tapNode() { return tap; }, busNode: (b) => B[b], context: () => ctx, ready: (kinds, insts) => (init() ? bank.warm(kinds, insts) : Promise.resolve()), layer: (k, v) => ctx && setLayer(k, v), stopAll() { if (!ctx) return; for (const q of V) { q.out.gain.cancelScheduledValues(0); q.out.gain.setTargetAtTime(0, ctx.currentTime, 0.01); q.end = ctx.currentTime + 0.1; } stopMusic(0.1); D.reset(); },
    stats: () => ({ state: ctx ? ctx.state : 'none', voices: V.length, max: MAXV, sources: alive, made, layers: Object.keys(lay), engines: ENG.size, ends: V.map((q) => +(q.end - (ctx ? ctx.currentTime : 0)).toFixed(1)), track: M.cur, timer: !!M.timer, waiting: old.length, tier, bank: bank.stats }),
  };
  return api;
}

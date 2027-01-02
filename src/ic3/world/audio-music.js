// Nhạc của đảo: bản nhạc, giai điệu tự soạn theo hợp âm, câu nhạc ngắn. audio.js lo phần phát.
import { JINGLE } from './seasons.js';
export const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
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
// chủ đề của đảo, viết riêng cho IT Island (16 ô nhịp 4/4)
const MAIN = [[67, 1], [64, 0.5], [67, 0.5], [69, 1], [67, 1], [64, 1], [62, 0.5], [64, 0.5], [60, 2], [62, 1], [64, 0.5], [67, 0.5], [69, 1], [72, 1], [67, 3], [0, 1],
  [67, 1], [64, 0.5], [67, 0.5], [69, 1], [67, 1], [64, 1], [62, 0.5], [60, 0.5], [62, 2], [60, 1], [62, 0.5], [64, 0.5], [67, 1], [64, 1], [60, 3], [0, 1],
  [69, 1.5], [72, 0.5], [69, 1], [67, 1], [64, 1], [67, 1], [64, 2], [65, 1.5], [69, 0.5], [67, 1], [65, 1], [62, 3], [0, 1],
  [67, 1], [64, 0.5], [67, 0.5], [69, 1], [67, 1], [64, 1], [62, 0.5], [64, 0.5], [60, 2], [62, 1], [64, 0.5], [62, 0.5], [60, 1], [55, 1], [60, 3], [0, 1]];
const CHUA = [[62, 3], [65, 1], [67, 2], [65, 2], [62, 4], [0, 4], [60, 2], [62, 2], [65, 3], [67, 1], [69, 4], [0, 4], [72, 2], [69, 2], [67, 3], [65, 1], [67, 4], [0, 4], [65, 2], [62, 1], [60, 1], [62, 4], [0, 8]];
const TET = [[72, 1], [74, .5], [76, .5], [74, 1], [72, 1], [69, 1], [72, 1], [67, 1.5], [64, .5], [62, .5], [64, .5], [67, 1], [69, .5], [72, .5], [69, 1], [67, 2], [64, 1], [0, 1], [72, 1], [74, .5], [76, .5], [79, 1], [76, 1], [74, 1], [72, .5], [69, .5], [72, 1.5], [0, .5], [69, .5], [72, .5], [74, 1], [76, .5], [74, .5], [69, 1], [67, 1.5], [64, .5], [60, 1.5], [0, .5],
  [76, 1], [79, 1], [81, .5], [79, .5], [76, 1], [74, .5], [76, .5], [79, 1], [74, 1.5], [0, .5], [72, .5], [74, .5], [76, .5], [79, .5], [76, 1], [72, 1], [74, 1.5], [72, .5], [69, 1.5], [0, .5], [79, 1], [76, .5], [74, .5], [72, 1], [69, 1], [67, 1], [69, .5], [72, .5], [74, 1.5], [72, .5], [69, .5], [67, .5], [64, 1], [62, 1], [67, 1], [72, 3], [0, 1]].map(([n, b]) => [n && n - 12, b]);
// ngũ cung Việt, viết riêng cho bàn Ô ăn quan (8 ô nhịp)
const DINH = [[62, 1], [64, 0.5], [67, 0.5], [69, 1.5], [67, 0.5], [71, 1], [69, 0.5], [67, 0.5], [64, 2], [67, 1], [69, 0.5], [71, 0.5], [74, 1], [71, 0.5], [69, 0.5], [67, 3], [0, 1], [71, 1], [74, 0.5], [71, 0.5], [69, 1], [67, 1], [64, 0.5], [67, 0.5], [69, 1], [64, 1], [62, 1], [64, 1], [67, 0.5], [64, 0.5], [62, 1], [59, 1], [62, 3], [0, 1]];
export const TRACKS = {
  morning: { name: 'Buổi sáng trên đảo', gain: 1.1, bpm: 104, root: 60, scale: MAJ, prog: [0, 4, 5, 3], lead: 'marimba', comp: 'uke', beat: 'shaker', bass: 'pop' },
  farm: { name: 'Nông trại vui vẻ', gain: 0.9, bpm: 116, root: 67, scale: MAJ, prog: [0, 3, 0, 4], lead: 'whistle', comp: 'strum', beat: 'country', bass: 'walk' },
  beach: { name: 'Gió biển', gain: 1.22, bpm: 94, root: 65, scale: MAJ, prog: [0, 5, 1, 4], lead: 'steel', comp: 'uke', beat: 'conga', bass: 'reggae' },
  sunset: { name: 'Chiều hoàng hôn', gain: 1.16, bpm: 84, root: 62, scale: MAJ, prog: [0, 5, 3, 4], lead: 'bell', comp: 'pad', beat: 'soft', bass: 'long' },
  night: { name: 'Đêm đầy sao', gain: 1.14, bpm: 68, root: 57, scale: MIN, prog: [0, 5, 2, 6], lead: 'musicbox', comp: 'pad', beat: 'none', bass: 'long' },
  rain: { name: 'Ngày mưa', gain: 1.41, bpm: 76, root: 64, scale: MIN, prog: [0, 3, 6, 2], lead: 'piano', comp: 'arp', beat: 'none', bass: 'long' },
  xmas: { name: 'Jingle Bells (Giáng sinh)', gain: 0.79, bpm: 132, root: 60, scale: MAJ, prog: [0, 0, 0, 0, 3, 0, 1, 4, 0, 0, 0, 0, 3, 0, 4, 0], lead: 'bell', comp: 'strum', beat: 'shaker', bass: 'pop', song: JINGLE },
  teacher: { name: 'Tri ân thầy cô (20/11)', gain: 1.22, bpm: 78, root: 62, scale: MAJ, prog: [0, 5, 3, 4], lead: 'musicbox', comp: 'arp', beat: 'soft', bass: 'long' },
  // nhạc cổ điển / dân gian đã hết bản quyền (phạm vi công cộng) – giai điệu chép lại, IT Island tự phối & chơi bằng WebAudio
  ode: { name: 'Hoan ca – Beethoven (1824)', gain: 0.89, classic: true, bpm: 100, root: 60, scale: MAJ, prog: [0, 4, 0, 4, 0, 4, 0, 0, 4, 0, 4, 4, 0, 4, 0, 0], lead: 'bell', comp: 'uke', beat: 'soft', bass: 'pop', song: PD.ode },
  twinkle: { name: 'Ngôi sao lấp lánh – dân ca Pháp', gain: 0.97, classic: true, bpm: 96, root: 60, scale: MAJ, prog: [0, 3, 3, 4, 0, 4, 0, 4, 0, 3, 3, 4], lead: 'musicbox', comp: 'arp', beat: 'none', bass: 'long', song: PD.twinkle },
  canon: { name: 'Canon cung Rê – Pachelbel', gain: 1.04, classic: true, bpm: 132, root: 62, scale: MAJ, prog: [0, 4, 5, 2, 3, 0, 3, 4], lead: 'piano', comp: 'arp', beat: 'none', bass: 'long', song: PD.canon },
  grieg: { name: 'Buổi sáng – phỏng theo Grieg (1875)', gain: 0.33, classic: true, bpm: 92, root: 60, scale: MAJ, prog: [0, 0, 3, 0], lead: 'whistle', comp: 'pad', beat: 'none', bass: 'long', song: PD.grieg },
  turkish: { name: 'Hành khúc Thổ Nhĩ Kỳ – Mozart', gain: 1.06, classic: true, bpm: 112, root: 57, scale: MIN, prog: [0], lead: 'piano', comp: 'none', beat: 'none', bass: 'none', song: PD.turkish },
  festival: { name: 'Lễ hội sân khấu', gain: 0.83, bpm: 122, root: 62, scale: MAJ, prog: [0, 4, 5, 3], lead: 'synth', comp: 'stab', beat: 'dance', bass: 'octave' },
  // ---------- 2.15: nhạc riêng cho từng khu, từng hoạt động ----------
  main: { name: 'Đảo Rùa Đồng', gain: 0.99, bpm: 100, root: 60, scale: MAJ, prog: [0, 5, 3, 4, 0, 4, 0, 0, 3, 0, 3, 4, 0, 5, 4, 0], lead: 'marimba', comp: 'uke', beat: 'shaker', bass: 'pop', pad: true, song: MAIN },
  plaza: { name: 'Quảng trường', gain: 1.14, bpm: 108, root: 62, scale: MAJ, prog: [0, 3, 4, 3], lead: 'steel', comp: 'strum', beat: 'conga', bass: 'pop' },
  school: { name: 'Sân trường', gain: 1.02, bpm: 102, root: 65, scale: MAJ, prog: [0, 4, 5, 3], lead: 'glock', comp: 'arp', beat: 'soft', bass: 'walk' },
  library: { name: 'Góc học bài', gain: 0.83, bpm: 74, root: 60, scale: MAJ, prog: [3, 2, 1, 4], sev: true, swing: 0.22, lead: 'vibraphone', comp: 'epiano', beat: 'lofi', bass: 'lofi', calm: true },
  race: { name: 'Đường đua Bo Mạch', gain: 0.77, bpm: 148, root: 62, scale: MAJ, prog: [0, 3, 5, 4], lead: 'xylo', comp: 'stab', beat: 'dance', bass: 'octave', game: true },
  quiz: { name: 'Đấu trường kiến thức', gain: 0.8, bpm: 118, root: 57, scale: MIN, prog: [0, 5, 2, 6], lead: 'marimba', comp: 'pulse', beat: 'tick', bass: 'octave', game: true },
  // ---------- 2.27: chùa, quán, làng, rạp, Tết. Giai điệu chùa và Tết phỏng theo bản nháp của Gemini, phối lại bằng nhạc cụ có sẵn ----------
  chua: { name: 'Sân chùa', gain: 0.92, bpm: 56, root: 50, scale: MIN, prog: [0, 0, 3, 0, 6, 3, 0, 0], lead: 'whistle', comp: 'pad', beat: 'none', bass: 'long', calm: true, song: CHUA },
  quan: { name: 'Quán Rùa', gain: 0.84, bpm: 82, root: 65, scale: MAJ, prog: [3, 2, 1, 0], sev: true, swing: 0.2, lead: 'kalimba', comp: 'epiano', beat: 'lofi', bass: 'lofi', calm: true },
  soi: { name: 'Đêm trăng làng Sói', gain: 1.02, bpm: 70, root: 52, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], lead: 'vibraphone', comp: 'pad', beat: 'none', bass: 'long' },
  rap: { name: 'Sảnh rạp', gain: 0.78, bpm: 116, root: 63, scale: MAJ, prog: [0, 5, 1, 4], sev: true, swing: 0.24, lead: 'vibraphone', comp: 'epiano', beat: 'soft', bass: 'walk' },
  phim: { name: 'Nhạc nền phim', gain: 0.55, bpm: 104, root: 60, scale: MAJ, prog: [0, 3, 1, 4], lead: 'xylo', comp: 'pulse', beat: 'soft', bass: 'pop' },
  // ---------- 2.30: nhạc bàn chơi, giai điệu viết riêng ----------
  ban_ty: { name: 'Một vòng thế giới', gain: 0.9, bpm: 112, root: 65, scale: MAJ, prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'marimba', comp: 'strum', beat: 'shaker', bass: 'walk' },
  ban_bai: { name: 'Ván bài vui', gain: 0.62, bpm: 126, root: 62, scale: MAJ, prog: [0, 5, 1, 4], sev: true, swing: 0.24, lead: 'vibraphone', comp: 'epiano', beat: 'soft', bass: 'walk' },
  ban_quan: { name: 'Sỏi rơi sân đình', gain: 0.43, bpm: 88, root: 62, scale: MAJ, prog: [0, 0, 5, 0, 3, 4, 0, 0], lead: 'whistle', comp: 'arp', beat: 'tet', bass: 'long', song: DINH },
  ban_co: { name: 'Nước cờ thong thả', gain: 1.6, bpm: 72, root: 60, scale: MAJ, prog: [0, 2, 3, 4], sev: true, lead: 'kalimba', comp: 'arp', beat: 'none', bass: 'long', calm: true },
  tet: { name: 'Xuân về trên đảo', gain: 0.84, bpm: 118, root: 60, scale: MAJ, prog: [0, 5, 1, 4, 0, 4, 5, 0, 0, 4, 0, 5, 0, 5, 4, 0], lead: 'harp', comp: 'strum', beat: 'tet', bass: 'pop', pad: true, song: TET },
  loading: { name: 'Chuẩn bị', gain: 1.24, bpm: 92, root: 67, scale: MAJ, prog: [0, 3], lead: 'kalimba', comp: 'none', beat: 'none', bass: 'long', game: true },
};
// câu nhạc ngắn cho lúc thắng, lên cấp…: [nhạc cụ, nốt, phách, độ to]. Một phách = 0,125 giây
export const STING = {
  victory: [['harp', 60, 0, 0.5], ['harp', 64, 0.6, 0.5], ['harp', 67, 1.2, 0.5], ['marimba', 72, 2, 0.6], ['marimba', 72, 3.4, 0.5], ['marimba', 72, 4, 0.5], ['marimba', 76, 5, 0.6], ['glock', 79, 6.6, 0.4], ['strings', 60, 5, 0.35], ['strings', 64, 5, 0.35], ['strings', 67, 5, 0.35], ['glock', 84, 8.4, 0.45], ['harp', 72, 8.4, 0.5], ['bass', 36, 0, 0.5], ['bass', 43, 5, 0.5], ['bass', 48, 8.4, 0.55]],
  achieve: [['harp', 67, 0, 0.45], ['harp', 71, 0.7, 0.45], ['harp', 74, 1.4, 0.45], ['glock', 79, 2.2, 0.4], ['glock', 83, 3.2, 0.35], ['strings', 55, 1.6, 0.3], ['strings', 62, 1.6, 0.3]],
  level: [['marimba', 60, 0, 0.55], ['marimba', 67, 0.9, 0.55], ['marimba', 72, 1.8, 0.6], ['kalimba', 76, 2.7, 0.5], ['glock', 84, 3.6, 0.42], ['glock', 88, 4.4, 0.32], ['strings', 60, 1.8, 0.35], ['strings', 67, 1.8, 0.35], ['bass', 36, 1.8, 0.5]],
  soft: [['kalimba', 72, 0, 0.4], ['kalimba', 69, 1.6, 0.36], ['kalimba', 67, 3.2, 0.36]],
};
// tạo giai điệu: 4 câu nhạc (A, A', B, C) mỗi câu 1 ô nhịp 16 nốt móc kép, hợp với hợp âm của ô nhịp đó
export function composeMelody(T, key) {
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
export const degToMidi = (T, d, oct = 0) => { const n = ((d % 7) + 7) % 7, o = Math.floor(d / 7); return T.root + T.scale[n] + 12 * (o + oct); };


// Vườn hoa: dữ liệu hoa + công thức lớn (tách riêng, không phụ thuộc three.js → kiểm thử được bằng node)
export const FLOWERS = {
  daisy: { name: 'Hoa cúc', icon: '🌼', time: 60, head: '#ffffff', core: '#ffc928', h: 0.42 },
  tulip: { name: 'Hoa tulip', icon: '🌷', time: 90, head: '#ff4f7b', core: '#ffd1dc', h: 0.5 },
  lavender: { name: 'Oải hương', icon: '🪻', time: 100, head: '#9c6bff', core: '#7e4fe0', h: 0.55 },
  rose: { name: 'Hoa hồng', icon: '🌹', time: 120, head: '#e3203f', core: '#a3122a', h: 0.5 },
  sunflower: { name: 'Hướng dương', icon: '🌻', time: 150, head: '#ffc400', core: '#5a3a12', h: 0.95 },
};
export const WET_MS = 3 * 60 * 1000;
export const DRY = 0.35; // một lần tưới giữ ẩm 3 phút; đất khô thì lớn 35% tốc độ

// tiến độ 0..1 (thuần, để kiểm thử): cộng phần thời gian đất còn ẩm với tốc độ 1, phần đất khô với tốc độ DRY
export function grow(p, now, time = FLOWERS[p.f].time * 1000) {
  const dt = Math.max(0, now - p.lt), wet = Math.max(0, Math.min(now, p.wu || 0) - p.lt);
  return Math.min(1, p.g + (wet + (dt - wet) * DRY) / time);
}
export const stageOf = (g) => (g >= 1 ? 2 : g >= 0.15 ? 1 : 0); // 0 mới trồng · 1 đang lớn · 2 nở hoa


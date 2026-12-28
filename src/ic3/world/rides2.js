// Vật liệu xe: ảnh môi trường (phòng studio) để sơn, crôm, kính phản chiếu như xe thật; world.js gọi setRideEnv khi khởi động
import * as THREE from 'three';
const ENV = { tex: null, mats: new Set(), day: 1 };
export function setRideEnv(tex) { ENV.tex = tex; for (const m of ENV.mats) { m.envMap = tex; m.needsUpdate = true; } }
export const env = (m, k = 1) => { m.envMap = ENV.tex; m.envMapIntensity = k * ENV.day; m.userData.envK = k; ENV.mats.add(m); return m; };
// ảnh môi trường là phòng studio sáng: ban đêm phải giảm phản chiếu, không thì xe trông như tự phát sáng
ENV.day = 1;
export function setRideDay(day) {
  const k = 0.08 + 0.92 * day; if (Math.abs(k - ENV.day) < 0.02) return; ENV.day = k;
  for (const m of ENV.mats) m.envMapIntensity = (m.userData.envK ?? 1) * k;
}
export const rideDay = () => ENV.day; // 0,08 đêm → 1 ngày
export const dropEnv = (m) => { ENV.mats.delete(m); m.dispose(); };
export const paint = (c) => env(new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 }), 1);

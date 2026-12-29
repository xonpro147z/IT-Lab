// Giữ 60 khung/giây ở MỌI mức đồ hoạ: chọn "Đẹp" hay "Nhẹ" chỉ đổi điểm bắt đầu và trần chất lượng;
// máy không kịp thì tự hạ dần (độ nét → hậu kỳ → bóng → cỏ → tầm nhìn).
// createGov không đụng tới 3D nên thử được bằng test/unit/perf.test.js.

// pr: trần độ nét | post: 2 đủ hậu kỳ, 1 rút gọn, 0 tắt | sh: mấy khung tính bóng một lần (0 = tắt) | det: cỏ, hoa | far: tầm sương | npc: tầm vẽ người (m)
export const LEVELS = [
  { pr: 2, post: 2, sh: 2, det: 1, far: 1, npc: 46 },
  { pr: 1.5, post: 2, sh: 2, det: 1, far: 1, npc: 46 },
  { pr: 1.25, post: 1, sh: 2, det: 1, far: 1, npc: 46 },
  { pr: 1, post: 1, sh: 3, det: 0.75, far: 1, npc: 42 },
  { pr: 1, post: 0, sh: 3, det: 0.6, far: 0.9, npc: 38 },
  { pr: 0.85, post: 0, sh: 4, det: 0.45, far: 0.8, npc: 34 },
  { pr: 0.75, post: 0, sh: 0, det: 0.3, far: 0.7, npc: 30, lite: true },
  { pr: 0.62, post: 0, sh: 0, det: 0.2, far: 0.56, npc: 26, lite: true },
  { pr: 0.5, post: 0, sh: 0, det: 0.1, far: 0.46, npc: 22, lite: true },
];
// [mức bắt đầu, mức đẹp nhất được phép] theo lựa chọn và sức máy
// weak: máy yếu thật. Máy khoẻ chọn "Nhẹ" vẫn bắt đầu nét (pr 1), không kịp mới hạ như mọi mức
// touch: máy tính bảng, điện thoại. Vẽ thẳng, không hậu kỳ; mức 0, 1 chỉ thêm điểm ảnh mà mắt không thấy khác nên không dùng
export const rangeOf = (pref, weak, tiny, touch) => (touch && pref === 'high' ? [2, 2] : touch && pref !== 'low' && !weak ? [3, 2] : pref === 'high' ? [1, 0] : pref === 'low' ? (!weak ? [4, 4] : [tiny ? 6 : 5, 5]) : tiny ? [6, 4] : weak ? [5, 4] : [1, 1]);

// Bậc thấp nhất được tự hạ tới. Em đã chọn Đẹp thì không hạ tới mức mờ, mất bóng: máy tính dừng ở bậc 3, máy cảm ứng ở bậc 5
export const floorOf = (pref, touch) => (pref === 'high' ? (touch ? 5 : 3) : LEVELS.length - 1);

// Nhịp vẽ: bỏ bớt khung theo SỐ LẦN màn hình quét, không theo mili giây. Màn 75, 90, 100 Hz không chia đều được cho 60:
// bỏ khung ở đó làm nhịp tụt còn 45–50 và bộ điều tốc tưởng máy yếu, hạ hình tới mờ (lỗi của bản 2.24.2).
// Trả về null: bỏ khung này | số ms để chấm điểm tốc độ (nhịp 30 là cố ý nên coi như đủ nhanh, trừ khi chậm hẳn).
export function createPace() {
  let raf = 0, last = 0, p = 16.7, n = 0;
  return (now, slow) => {
    const d = now - raf; raf = now; if (d > 2 && d < 100) p += (d - p) * 0.05;
    const goal = slow ? 1000 / 30 : 1000 / 60, every = Math.max(1, Math.floor(goal / p + 0.1)), ms = now - last; if (++n < every && ms < goal - 2 && ms >= 0) return null;
    n = 0; last = now; return slow ? (ms < 50 ? 16 : ms / 2) : ms;
  };
}

// Màn cảm ứng nhỏ mà dày điểm ảnh: cùng một mức thì vẽ nét hơn, miễn tổng số điểm ảnh không quá màn Full HD của mức đó và không quá 2 triệu (iPad nóng máy)
export const touchPr = (pr, w, h, dpr) => Math.min(dpr, pr * Math.min(w * h < 5e5 ? 1.6 : 1.35, Math.max(1, Math.sqrt(2073600 / (w * h)))), Math.sqrt(2e6 / (w * h)));

// Chỉ dò mức trong ~15 giây đầu, xong thì ĐỨNG YÊN: đổi mức giữa lúc chơi làm hình nhảy và máy khựng.
// Sau đó chỉ hạ khi tụt hẳn dưới ~42 hình/giây suốt 3 giây, và không bao giờ tự nâng trong cùng một lần chơi.
// Máy dư sức lâu (easy) → world.js nhớ lại để lần vào sau thử đẹp hơn một bậc.
export function createGov({ start, best = 0, worst = LEVELS.length - 1, now = 0, locked = false }) {
  const BAD = 18.2, OK = 17.6, DROP = 24; // ms mỗi khung; 60 khung/giây = 16,7
  let lv = start, sum = 0, n = 0, top = 0, t = now, rest = now + 1500, good = 0, calm = 0, settled = false, first = null, last = now, slow = false;
  const go = (to) => { lv = to; sum = n = top = good = calm = 0; last = t; rest = t + 700; return lv; };
  return {
    get level() { return lv; }, get locked() { return locked; }, get settled() { return settled; }, get slow() { return slow; }, get easy() { return !locked && lv > best && calm > 90000; },
    // gọi mỗi khung với ms giữa hai khung; trả về mức mới khi cần đổi, không thì null
    tick(ms) {
      t += ms; if (locked || ms > 250 || t < rest) return null; // vừa mở lại cửa sổ, đang nạp cảnh, vừa đổi mức: bỏ qua
      sum += ms; n++; top = Math.max(top, ms); if (sum < (settled ? 3000 : 800)) return null;
      const avg = n > 8 ? (sum - top) / (n - 1) : sum / n, span = sum; sum = n = top = 0; // bỏ khung chậm nhất: một lần dịch shader không phải là máy yếu
      if (settled) { slow = lv >= worst && avg > DROP; calm = avg <= OK ? calm + span : 0; return avg > DROP && t - last > 20000 && lv < worst ? go(lv + 1) : null; }
      if (avg <= BAD) { if (++good >= 3) settled = true; return null; }
      good = 0; if (!first) first = { lv, avg };
      if (lv >= worst) { settled = true; if (first.lv < worst && avg > first.avg * 0.92) { locked = true; return go(first.lv); } return null; } // hạ hết cỡ vẫn thế → không phải do đồ hoạ (màn 30 Hz, máy đang bận): trả lại hình đẹp
      const to = Math.min(worst, lv + (avg > 40 ? 3 : avg > 26 ? 2 : 1)), r = go(to); if (t - now > 15000) settled = true; return r;
    },
  };
}

// Các khung 3D nhỏ (kéo co, leo núi, phòng ở, tủ đồ, tháo lắp máy…): chỉ cần chỉnh độ nét và bóng.
// Gọi mỗi khung trước khi vẽ; nơi gọi tự setSize khi độ nét đổi (hàm trả về true).
export function autoRes(rr, { max = 2, low = !!globalThis.THL_LOW, onShadow } = {}) {
  const steps = [max, 1.25, 1, 0.75, 0.55].map((x) => Math.min(globalThis.devicePixelRatio || 1, x)).filter((x, i, a) => !i || x < a[i - 1] - 0.01);
  const start = low ? Math.min(steps.length - 1, Math.max(0, steps.findIndex((x) => x <= 1))) : 0, end = steps.length; // mức cuối: độ nét thấp nhất và tắt bóng
  const g = createGov({ start, best: start, worst: end }); let last = 0;
  const set = (lv) => { rr.setPixelRatio(steps[Math.min(lv, steps.length - 1)]); if (onShadow) onShadow(lv < end); };
  set(start);
  return (now) => { const ms = now - last, first = !last; last = now; if (first || ms <= 0) return false; const lv = g.tick(ms); if (lv === null) return false; set(lv); return true; };
}

// Tủ đồ, trạm xe: mở lại nhiều lần thì dùng lại đúng một bộ vẽ (tạo mới mỗi lần là phải biên dịch lại shader → chờ lâu).
// slot: thẻ canvas trong cửa sổ vừa dựng; được thay bằng canvas của bộ vẽ.
const STAGES = new Map();
export const stageInfo = () => [...STAGES].map(([k, r]) => [k, r.info.memory.geometries, r.info.memory.textures, r.info.programs.length]); // cho kiểm thử bộ nhớ
export function stage(THREE, name, slot) {
  let r = STAGES.get(name); if (!r) STAGES.set(name, (r = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: !globalThis.THL_LOW, alpha: true, powerPreference: 'high-performance' })));
  const c = r.domElement; c.id = slot.id; c.className = slot.className; c.removeAttribute('style'); c.onpointerdown = c.onpointermove = c.onpointerup = c.onclick = c.onwheel = null; slot.replaceWith(c); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = false; r.outputColorSpace = THREE.SRGBColorSpace; r.setRenderTarget(null); r.setScissorTest(false); return r;
}
// trả bộ nhớ của một cảnh dùng nhờ bộ vẽ chung; hình và vật liệu đánh dấu dùng chung (kit, keep) thì để lại
export function clearStage(sc) { const kept = new Set(); sc.traverse((o) => { if (o.userData.kit || o.userData.keep) for (const m of [].concat(o.material || [])) kept.add(m); }); sc.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } if (!o.geometry || o.userData.kit || o.userData.keep) return; o.geometry.dispose(); for (const m of [].concat(o.material)) if (m && !kept.has(m)) { if (m.map && m.map.isCanvasTexture) m.map.dispose(); m.dispose(); } }); sc.clear(); }

// ---- Đèn điểm: Three.js tính mọi đèn cho từng điểm ảnh, kể cả đèn đang tắt. Cảnh có hơn 10 đèn → chỉ giữ 2 đèn thật,
// mỗi lúc gán cho 2 đèn sáng gần nhất. Mã cũ vẫn chỉnh intensity / vị trí trên đèn gốc như trước.
export function createLightPool(THREE, scene, max = 2) {
  const pool = Array.from({ length: max }, () => { const l = new THREE.PointLight('#fff', 0, 1, 2); l.userData.pool = true; scene.add(l); return l; });
  let list = [], at = 0; const v = new THREE.Vector3();
  const shown = (o) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
  const scan = () => { list = []; scene.traverse((o) => { if (o.isPointLight && !o.userData.pool) { o.layers.disableAll(); list.push(o); } }); };
  return {
    scan,
    update(now, eye) {
      if (now - at > 1500) { at = now; scan(); } // thú cưng, đồ trang trí theo mùa thêm đèn sau
      const c = []; for (const l of list) { if (l.intensity <= 0.01 || !shown(l)) continue; l.getWorldPosition(v); const d = v.distanceTo(eye); if (d < 70 + (l.distance || 0)) c.push([l.intensity * (l.distance || 20) / (6 + d), l, v.x, v.y, v.z]); }
      c.sort((a, b) => b[0] - a[0]);
      pool.forEach((p, i) => { const s = c[i]; if (!s) { p.intensity = 0; return; } const l = s[1]; p.position.set(s[2], s[3], s[4]); p.color.copy(l.color); p.intensity = l.intensity; p.distance = l.distance; p.decay = l.decay; });
    },
  };
}

// ---- Gộp khối một màu: màu chuyển vào đỉnh nên hàng trăm khối khác màu vẽ chung một lần.
// Chỉ nhận vật liệu gắn userData.plain (mat() dùng chung, không phát sáng, không trong suốt, không ai đổi màu về sau).
const BAKED = new Map();
export const plainKey = (m) => (m.userData.plain ? [m.userData.plain, m.roughness.toFixed(1), m.flatShading, m.side].join('|') : '');
export function bakedMat(m) {
  const k = plainKey(m); if (!BAKED.has(k)) { const c = m.clone(); c.color.set('#ffffff'); c.vertexColors = true; c.userData = { baked: true }; if (Object.hasOwn(m, 'onBeforeCompile')) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } /* không có thì đừng gán: mức nhẹ dựa vào đó để đổi sang vật liệu rẻ */ BAKED.set(k, c); }
  return BAKED.get(k);
}
// gộp danh sách [geometry, matrix, color] thành một hình có chỉ số
export function mergeColored(THREE, list) {
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0;
  for (const [g, mx, c] of list) {
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, flip = mx.determinant() < 0; nm.getNormalMatrix(mx);
    for (let i = 0; i < n; i++) { const j = (o + i) * 3; v.fromBufferAttribute(P, i).applyMatrix4(mx); pos[j] = v.x; pos[j + 1] = v.y; pos[j + 2] = v.z; if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm); if (c) v.normalize(); /* c rỗng: độ dài pháp tuyến = độ dài lông (mascot.js) */ nor[j] = v.x; nor[j + 1] = v.y; nor[j + 2] = v.z; } if (c) { col[j] = c.r; col[j + 1] = c.g; col[j + 2] = c.b; } }
    if (!c) col.set(g.attributes.color.array.subarray(0, n * 3), o * 3); // không đưa màu: giữ màu tô sẵn từng đỉnh
    const m = g.index ? g.index.count : n; for (let i = 0; i < m; i++) { const k = flip ? i - (i % 3) + 2 - (i % 3) : i; idx[q + i] = o + (g.index ? g.index.getX(k) : k); }
    o += n; q += m;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setIndex(new THREE.BufferAttribute(idx, 1)); G.computeBoundingSphere(); return G;
}

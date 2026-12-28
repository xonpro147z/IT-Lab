// Nạp cảnh theo vùng quanh nhân vật: vào đảo chỉ nạp chỗ em đang đứng, đi tới đâu nạp tiếp tới đó (gần trước, xa sau).
// Vật chưa nạp xong thì ẩn bằng layers (không đụng tới visible, vì mái nhà, trang trí… đang dùng visible) nên không bao giờ
// phải dừng hình chờ card đồ hoạ. Vật nằm ngoài tầm nhìn của camera cũng ẩn để đỡ lượt vẽ.
const TEX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap'];
// camera nhìn từ trên xuống nên chỉ thấy tới một khoảng nhất định; góc nhìn thấp (ngắm cảnh, chụp ảnh) thì thấy tới chân trời
export function viewRange(pitch, dist, fovDeg) { const a = pitch - (fovDeg * Math.PI) / 360; return a < 0.15 ? 1e9 : Math.max(40, ((Math.sin(pitch) * dist) / Math.tan(a) - Math.cos(pitch) * dist + 25) * 1.25); }

export function createStream(THREE, { renderer, scene, camera, target = null, all = true }) {
  const v = new THREE.Vector3(), items = [], seen = new Set(), done = new Set(); let at = -1e9, queue = [], unCull = [], beat = 0;
  const mats = (o) => [].concat(o.material), key = (o) => mats(o).map((m) => m.uuid).join() + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh + !!o.receiveShadow;
  const ready = (o) => mats(o).every((m) => { const p = renderer.properties.get(m).currentProgram; return !p || p.isReady(); });
  const compile = (list) => { const rt = renderer.getRenderTarget(); renderer.setRenderTarget(target); try { renderer.compile({ traverse: (f) => list.forEach(f), traverseVisible() {} }, camera, scene); } finally { renderer.setRenderTarget(rt); } for (const o of list) done.add(key(o)); };
  const add = (o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || !o.layers.mask) return; let r = 1;
    if (o.isSprite) r = 3; else { if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); } else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; r = s.radius * o.matrixWorld.getMaxScaleOnAxis(); }
    items.push({ o, r, c: o.isSprite ? null : (o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).center, big: !(r < 70) || !o.frustumCulled || (o.isSkinnedMesh && !(r < 20)), warm: false, d: 0 }); o.layers.mask = 0;
  };
  const dist = (i, eye) => { if (i.big) return 0; if (i.c) v.copy(i.c).applyMatrix4(i.o.matrixWorld); else v.setFromMatrixPosition(i.o.matrixWorld); return Math.max(0, Math.hypot(v.x - eye.x, v.z - eye.z) - i.r); };
  const show = (i) => { i.warm = true; i.o.layers.mask = 1; };
  const uncull = (o) => { if (o.frustumCulled) { o.frustumCulled = false; unCull.push(o); } }; // vẽ một khung dù ngoài màn hình → hình được đưa sẵn lên card
  const restore = () => { for (const o of unCull) o.frustumCulled = true; unCull = []; };
  return {
    items, restore, get left() { return queue.length; },
    // lần đầu: chỉ biên dịch và nạp những gì ở quanh chỗ đứng; quá giờ thì vào luôn, phần chưa xong hiện dần trong tick()
    // full: dịch luôn shader của cả đảo lúc còn màn chờ. iPad, điện thoại dịch chậm, để tới lúc chơi thì khựng liên tục
    async start(eye, range, wait = 5000, onPart = () => {}, full = 0) {
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) range *= 0.55; // card không dịch song song được: vào với vùng nhỏ hơn
      scene.updateMatrixWorld(true); scene.traverse(add); const near = items.filter((i) => dist(i, eye) < range); compile(near.map((i) => i.o));
      for (const t0 = performance.now(); performance.now() - t0 < wait && !near.every((i) => ready(i.o));) { onPart(near.filter((i) => ready(i.o)).length / (near.length || 1)); await new Promise((r) => setTimeout(r, 25)); }
      if (full) {
        const par = renderer.extensions.has('KHR_parallel_shader_compile'), L = items.filter((i) => !done.has(key(i.o)) || !par), t0 = performance.now(), link = (o) => mats(o).forEach((m) => { const p = renderer.properties.get(m).currentProgram; if (p) p.getUniforms(); }); let n = 0, y = t0;
        for (const i of L) { n++; if (!done.has(key(i.o))) compile([i.o]); if (!par) link(i.o); /* không có dịch song song: bắt card dịch xong ngay tại đây */ if (performance.now() - y > 60) { onPart(n / L.length); await new Promise((r) => setTimeout(r, 0)); y = performance.now(); } if (y - t0 > full) break; }
        while (par && performance.now() - t0 < full && !L.every((i) => ready(i.o))) { onPart(L.filter((i) => ready(i.o)).length / L.length); await new Promise((r) => setTimeout(r, 60)); }
      }
      for (const i of near) if (ready(i.o)) { show(i); uncull(i.o); }
    },
    // mỗi khung, trước khi vẽ
    tick(now, eye, range, small = 0) { // small: vật nhìn nhỏ hơn cỡ này (bán kính / khoảng cách) thì khỏi vẽ
      restore();
      if (now - at > 250) { at = now; queue = []; for (const i of items) { i.d = dist(i, eye); if (i.warm) i.o.layers.mask = i.d < range && (i.big || i.r > small * (i.d + i.r)) ? 1 : 0; else if (all || i.d < range + 35) queue.push(i); } queue.sort((a, b) => a.d - b.d); }
      const urgent = queue.length && queue[0].d < range + 10; if (!queue.length || (!urgent && ++beat % 3)) return; // vật ở xa: nạp thong thả
      const t0 = performance.now(); let bytes = 0, k = 0;
      for (let n = 0; n < (urgent ? 24 : 4) && k < queue.length && performance.now() - t0 < 2.5; n++) {
        const i = queue[k], o = i.o;
        if (!done.has(key(o))) { const m = key(o); compile([o]); done.add(m); return; } // một shader mỗi khung, biên dịch ở luồng riêng của card
        if (!ready(o)) { k++; continue; }
        const t = mats(o).flatMap((m) => TEX.map((x) => m[x])).find((x) => x && x.image && !x.isRenderTargetTexture && !seen.has(x)); if (t) { seen.add(t); renderer.initTexture(t); return; }
        const g = o.geometry; if (g && !seen.has(g)) { seen.add(g); for (const a in g.attributes) bytes += g.attributes[a].array ? g.attributes[a].array.byteLength : 0; }
        queue.splice(k, 1); show(i); uncull(o); if (i.d >= range) at = Math.min(at, now - 200); if (bytes > 400000) return;
      }
    },
  };
}

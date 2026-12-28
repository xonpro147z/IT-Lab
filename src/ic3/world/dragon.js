// Rồng vàng uốn trên cầu sang Đảo Học đường: đầu quay về đảo chính, thân uốn sóng trên các vòm, bấm E ở đầu cầu để gọi rồng phun lửa rồi phun nước.
// Mọi khối tĩnh được gộp chung với đảo (mergeStatic), chỉ các hạt lửa / nước là chuyển động.
import * as THREE from 'three';
import { BRIDGE } from './school.js';

export function buildDragon(W, { root, dyn, mesh, mat, label }) {
  const [ax, az] = BRIDGE.a, [bx, bz] = BRIDGE.b, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), H = L / 2;
  const g = new THREE.Group(); g.position.set((ax + bx) / 2, 0, (az + bz) / 2); g.rotation.y = ang; root.add(g); // z âm: đảo chính, z dương: Đảo Học đường
  const spine = (t) => new THREE.Vector3(Math.sin(t * Math.PI * 4) * 0.55, 6.1 + Math.cos(t * Math.PI * 5) * 1.05 + (t > 0.9 ? (t - 0.9) * 22 : 0), -H + 5.5 + t * (L - 10)); // đuôi vểnh lên
  const h0 = spine(0), hd = new THREE.Group(); hd.position.set(h0.x, h0.y + 0.35, h0.z - 0.9); hd.rotation.x = 0.12; g.add(hd);
  if (W.arch) { // rồng dựng bằng Blender (tools/blender-architecture/park.py, cùng đường sống lưng): vảy, vây, mắt sáng về đêm
    W.arch.at('rong', g.position.x, 0, g.position.z, ang); for (const z of [-14.4, -4.8, 4.8, 14.4]) W.arch.at('rong_vom', g.position.x + Math.sin(ang) * z, 0, g.position.z + Math.cos(ang) * z, ang);
  } else {
    const gold = mat('#ffc23d'), belly = mat('#ffe9a8'), mane = mat('#ff7a2f'), cream = mat('#fff1d6'), white = mat('#ffffff'), ink = mat('#2b2140'), red = mat('#e8415a');
    const pts = [...Array(33)].map((_, i) => spine(i / 32)), curve = new THREE.CatmullRomCurve3(pts), R = (t) => 1.02 * (t < 0.12 ? 0.8 + t * 1.7 : 1 - Math.pow((t - 0.12) / 0.88, 2.2) * 0.86);
    const body = (r, dy, m, seg) => { const n = 72, G = new THREE.TubeGeometry(curve, n, 1, seg), P = G.attributes.position, c = new THREE.Vector3(); for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const k = R(i / n) * r; for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; P.setXYZ(q, c.x + (P.getX(q) - c.x) * k, c.y + dy * R(i / n) + (P.getY(q) - c.y) * k, c.z + (P.getZ(q) - c.z) * k); } } G.computeVertexNormals(); mesh(G, m, 0, 0, 0, g); };
    body(1, 0, gold, 10); body(0.86, -0.26, belly, 8);
    const tan = new THREE.Vector3(), at = new THREE.Vector3(); // vây lưng
    for (let i = 1; i < 26; i++) { const t = i / 26; curve.getPointAt(t, at); curve.getTangentAt(t, tan); const r = R(t), f = mesh(new THREE.ConeGeometry(0.34 * r + 0.1, 1.0 * r + 0.3, 5), mane, at.x, at.y + r * 1.15, at.z, g); f.rotation.x = Math.atan2(-tan.y, 1) + 0.45; f.scale.x = 0.45; }
    // vòm đỡ thân: chân ở ngoài lan can, giữa cầu đi lại thoải mái
    for (const z of [-14.4, -4.8, 4.8, 14.4]) { const a = mesh(new THREE.TorusGeometry(3.2, 0.2, 8, 24, Math.PI), cream, 0, 0.2, z, g); a.scale.y = 1.5; for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.9, 10), gold, s * 3.2, 0.4, z, g); mesh(new THREE.SphereGeometry(0.34, 10, 8), mane, s * 3.2, 1.0, z, g); } }
    // chân rồng quắp lấy hai vòm
    for (const z of [-14.4, 4.8]) for (const s of [-1, 1]) { const leg = mesh(new THREE.CapsuleGeometry(0.26, 1.3, 4, 8), gold, s * 1.15, 5.0, z, g); leg.rotation.z = s * 0.75; for (let k = -1; k < 2; k++) mesh(new THREE.ConeGeometry(0.1, 0.36, 6), white, s * 1.75 + k * 0.17, 4.35, z + 0.12, g).rotation.x = Math.PI; }
    // cờ đuôi nheo hai bên
    ['#ff6b81', '#ffd043', '#54b6ff', '#7ed957'].forEach((c, i) => { const z = -19 + i * 12.6; for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), cream, s * 3.05, 1.9, z, g); const f = mesh(new THREE.ConeGeometry(0.42, 1.3, 3), mat(c), s * 3.05, 3.2, z + 0.7, g); f.rotation.x = Math.PI / 2; f.scale.x = 0.12; } });
    // ---- đầu ----
    const add = (G, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(G, m, x, y, z, hd); o.scale.set(sx, sy, sz); return o; }, ball = new THREE.SphereGeometry(1, 20, 14);
    add(ball, gold, 0, 0.15, 0, 1.45, 1.25, 1.35); add(ball, gold, 0, -0.1, -1.5, 1.0, 0.62, 1.15); add(ball, belly, 0, -1.0, -1.05, 0.86, 0.32, 1.15).rotation.x = -0.32; add(ball, red, 0, -0.68, -1.15, 0.7, 0.2, 0.95).rotation.x = -0.2;
    for (const s of [-1, 1]) {
      add(ball, white, s * 0.66, 0.72, -0.98, 0.46, 0.52, 0.32); add(ball, ink, s * 0.62, 0.72, -1.25, 0.23, 0.3, 0.12); add(ball, white, s * 0.55, 0.85, -1.36, 0.08, 0.1, 0.05); add(ball, gold, s * 0.42, 0.3, -2.45, 0.26, 0.24, 0.24);
      for (let k = 0; k < 3; k++) add(new THREE.ConeGeometry(0.12, 0.34, 6), white, s * (0.72 - k * 0.12), -0.52, -1.25 - k * 0.5).rotation.x = Math.PI;
      const horn = new THREE.CatmullRomCurve3([[0.5, 1.1, 0.1], [0.85, 1.9, 0.6], [0.8, 2.6, 1.4]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))); add(new THREE.TubeGeometry(horn, 10, 0.17, 7), cream, 0, 0, 0); add(ball, cream, s * 0.8, 2.6, 1.4, 0.17, 0.17, 0.17);
      const wh = new THREE.CatmullRomCurve3([[0.75, 0.05, -2.1], [1.7, 0.4, -2.5], [2.3, -0.4, -2.1], [2.9, 0.1, -1.5]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))); add(new THREE.TubeGeometry(wh, 16, 0.07, 5), mane, 0, 0, 0);
    }
    for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2, c = add(new THREE.ConeGeometry(0.42, 1.7, 6), k % 2 ? mane : mat('#ffa03f'), Math.sin(a) * 1.35, 0.2 + Math.cos(a) * 1.25, 0.75); c.lookAt(hd.localToWorld(new THREE.Vector3(Math.sin(a) * 3.2, 0.2 + Math.cos(a) * 3.1, 2.6))); c.rotateX(Math.PI / 2); } // bờm
  }

  // ---- lửa và nước: hạt mềm tính hẳn trên card đồ hoạ, một lượt vẽ, không thêm nguồn sáng ----
  const N = globalThis.THL_LOW ? 110 : 340, DUR = 10, par = new THREE.Group(); par.position.copy(g.position); par.rotation.copy(g.rotation); dyn.add(par);
  const G = new THREE.InstancedBufferGeometry(), sd = new Float32Array(N * 4); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); G.setIndex([0, 1, 2, 0, 2, 3]); G.instanceCount = N;
  for (let i = 0; i < N; i++) { sd[i * 4] = (i * 0.618034) % 1; sd[i * 4 + 1] = Math.sin(i * 7.3); sd[i * 4 + 2] = Math.cos(i * 4.1); sd[i * 4 + 3] = (i * 0.37) % 1; } G.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 4));
  const U = { q: { value: 0 }, o: { value: new THREE.Vector3(hd.position.x, hd.position.y - 0.55, hd.position.z - 2.3) }, fire: { value: 1 }, nt: { value: 0 } }, mk = (fire) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, premultipliedAlpha: true,
    vertexShader: `attribute vec4 sd; uniform float q, fire; uniform vec3 o; varying vec2 vU; varying float vA, vK, vS;
      void main() { float life = fire > 0.5 ? 0.95 : 1.25, a = fract(q / life + sd.x), T = a * life, born = q - T, on = fire > 0.5 ? step(0.0, born) * step(born, 3.6) : step(4.5, born) * step(born, ${(DUR - 1.4).toFixed(1)});
        vec3 p = o; float sp = fire > 0.5 ? 9.5 : 10.5, w = fire > 0.5 ? 0.12 + a * 1.5 : 0.08 + a * 1.1; p.x += sd.y * w + sin(q * 9.0 + sd.x * 40.0) * a * 0.25; p.z -= sp * T * (1.0 - 0.25 * a) * (0.85 + 0.3 * sd.w); p.y += sd.z * w * 0.7 + (fire > 0.5 ? 2.2 * T * T : 4.0 * T - 5.6 * T * T);
        float s = fire > 0.5 ? mix(0.34, 1.35, a) * (0.7 + 0.6 * sd.w) : (sd.w > 0.35 ? 0.06 + 0.07 * sd.w : mix(0.4, 1.1, a)); vU = position.xy; vA = a; vK = sd.w; vS = sd.x * 6.283 + q * 2.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); mv.xy += position.xy * s * on; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float fire; varying vec2 vU; varying float vA, vK, vS;
      void main() { float r = length(vU); if (r > 1.0) discard; float an = atan(vU.y, vU.x) + vS; 
        if (fire > 0.5) { float e = 1.0 - smoothstep(0.15, 0.75 + 0.2 * sin(an * 3.0) * sin(an * 5.0 + 1.0), r), k = vA + r * 0.35; vec3 c = mix(vec3(1.0, 0.93, 0.62), vec3(1.0, 0.74, 0.16), smoothstep(0.05, 0.35, k)); c = mix(c, vec3(1.0, 0.45, 0.06), smoothstep(0.35, 0.95, k)); e *= 0.8 * (1.0 - smoothstep(0.6, 1.0, vA)); gl_FragColor = vec4(c, e); }
        else if (vK > 0.35) { float h = smoothstep(0.75, 0.2, length(vU - vec2(-0.25, 0.3))); gl_FragColor = vec4(mix(vec3(0.12, 0.62, 0.78), vec3(0.93, 1.0, 1.0), 0.35 + 0.65 * h), (1.0 - smoothstep(0.75, 1.0, r)) * 0.9 * (1.0 - smoothstep(0.85, 1.0, vA))); }
        else gl_FragColor = vec4(0.86, 0.97, 1.0, (1.0 - smoothstep(0.0, 1.0, r)) * 0.34 * (1.0 - vA));
        gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(2.2));
        #include <colorspace_fragment>
        float a0 = gl_FragColor.a; gl_FragColor.rgb *= a0; if (fire > 0.5) gl_FragColor.a = a0 * mix(0.45, 0.9, vA); // lửa: ruột sáng rực, rìa đục dần nên giữa trưa vẫn rõ
      }` });
  const MF = mk(true), MW = mk(false), fx = new THREE.Mesh(G, MF); fx.frustumCulled = false; fx.visible = false; fx.renderOrder = 6; par.add(fx);
  let t0 = -99, now = 0, slot = 0;
  const show = () => { if (now - t0 < DUR) return false; t0 = now; return true; };
  W.updaters.push((t) => {
    now = t; const s = Math.floor(Date.now() / 600000); if (s !== slot) { if (slot && (W.fireLight || 0) > 0.3) show(); slot = s; } // buổi tối cứ 10 phút rồng tự diễn, theo giờ máy nên cả lớp thấy cùng lúc
    const q = t - t0; if (q > DUR) { if (fx.visible) fx.visible = false; return; } fx.visible = true; const f = q < 4.55; U.q.value = q; U.fire.value = f ? 1 : 0; fx.material = f ? MF : MW;
  });
  label('dragon', 'Cầu Rồng', '🐉', g.position.x, 11.5, g.position.z);
  const ex = ax + (bx - ax) * 0.05, ez = az + (bz - az) * 0.05;
  W.triggers.push({ id: 'dragon', x: ex, z: ez, r: 3.4, fy: BRIDGE.y, pr: { ic: '🐉', t: 'Cầu Rồng', s: 'Rồng phun lửa rồi phun nước. Buổi tối rồng tự diễn 10 phút một lần', b: 'Gọi rồng' }, fn: () => { if (show() && W.onDragon) W.onDragon(); } });
  W.dragon = { show };
}

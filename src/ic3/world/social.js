// IT Island – gặp bạn bè: thấy các bạn cùng lớp đang ở trên đảo, biểu cảm, câu nói soạn sẵn, đập tay, tặng quà.
// Trong phòng máy: đi qua máy giáo viên (mạng LAN). Ở nhà: qua Firebase (nếu thầy cô đã bật), mỗi đảo tối đa 12 bạn.
export const CHAT = ['Xin chào! 👋', 'Chơi cùng không?', 'Đi ôn luyện nào! 📚', 'Giỏi quá! 👏', 'Cảm ơn bạn! 💖', 'Đợi mình với!', 'Ra Nông trại nhé 🥕', 'Thi Đấu trường không? ⚔️', 'Xem bộ đồ mới của mình nè ✨', 'Haha 😂', 'Cố lên! 💪', 'Hẹn gặp lại! 👋'];
export const EMOTES = [['wave', '👋', 'Vẫy tay'], ['dance', '💃', 'Nhảy'], ['clap', '👏', 'Vỗ tay'], ['heart', '❤️', 'Bắn tim'], ['cheer', '🙌', 'Ăn mừng'], ['sad', '😢', 'Buồn']];

export function createSocial(C) {
  const { THREE, scene } = C;
  const others = new Map(); // id -> { id, n, c, L, av, tgt, face, st, bubbleAt, lastSeen }
  let synced = false, via = 'off', busy = false, timer = 0, interval = 1, outbox = [], lastLookSent = '', lookSentAt = 0, visible = true, failN = 0;
  const known = {};
  const sameLook = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function makeRemote(p) {
    const av = C.makeAvatar(p.L || {}, { name: p.n, cls: p.c }); scene.add(av);
    const o = { id: p.id, n: p.n, c: p.c, L: p.L || {}, av, tgt: new THREE.Vector3(p.st.x, p.st.y || 0, p.st.z), face: p.st.f || 0, st: p.st, chatT: p.st.ch ? p.st.ch[1] : 0, ride: '', pose: p.st.p, noteT: Math.max(0, ...(p.st.nt || []).map((n) => n[1])) };
    av.position.copy(o.tgt); av.rotation.y = o.face;
    C.tagFor(av, C.esc(p.n), false); others.set(p.id, o); return o;
  }
  function dropRemote(o) { C.dropTag(o.av); scene.remove(o.av); C.disposeAvatar(o.av); others.delete(o.id); }

  async function sync() {
    if (busy || !C.api || !C.api.worldSync) return; busy = true;
    const me = C.getMe(); if (!me) { busy = false; return; }
    const lookStr = JSON.stringify(me.look), now = Date.now();
    const sendLook = lookStr !== lastLookSent || now - lookSentAt > 20000;
    const req = { id: me.id, n: me.name, c: me.class, st: C.getState(), ev: outbox.splice(0), known };
    if (sendLook) { req.L = me.look; lastLookSent = lookStr; lookSentAt = now; }
    let r; try { r = await C.api.worldSync(req); } catch { r = { ok: false, via: 'off' }; }
    busy = false;
    if (!r || !r.ok) { via = (r && r.via) || 'off'; failN++; interval = Math.min(6, 1 + failN); if (via === 'off') for (const o of [...others.values()]) dropRemote(o); return; }
    failN = 0; via = r.via; interval = via === 'lan' ? 0.25 : 1.0;
    const seen = new Set();
    for (const p of r.players || []) {
      if (!p || !p.id || !p.st) continue; seen.add(p.id);
      if (p.L) known[p.id] = p.lv || 1;
      let o = others.get(p.id);
      if (o && p.L && !sameLook(p.L, o.L)) { const keep = o; dropRemote(keep); o = null; }
      if (!o) { if (!p.L) { delete known[p.id]; continue; } o = makeRemote(p); if (synced && C.audio) C.audio.sfx('join', o.tgt, 40); }
      o.n = p.n; o.st = p.st; o.tgt.set(p.st.x, p.st.y || 0, p.st.z); o.lastSeen = now;
      if (p.st.fw && p.st.fw.n !== o.fwN) { if (o.fwN !== undefined && C.onFireworks) C.onFireworks(p.st.fw.x, p.st.fw.z); o.fwN = p.st.fw.n; } else if (o.fwN === undefined) o.fwN = p.st.fw ? p.st.fw.n : 0;
      if (p.st.ch && p.st.ch[1] !== o.chatT) { o.chatT = p.st.ch[1]; showBubble(o, CHAT[p.st.ch[0]] || ''); C.audio && C.audio.sfx('pop', o.tgt); }
      if (p.st.p !== o.pose) { o.pose = p.st.p; if (C.audio && ['wave', 'dance', 'clap', 'heart', 'cheer', 'sad', 'highfive'].includes(o.pose)) C.audio.sfx(o.pose, o.tgt); }
      if (p.st.nt && C.audio) { const fresh = p.st.nt.filter((n) => n[1] > o.noteT); if (fresh.length) { const t0 = fresh[0][1]; fresh.forEach((n) => setTimeout(() => C.audio.note(n[0], o.av.position), Math.min(1500, n[1] - t0))); o.noteT = fresh[fresh.length - 1][1]; } }
    }
    for (const o of [...others.values()]) if (!seen.has(o.id)) { delete known[o.id]; dropRemote(o); }
    synced = true;
    for (const ev of r.ev || []) C.onEvent(ev, others.get(ev.from));
  }
  function showBubble(o, text) { if (!text) return; C.bubble(o.av, text); }

  function update(dt) {
    timer -= dt; if (timer <= 0) { timer = interval; sync(); }
    const myPos = C.myPos();
    let shown = 0;
    const list = [...others.values()].sort((a, b) => a.av.position.distanceToSquared(myPos) - b.av.position.distanceToSquared(myPos));
    for (const o of list) {
      const av = o.av, u = av.userData, st = o.st;
      const near = visible && shown < 24 && av.position.distanceTo(myPos) < 90; av.visible = near; if (near) shown++;
      const before = av.position.clone();
      if (av.position.distanceTo(o.tgt) > 12) av.position.copy(o.tgt); else av.position.lerp(o.tgt, Math.min(1, dt * (via === 'lan' ? 10 : 4)));
      let d = (st.f || 0) - av.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); av.rotation.y += d * Math.min(1, dt * 8);
      const mps = before.distanceTo(av.position) / Math.max(dt, 1e-3);
      u.speed = Math.min(1.4, mps / 7.5); u.mps = mps; u.pose = st.p || 'idle'; u.fly = !!st.fl; u.groundY = st.g || 0;
      const rideKind = st.r || ''; if (rideKind !== o.ride) { o.ride = rideKind; C.setRiding(av, !!rideKind); }
      if (near) C.animate(av, dt);
    }
  }
  return {
    update,
    send(to, type, data) { outbox.push({ to, type, data }); timer = Math.min(timer, 0.05); },
    nearest(maxD = 4) { const p = C.myPos(); let best = null, bd = maxD; for (const o of others.values()) { const d = o.av.position.distanceTo(p); if (d < bd && o.av.visible) { bd = d; best = o; } } return best; },
    rooms() { return [...others.values()].filter((o) => o.st && o.st.rm).map((o) => ({ id: o.id, n: o.n, rm: o.st.rm })); },
    list() { return [...others.values()].map((o) => ({ id: o.id, n: o.n, x: o.av.position.x, z: o.av.position.z })); },
    get(id) { return others.get(id); },
    setVisible(v) { visible = v; },
    get via() { return via; },
    get count() { return others.size; },
  };
}

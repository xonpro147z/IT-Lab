// Học sinh NPC trên Đảo Học đường: đi dạo, ngồi học trong lớp, ngồi máy ở Phòng tin học, đá bóng, cổ vũ trên khán đài.
// Đến gần bấm E để trò chuyện – các bạn chào hỏi và nhắc mẹo ôn IC3.
import * as THREE from 'three';
import { makeAvatar, randomLook, animate } from './avatar.js';

const NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hoa', 'Huy', 'Khánh', 'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'My', 'Nam', 'Ngân', 'Nhi', 'Phúc', 'Quân', 'Quỳnh', 'Tâm', 'Thảo', 'Trang', 'Trí', 'Tú', 'Vy', 'Yến', 'Khoa', 'Bảo', 'Duy', 'Hân', 'Kiệt', 'Ngọc', 'Phát'];
const TIPS = [
  'Bạn làm bài kiểm tra IC3 hôm nay chưa? Đạt 850 điểm là mở khoá game ở Phòng tin học đó! 🎮',
  'Mẹo: Ctrl + S để lưu tệp thật nhanh 💾', 'Ctrl + Z để hoàn tác thao tác vừa làm nè ↩️', 'Ctrl + C sao chép, Ctrl + V dán – nhớ nha!',
  'Mật khẩu mạnh cần chữ hoa, chữ thường, số và ký hiệu 🔐', 'Đừng bấm vào đường link lạ trong email nha! 🎣', 'RAM là bộ nhớ tạm – tắt máy là mất dữ liệu trong RAM.',
  'CPU là “bộ não” của máy tính 🧠', 'Tệp .docx là Word, .xlsx là Excel, .pptx là PowerPoint 📄', 'Nhớ sao lưu dữ liệu thường xuyên nhé ☁️',
  'Lên lầu 3 ngắm cảnh đi, đẹp lắm! 🌅', 'Chiều nay ra sân lớn đá bóng không? ⚽', 'Góc lắp ráp ở Phòng tin học vui lắm, thử tháo máy xem! 🛠️',
  'Thư viện ở tầng trệt, cạnh Văn phòng đó 📖', 'Ném rổ: bấm đúng lúc kim vào ô xanh là vào! 🏀', 'Phím Windows + L để khoá máy khi rời chỗ 🔒',
  'Cầu thang ở hai đầu dãy nhà nha bạn 🪜', 'Thông tin cá nhân không nên đăng công khai lên mạng 🙅',
  '🤫 Nghe đồn có 5 ngôi sao bí mật giấu quanh hai đảo… tìm đủ là bắn được PHÁO HOA buổi tối đó!', '🤫 Mình thấy có gì lấp lánh ở thư viện, sau mấy kệ sách…', '🐬 Đứng ở bãi biển phía tây hay thấy cá heo nhảy lắm!', '🐋 Ngoài khơi xa có cá voi phun nước, bạn thấy chưa?', '🌈 Trời “cầu vồng” thì nhìn về phía ngược mặt trời nha!',
];
const HI = ['Chào bạn! 👋', 'Hi bạn ơi! 😄', 'Xin chào! Bạn lớp nào thế?', 'Ê, chơi cùng không? 🙌'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createNPCs(C) {
  const { W, nav, P } = C; const list = []; let names = [...NAMES].sort(() => Math.random() - 0.5), ni = 0;
  const v = new THREE.Vector3();
  function make(kind, o = {}) {
    const look = randomLook(); look.back = 'none'; look.aura = 'none'; look.ride = 'none'; look.wear = Math.random() < 0.6 ? 'on' : 'off'; if (Math.random() < 0.75) { look.hat = 'none'; look.acc = 'none'; }
    if (Math.random() < 0.7) { look.top = 'uniform'; look.topColor = '#ffffff'; look.print = 'none'; look.bottomColor = pick(['#1a237e', '#263238', '#0d47a1', '#37474f']); }
    if (kind === 'foot') { look.top = 'jersey'; look.topColor = o.team > 0 ? '#e53935' : '#1e88e5'; look.hat = 'none'; look.wear = 'on'; }
    const name = names[ni++ % names.length], cls = o.cls || `Lớp ${6 + Math.floor(Math.random() * 4)}${'ABCDEF'[Math.floor(Math.random() * 6)]}`;
    const av = makeAvatar(look, { name, cls }); (o.grp || C.scene).add(av); av.userData.pose = 'idle';
    const n = { i: list.length, kind, av, name, cls, x: 0, z: 0, y: 0, face: 0, wait: Math.random() * 4, path: null, speed: 2.3 + Math.random() * 0.9, poseT: 0, talkT: 0, hiT: 0, ...o };
    C.tagFor(av, `${C.esc(name)} <small style="opacity:.7">${C.esc(n.cls)}</small>`, false);
    n.trig = { id: 'npc', i: n.i, x: 0, z: 0, r: 1.7, fy: 0 }; W.triggers.push(n.trig);
    list.push(n); return n;
  }
  const seatAt = (n, s, pose) => { n.x = s.x; n.z = s.z; n.y = s.y - 0.86; n.face = s.face; n.av.userData.pose = pose; n.trig.x = s.x + Math.sin(s.face) * -0.2; n.trig.z = s.z; n.trig.fy = s.y - 0.52; for (const t of W.triggers) if ((t.id === 'seat' && t.i === s.i) || (t.id === 'pc' && t.i === s.pc)) t.off = true; };

  // --- đi dạo ---
  const spots = W.npcSpots || [];
  for (let k = 0; k < 16 && spots.length; k++) { const n = make('walk'); const s = spots[(k * 7) % spots.length]; n.x = s[0] + Math.random(); n.z = s[1] + Math.random(); }
  // --- ngồi học trong lớp (rải ở các tầng) ---
  const cs = [...(W.classSeats || [])].sort(() => Math.random() - 0.5).slice(0, 11);
  for (const c of cs) { const s = W.seats[c.si], room = (W.storeyRooms || []).find((r) => r.w === (c.w || 0) && r.k === c.k && s.x > r.x0 && s.x < r.x1); const n = make('sit', { grp: W.wings && W.wings[c.w || 0].groups[c.k], cls: room ? room.name.replace(/^[^A-Za-zÀ-ỹ]+/, '') : '', storey: c.k }); seatAt(n, s, 'sit'); }
  // --- ngồi máy trong Phòng tin học ---
  const pcs = [...(W.pcs || [])].sort(() => Math.random() - 0.5).slice(0, 7);
  for (const p of pcs) { const n = make('pc'); seatAt(n, { x: p.x, z: p.z, y: p.y, face: p.face, pc: p.i }, 'piano'); n.pc = p.i; }
  // --- cổ vũ trên khán đài ---
  const st = [...(W.standSeats || [])].sort(() => Math.random() - 0.5).slice(0, 4);
  for (const si of st) { const n = make('fan'); seatAt(n, W.seats[si], 'sit'); }
  // --- đá bóng ở sân lớn: 2 đội đỏ – xanh ---
  const F = (W.fields || [])[1];
  if (F) for (const [team, role] of [[1, 'atk'], [1, 'def'], [-1, 'atk'], [-1, 'def']]) { const n = make('foot', { team, role, F }); n.x = F.x - team * (role === 'atk' ? 3 : 9); n.z = F.z + (Math.random() - 0.5) * 6; n.speed = 4.2 + Math.random() * 0.8; }

  function face(n, tx, tz, dt) { const a = Math.atan2(tx - n.x, tz - n.z); let d = a - n.face; d = Math.atan2(Math.sin(d), Math.cos(d)); n.face += d * Math.min(1, dt * 8); }
  function moveTo(n, tx, tz, sp, dt) { const dx = tx - n.x, dz = tz - n.z, L = Math.hypot(dx, dz); if (L < 0.05) return true; const s = Math.min(L, sp * dt); n.x += (dx / L) * s; n.z += (dz / L) * s; face(n, tx, tz, dt); n.mv = sp; return L < 0.3; }

  // buổi tối: vài bạn rủ nhau ra ngồi quanh lửa trại, sáng ra lại đi chơi
  const seatTrig = (si) => W.triggers.find((q) => q.id === 'seat' && q.i === si);
  function campLogic(n, dt) {
    const night = C.night ? C.night() : 0, u = n.av.userData;
    if (n.camp === undefined) {
      if (night < 0.35 || !W.campSeats || (n.campCool = (n.campCool || Math.random() * 6) - dt) > 0) return false;
      if (list.filter((m) => m.camp !== undefined).length >= Math.min(5, W.campSeats.length - 2)) { n.campCool = 20; return false; }
      const si = W.campSeats.find((k) => !list.some((m) => m.camp === k) && !(seatTrig(k) || {}).off); if (si === undefined) return false;
      const s = W.seats[si]; n.camp = si; n.campSt = 'go'; n.path = nav.find(n.x, n.z, s.x - Math.sin(s.face) * 1.1, s.z - Math.cos(s.face) * 1.1) || [[s.x - Math.sin(s.face) * 1.1, s.z - Math.cos(s.face) * 1.1]]; n.speed = 3.2; return true;
    }
    const s = W.seats[n.camp];
    if (n.campSt === 'go') { const w = n.path && n.path[0]; if (w) { if (moveTo(n, w[0], w[1], n.speed, dt)) n.path.shift(); } else { n.campSt = 'sit'; n.x = s.x; n.z = s.z; n.y = s.y - 0.86; n.face = s.face; u.pose = 'sit'; const tg = seatTrig(n.camp); if (tg) tg.off = true; } return true; }
    if (night < 0.25) { const tg = seatTrig(n.camp); if (tg) tg.off = false; n.camp = undefined; n.campCool = 5; n.y = 0; n.x -= Math.sin(s.face) * 1.1; n.z -= Math.cos(s.face) * 1.1; u.pose = 'idle'; n.wait = 1; n.path = null; return true; }
    if (n.poseT <= 0 && Math.random() < dt * 0.04) { u.pose = 'clap'; n.poseT = 2; }
    if (n.poseT <= 0 && u.pose !== 'sit') u.pose = 'sit';
    return true;
  }
  function update(dt, t, opts = {}) {
    const balls = C.balls ? C.balls() : [];
    for (const n of list) {
      n.mv = 0; const u = n.av.userData; n.talkT -= dt; n.hiT -= dt;
      const dp = Math.hypot(P.pos.x - n.x, P.pos.z - n.z);
      if (n.hold) { const h = n.hold, dx = h.at[0] - n.x, dz = h.at[1] - n.z, d = Math.hypot(dx, dz), s = h.snap ? d : Math.min(d, Math.min(14, d * 9) * dt); if (d > 0.02) { n.x += (dx / d) * s; n.z += (dz / d) * s; } n.y = h.y; n.path = null; n.mv = h.mps; if (n.poseT <= 0) { n.face = h.f; u.pose = h.pose; } } /* đang nắm tay người chơi */
      else if (n.kind === 'walk' && campLogic(n, dt)) { /* đang ở lửa trại */ }
      else if (n.kind === 'walk') {
        if (n.talkT > 0) { face(n, P.pos.x, P.pos.z, dt); }
        else if (n.path && n.path.length) { const w = n.path[0]; if (moveTo(n, w[0], w[1], n.speed, dt)) n.path.shift(); if (!n.path.length) { n.path = null; n.wait = 3 + Math.random() * 8; } }
        else { n.wait -= dt; if (dp < 4 && n.hiT <= 0) { n.hiT = 25; n.talkT = 1.6; u.pose = 'wave'; n.poseT = 1.4; if (Math.random() < 0.6) C.bubble(n.av, pick(HI)); }
          if (n.wait <= 0) { const s = spots[Math.floor(Math.random() * spots.length)]; n.path = nav.find(n.x, n.z, s[0] + (Math.random() - 0.5) * 2, s[1] + (Math.random() - 0.5) * 2); if (!n.path) n.wait = 2; } }
      } else if (n.kind === 'foot') {
        const F = n.F, B = balls.find((b) => b.F === F);
        if (B && B.sh && dp < 75) { // các bạn thật đang đá chung: bạn máy ra ngoài biên xem, không chắn bóng
          const sx = F.x + n.team * (n.role === 'def' ? 6 : 3), sz = F.z + F.d + 2.2; if (Math.hypot(sx - n.x, sz - n.z) > 0.4) moveTo(n, sx, sz, n.speed, dt); else face(n, B.p.x, B.p.z, dt);
        } else if (B && dp < 75) {
          const gx = F.x + n.team * (F.w + 0.5), gz = F.z, bx = B.p.x, bz = B.p.z, dgx = gx - bx, dgz = gz - bz, dl = Math.hypot(dgx, dgz) || 1, ux = dgx / dl, uz = dgz / dl;
          let tx, tz, sp = n.speed;
          if (n.role === 'def' && Math.sign(bx - F.x) !== -n.team) { const ox = F.x - n.team * (F.w - 3); tx = (ox + bx) / 2; tz = (F.z + bz) / 2; sp *= 0.8; }
          else { const bhx = bx - ux * 0.8, bhz = bz - uz * 0.8, behind = (bx - n.x) * ux + (bz - n.z) * uz; if (behind > 0.2 && Math.hypot(bhx - n.x, bhz - n.z) < 1.2) { tx = bx + ux; tz = bz + uz; sp *= 1.25; } else { tx = bhx - ux * 0.6; tz = bhz - uz * 0.6; } }
          tx = Math.max(F.x - F.w - 1, Math.min(F.x + F.w + 1, tx)); tz = Math.max(F.z - F.d - 1, Math.min(F.z + F.d + 1, tz));
          moveTo(n, tx, tz, sp, dt); if (n.mv < 0.1) face(n, bx, bz, dt);
          if (B.goalT > 2.1 && n.poseT <= 0) { n.poseT = 2; u.pose = Math.sign(B.p.x - F.x) === n.team ? 'cheer' : 'sad'; }
        }
      } else if (n.kind === 'fan') { if (n.poseT <= 0 && Math.random() < dt * 0.05) { u.pose = 'clap'; n.poseT = 2.5; } }
      if (n.poseT > 0) { n.poseT -= dt; if (n.poseT <= 0) u.pose = n.kind === 'sit' || n.kind === 'fan' || (n.camp !== undefined && n.campSt === 'sit') ? 'sit' : n.kind === 'pc' ? 'piano' : 'idle'; }
      if (n.kind !== 'sit' && n.kind !== 'pc' && n.kind !== 'fan') { n.trig.x = n.x; n.trig.z = n.z; }
      // chỉ vẽ khi ở gần và tầng đang hiện
      const vis = !opts.hide && dp < (opts.far || 46) && (!n.grp || n.grp.visible);
      n.av.visible = vis;
      if (vis) { n.av.position.set(n.x, n.y + (W.hAt && !n.hold ? W.hAt(n.x, n.z) : 0), n.z); n.av.rotation.y = n.face; u.speed = n.mv / 7.2; u.mps = n.mv; u.groundY = n.y; animate(n.av, dt); }
    }
  }
  function talk(i) {
    const n = list[i]; if (!n) return;
    n.talkT = 4.5; n.hiT = 25; if (n.kind === 'walk') { n.wait = Math.max(n.wait, 4.5); }
    const u = n.av.userData; if (n.kind === 'walk' || n.kind === 'foot') { u.pose = 'wave'; n.poseT = 1.4; }
    const line = Math.random() < 0.25 ? `${pick(HI)} Mình là ${n.name}, ${n.cls.toLowerCase()}.` : pick(TIPS);
    C.bubble(n.av, line); return n;
  }
  return { list, update, talk, kickers: () => list.filter((n) => n.kind === 'foot' || n.kind === 'walk').map((n) => ({ id: 'npc' + n.i, av: n.av, x: n.x, z: n.z })), get: (i) => list[i] };
}

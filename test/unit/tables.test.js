const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../../src/ic3/world/', f + '.js')).toString('base64'));
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const SIZE = 900; // trạng thái của bàn phải lọt giới hạn 1500 ký tự của Firebase cùng tên người chơi

test('Bài Màu: 200 ván bạn ảo đều kết thúc, luôn đủ 122 lá (vỏ chuối giấu trong chồng không tính), không gửi bài của người khác', async () => {
  const { default: G } = await load('tb-cards');
  for (let s = 1; s <= 200; s++) { const n = 2 + (s % 5), S = G.make(n, seeded(s)); let k = 0; assert.ok(S.hands.every((h) => h.length === 6));
    while (!G.end(S)) { const i = G.turn(S)[0], m = s % 4 ? G.bot(S, i) : k % 5 ? G.bot(S, i) : G.late(S); assert.ok(G.move(S, i, m), 'nước của bạn ảo phải hợp lệ'); const all = [...S.deck, ...S.disc, ...S.hands.flat()]; assert.equal(all.filter((c) => c !== 'xB').length, 122); assert.ok(!S.hands.flat().includes('xB')); assert.ok(++k < 3000); }
    assert.ok(G.end(S).length); assert.ok(JSON.stringify(G.pub(S)).length < SIZE); }
  const S = G.make(3, seeded(9)); assert.ok(!('hands' in G.pub(S)) && !('deck' in G.pub(S))); assert.equal(G.move(S, (S.t + 1) % 3, { a: 'd' }), false); assert.equal(G.move(S, S.t, { a: 'n' }), false); assert.equal(G.move(S, S.t, { a: 'p', k: 99 }), false);
});
test('Bài Màu: +2 dồn được, mất lượt, đảo chiều, chọn màu', async () => {
  const { default: G } = await load('tb-cards'), S = G.make(3, seeded(3)); S.t = 0; S.dir = 1; S.disc = ['r5']; S.col = 'r'; S.hands = [['rD', 'rS', 'rR', 'wC', 'b1'], ['g1', 'g2'], ['g3', 'g4']];
  G.move(S, 0, { a: 'p', k: 0 }); assert.equal(S.hands[1].length, 4); assert.equal(S.t, 2); S.t = 0; G.move(S, 0, { a: 'p', k: 0 }); assert.equal(S.t, 2); S.t = 0; G.move(S, 0, { a: 'p', k: 0 }); assert.equal(S.dir, -1); assert.equal(S.t, 2);
  S.t = 0; assert.equal(G.move(S, 0, { a: 'p', k: 0, c: 'zz' }), false); assert.ok(G.move(S, 0, { a: 'p', k: 0, c: 'b' })); assert.equal(S.col, 'b');
  const Q = G.make(3, seeded(3)); Object.assign(Q, { t: 0, dir: 1, disc: ['r5'], col: 'r', hands: [['rD', 'b1'], ['gD', 'r2', 'g2'], ['g3', 'g4']] }); G.move(Q, 0, { a: 'p', k: 0 }); assert.equal(Q.t, 1); assert.equal(Q.pen, 2); assert.equal(G.move(Q, 1, { a: 'p', k: 1 }), false, 'đang bị dồn thì chỉ đánh được +2'); assert.ok(G.move(Q, 1, { a: 'p', k: 0 })); assert.equal(Q.hands[2].length, 6); assert.equal(Q.pen, 0);
});
test('Bài Màu: vỏ chuối, hộp quà, tia sét, bom, trứng, dọn tay', async () => {
  const { default: G } = await load('tb-cards'), mk = (h) => Object.assign(G.make(3, seeded(7)), { t: 0, dir: 1, disc: ['r5'], col: 'r', hands: [h, ['g1', 'g2'], ['g3', 'g4']] });
  let S = mk(['rB', 'b1']); G.move(S, 0, { a: 'p', k: 0 }); assert.equal(S.deck.filter((c) => c === 'xB').length, 1); S.deck = S.deck.filter((c) => c !== 'xB').concat('xB'); G.move(S, 1, { a: 'd' }); assert.equal(S.hands[1].length, 6, 'trượt chuối: bốc một lá và thêm ba lá'); assert.equal(S.t, 2);
  S = mk(['rG', 'b1']); assert.equal(G.move(S, 0, { a: 'p', k: 0 }), false); assert.equal(G.move(S, 0, { a: 'p', k: 0, to: 0 }), false); assert.ok(G.move(S, 0, { a: 'p', k: 0, to: 2 })); assert.equal(S.hands[2].length, 4); assert.equal(S.t, 1);
  S = mk(['wZ', 'b1']); G.move(S, 0, { a: 'p', k: 0, c: 'y' }); assert.ok(S.hands[1].length > 2 && S.hands[1].length <= 8 + 3); assert.equal(S.t, 2);
  S = mk(['wK', 'b1', 'b2']); G.move(S, 0, { a: 'p', k: 0, c: 'g' }); assert.equal(S.bombs.length, 1); S.bombs = [1]; const n = S.hands[2].length; G.move(S, 1, { a: 'p', k: 0 }); assert.equal(S.hands[2].length, n + 4); assert.equal(S.t, 2);
  S = mk(['wE', 'b1']); G.move(S, 0, { a: 'p', k: 0, c: 'y' }); assert.match(S.disc.at(-1), /^y[0-9RSDT]$/); S = mk(['rT', 'r1', 'r2', 'b1']); G.move(S, 0, { a: 'p', k: 0 }); assert.deepEqual(S.hands[0], ['b1']);
});
test('Cờ vua: số thế cờ sinh ra khớp bảng chuẩn (perft)', async () => {
  const { moves, play, START } = await load('tb-chess'), perft = (G, d) => (d ? moves(G).reduce((a, [f, t]) => { const p = G.b[f].toLowerCase(), k = p === 'p' && (t < 8 || t > 55) ? 0 : perft(play(G, f, t), d - 1); return a + k; }, 0) : 1);
  const g = (b, t, cs, ep = -1) => ({ b, t, cs, ep, half: 0 }), fen = (s) => s.replace(/\//g, '').replace(/\d/g, (n) => '.'.repeat(+n));
  assert.equal(perft(g(START, 'w', 'KQkq'), 1), 20); assert.equal(perft(g(START, 'w', 'KQkq'), 2), 400); assert.equal(perft(g(START, 'w', 'KQkq'), 3), 8902);
  const kiwi = g(fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R'), 'w', 'KQkq'); assert.equal(perft(kiwi, 1), 48); assert.equal(perft(kiwi, 2), 2039); assert.equal(perft(kiwi, 3), 97862);
  assert.equal(perft(g(fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8'), 'w', ''), 4), 43238); // có bắt tốt qua đường
});
test('Cờ vua: chiếu hết, hết nước đi, đầu hàng, bạn ảo đi đúng luật', async () => {
  const { default: G } = await load('tb-chess'), sq = (s) => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97, S = G.make(2, () => 0); assert.equal(S.w, 0);
  for (const [i, a, b] of [[0, 'f2', 'f3'], [1, 'e7', 'e5'], [0, 'g2', 'g4'], [1, 'd8', 'h4']]) assert.ok(G.move(S, i, { f: sq(a), t: sq(b) })); assert.deepEqual(G.end(S), [1]); assert.equal(S.res, 'm');
  const D = G.make(2, () => 0); D.G = { b: '.......k'.padEnd(64, '.'), t: 'w', cs: '', ep: -1, half: 0 }; D.G.b = Array.from({ length: 64 }, (_, k) => ({ 0: 'k', 25: 'Q', 34: 'K' })[k] || '.').join(''); assert.ok(G.move(D, 0, { f: 25, t: 17 })); assert.deepEqual(G.end(D), [0, 1]); assert.equal(D.res, 's');
  const X = G.make(2, () => 0); G.move(X, 1, { a: 'x' }); assert.deepEqual(G.end(X), [0]);
  const B = G.make(2, seeded(5)); for (let k = 0; k < 60 && !G.end(B); k++) { const i = G.turn(B)[0]; assert.ok(G.move(B, i, G.bot(B, i))); }
});
test('Tỉ phú: 240 ván (2 đến 4 người, hai bản đồ, ba chế độ) đều kết thúc, không ai âm tiền, máy khách dựng lại đúng ô được chọn', async () => {
  const { default: G, targets, rent } = await load('tb-tycoon');
  for (let s = 1; s <= 240; s++) { const S = G.make(2 + (s % 3), seeded(s), 0, { mode: ['nhanh', 'chuan', 'daigia'][s % 3], map: s % 2 ? 'the' : 'viet' }); let k = 0, now = 0;
    while (!G.end(S)) { const i = G.turn(S)[0]; now += 3000 + G.wait(S) / 2; assert.ok(G.move(S, i, G.bot(S, i), now), S.ph); assert.ok(S.m.every((m) => m >= 0 && Number.isInteger(m)), S.m.join()); assert.ok(S.o.every((o) => o < 0 || !S.out[o])); const p = G.pub(S, now), F = G.from(p); assert.ok(JSON.stringify(p).length < SIZE); assert.deepEqual(targets(F, S.t), targets(S, S.t)); S.o.forEach((o, q) => assert.equal(rent(F, q), rent(S, q))); assert.ok(++k < 4000); } assert.ok(G.end(S).length); }
  const S = G.make(2, seeded(2)); assert.equal(G.move(S, 0, { a: 'y' }), false); assert.equal(G.move(S, 1, { a: 'r' }), false);
});
test('Tỉ phú: mua lại giá gấp đôi, bán đất trả nợ nửa giá, thắng ngay khi đủ ba nhóm màu hay mọi bãi biển', async () => {
  const { default: G, rent, spent, KINDS, GROUP_OF } = await load('tb-tycoon'), two = (f) => { const S = G.make(2, () => 0.5); f(S); return S; };
  let S = two((S) => { S.o[3] = 1; S.lv[3] = 2; S.ph = 'o'; S.pos[0] = 3; }); const c = 2 * spent(3, 2); assert.ok(G.move(S, 0, { a: 'y' })); assert.equal(S.o[3], 0); assert.equal(S.m[0], 2000 - c); assert.equal(S.m[1], 2000 + c);
  S = two((S) => { S.ph = 'r'; S.pos[0] = 23 - 8; S.m[0] = 30; S.o[23] = 1; S.lv[23] = 2; S.o[31] = 0; S.o[29] = 0; S.o[27] = 0; S.o[26] = 0; }); const r = rent(S, 23); assert.ok(G.move(S, 0, { a: 'r' })); assert.equal(S.ph, 's'); assert.equal(G.move(S, 0, { a: 't', k: 23 }), false); assert.ok(G.move(S, 0, { a: 't', k: 31 })); while (S.ph === 's') assert.ok(G.move(S, 0, G.bot(S, 0))); assert.equal(S.m[1], 2000 + r);
  const win = (own, k) => two((S) => { own.forEach((q) => (S.o[q] = 0)); S.ph = 'b'; S.pos[0] = k; }), g = (n) => KINDS.map((x, k) => (x === 'p' && GROUP_OF[k] === n ? k : -1)).filter((k) => k >= 0), need = [...g(0), ...g(3), ...g(6)], beach = KINDS.map((x, k) => (x === 'b' ? k : -1)).filter((k) => k >= 0);
  for (const [L, why] of [[need, 'n'], [beach, 'b']]) { const S2 = win(L.slice(1), L[0]); assert.ok(G.move(S2, 0, { a: 'y', n: 0 })); assert.deepEqual(G.end(S2), [0]); assert.equal(S2.why, why); }
});
test('Ma Sói: mọi cỡ làng đều có hồi kết, vai được giữ kín, luật bảo vệ', async () => {
  const { default: G, wolvesOf } = await load('tb-wolf'); const W = { v: 0, w: 0 };
  for (let s = 1; s <= 160; s++) { const n = 5 + (s % 8), S = G.make(n, seeded(s), 0); assert.equal(S.R.filter((r) => r === 'w').length, wolvesOf(n)); let t = 0; while (!G.end(S)) { t += 500; G.tick(S, t, () => true); assert.ok(t < 3.6e6); const p = JSON.stringify(G.pub(S, t)); assert.ok(p.length < SIZE); if (!G.end(S)) assert.ok(!/"R"/.test(p)); } W[S.side]++; }
  assert.ok(W.v > 15 && W.w > 15, JSON.stringify(W));
  const S = G.make(6, seeded(4), 0), g = S.R.indexOf('g'), w = S.R.indexOf('w'), v = S.R.indexOf('v'); assert.equal(G.move(S, v, { a: 'n', i: 0 }, 1), false); assert.ok(G.move(S, g, { a: 'n', i: v }, 1)); S.R.forEach((r, i) => r === 'w' && G.move(S, i, { a: 'n', i: v }, 1)); G.tick(S, 26000, () => false); assert.equal(S.x[0], -1); assert.equal(S.x[1], 's'); assert.equal(G.priv(S, v).w, undefined); assert.ok(G.priv(S, w).w.length === 2);
  assert.equal(G.move(S, v, { a: 'c', k: 1 }, 30000), false, 'câu có tên phải chọn bạn');
});
test('Cờ vua: chọn quân khi phong cấp, lặp thế ba lần thì hoà (tính cả thế xuất phát)', async () => {
  const { default: G } = await load('tb-chess'), sq = (s) => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97, S = G.make(2, () => 0);
  for (let k = 0; k < 2; k++) for (const [i, a, b] of [[0, 'g1', 'f3'], [1, 'g8', 'f6'], [0, 'f3', 'g1'], [1, 'f6', 'g8']]) { assert.ok(!G.end(S)); assert.ok(G.move(S, i, { f: sq(a), t: sq(b) })); } assert.equal(S.res, 'd');
  const mk = () => { const P = G.make(2, () => 0); P.G = { b: Array.from({ length: 64 }, (_, k) => ({ 7: 'k', 8: 'P', 60: 'K' })[k] || '.').join(''), t: 'w', cs: '', ep: -1, half: 0 }; return P; }; const A = mk(), B = mk(); G.move(A, 0, { f: 8, t: 0, p: 'n' }); assert.equal(A.G.b[0], 'N'); G.move(B, 0, { f: 8, t: 0, p: 'zz' }); assert.equal(B.G.b[0], 'Q');
});

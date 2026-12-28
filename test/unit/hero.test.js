const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), b = fs.readFileSync(W + 'models/hero/hero.glb'), G = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), src = fs.readFileSync(W + 'hero.js', 'utf8');
const BN = eval(src.match(/BN = (\[[^\]]+\])/)[1]);
test('GLB: đủ ba mức cho mọi bộ phận, mức sau nhẹ hơn, có xương', () => {
  const P = {}; for (const n of G.nodes) { const m = /^(.+)_([012])$/.exec(n.name); if (m && n.mesh !== undefined) (P[m[1]] = P[m[1]] || [])[+m[2]] = G.accessors[G.meshes[n.mesh].primitives[0].indices].count / 3; }
  for (const n of ['head', 'eye', 'brow', 'torso_shirt', 'torso_tee', 'torso_hoodie', 'scarf', 'sleeve_short', 'sleeve_long', 'arm', 'hand', 'pelvis', 'pants', 'shorts', 'leg', 'shoe', 'backpack', 'hair_side', 'hair_bob', 'hair_pony']) { assert.ok(P[n] && P[n].length === 3, n); assert.ok(P[n][0] > P[n][1] && P[n][1] > P[n][2], n + P[n]); }
  for (const m of G.meshes) for (const k of ['JOINTS_0', 'WEIGHTS_0', 'COLOR_0', 'NORMAL']) assert.ok(k in m.primitives[0].attributes, m.name + k);
  for (const j of G.skins[0].joints) assert.ok(BN.includes(G.nodes[j].name), G.nodes[j].name); assert.ok(b.length < 4e6);
});
test('Bộ phận hero.js gọi tới đều có trong GLB', () => { const have = new Set(G.nodes.map((n) => n.name)); for (const m of src.slice(src.indexOf('const HAIR3'), src.indexOf('const c0')).matchAll(/'((?:hair|torso|sleeve)_[a-z]+|scarf|arm|hand|leg|pelvis|shorts|pants|shoe|backpack|head|brow|eye)'[,\]]/g)) if (!/bottom|shoes/.test(m[0])) assert.ok(have.has(m[1] + '_0'), m[1]); });

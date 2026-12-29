// Đóng gói TOÀN BỘ mã nguồn thành một ZIP rồi tự kiểm: giải nén ra thư mục trống, đối chiếu từng tệp, tìm tài nguyên bị thiếu, chạy lại kiểm thử từ bản giải nén.
// node tools/pack-source.mjs <tệp.zip> [--no-test]      cần có sẵn: git, zip, unzip
import { execFileSync as run, spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), out = path.resolve(process.argv[2] || 'it-island-source.zip'), bad = []; process.chdir(ROOT);
// khoá kết nối, mật khẩu và đồ của máy cá nhân không bao giờ vào gói
const DENY = /(^|\/)(package-lock\.json|cloud\.json|cloud-auth\.json|\.env[^/]*|node_modules|dist|dist-teacher|__pycache__|\.DS_Store|_msc\.html|_t\.html)(\/|$)|serviceAccount|LabControl|\.(pem|p12)$|^(?!src\/vendor\/).*\.zip$/i;
const SECRET = /-----BEGIN [A-Z ]*PRIVATE KEY|\bghp_\w{30}|\bmsy_\w{20}|"private_key"\s*:/, TEXT = /\.(js|mjs|cjs|css|html|json|md|py|sh|yml|txt)$/;
const files = [...new Set(run('git', ['ls-files', '-z', '-co', '--exclude-standard'], { maxBuffer: 1e8 }).toString().split('\0'))].filter((f) => f && f !== 'SOURCE_MANIFEST.txt' && !DENY.test(f) && fs.existsSync(f) && fs.statSync(f).isFile() && path.resolve(f) !== out).sort();
const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
for (const f of files) if (TEXT.test(f) && fs.statSync(f).size < 3e6 && !/^tools\/pack-source|vendor\//.test(f) && SECRET.test(fs.readFileSync(f, 'utf8'))) bad.push('có vẻ chứa khoá bí mật: ' + f);
// tài nguyên được gọi tên trong mã của đảo phải có mặt
const W = 'src/ic3/world/'; for (const f of files.filter((x) => /^src\/(ic3|ui)\/.*\.(js|css|html)$/.test(x))) for (const [, p] of fs.readFileSync(f, 'utf8').matchAll(/['"(]((?:\.{0,2}\/)*[\w./-]+\.(?:glb|webp|woff2|ogg|mp3|m4a|jpg|png|svg|bin))['")]/g)) if (p.includes('/') && ![path.dirname(f), W, W + 'models', 'src/ic3', 'src'].some((d) => fs.existsSync(path.join(d, p)))) bad.push(`${f} gọi tệp không có: ${p}`);
const man = `IT Island ${JSON.parse(fs.readFileSync('package.json')).version}\n${files.length} tệp. Không kèm: cloud.json (khoá Firebase), package-lock.json, node_modules. Cài: npm install, chạy: npm start\n\n` + files.map((f) => `${sha(f)}  ${fs.statSync(f).size}  ${f}`).join('\n') + '\n'; fs.writeFileSync('SOURCE_MANIFEST.txt', man);
fs.rmSync(out, { force: true }); run('zip', ['-q', '-X', '-9', out, '-@'], { input: ['SOURCE_MANIFEST.txt', ...files].join('\n') + '\n' }); fs.rmSync('SOURCE_MANIFEST.txt');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'src-check-')); run('unzip', ['-q', out, '-d', T]);
const L = fs.readFileSync(path.join(T, 'SOURCE_MANIFEST.txt'), 'utf8').split('\n').slice(3).filter(Boolean).map((l) => /^(\w{64})  (\d+)  (.*)$/.exec(l)); for (const [, h, , f] of L) { const p = path.join(T, f); if (!fs.existsSync(p)) bad.push('thiếu sau giải nén: ' + f); else if (sha(p) !== h) bad.push('sai nội dung: ' + f); }
const n = (re) => L.filter((x) => re.test(x[3])).length; let test = 'bỏ qua';
if (!process.argv.includes('--no-test')) { const r = spawnSync(process.execPath, ['--test', '--test-timeout=60000', ...fs.readdirSync(path.join(T, 'test/unit')).filter((f) => f.endsWith('.test.js')).map((f) => 'test/unit/' + f)], { cwd: T, encoding: 'utf8', maxBuffer: 1e8 }); test = (r.stdout.match(/^(?:#|ℹ) (?:pass|fail) \d+/gm) || []).join(', '); if (r.status) { bad.push('kiểm thử từ bản giải nén không đạt'); console.log((r.stdout.match(/^not ok.*/gm) || []).join('\n')); } }
fs.rmSync(T, { recursive: true, force: true }); console.log(`${out}: ${(fs.statSync(out).size / 1048576).toFixed(1)} MB, ${L.length} tệp (mô hình 3D ${n(/\.glb$/)}, âm thanh ${n(/\.(ogg|mp3|m4a|wav)$/)}, ảnh ${n(/\.(png|jpe?g|webp|svg)$/)}, kiểm thử ${n(/^test\//)}). Kiểm thử: ${test}`);
if (bad.length) { console.error('KHÔNG ĐẠT\n' + bad.join('\n')); process.exit(1); } console.log('ĐẠT: gói đủ tệp, không có khoá bí mật');

// Đọc tệp Excel đời cũ .xls (BIFF8, Excel 97–2003) – trang tính đầu tiên → mảng hàng (chuỗi).
// Không cần thư viện ngoài: bóc vỏ OLE2 (CFB) lấy luồng "Workbook", rồi đọc các bản ghi ô chữ/số.
// shortcut: bỏ qua công thức mảng, ô ngày giữ số sê-ri (người gọi tự đổi), chỉ BIFF8 – đủ cho danh sách học sinh / đề trắc nghiệm.
const SIG = 'd0cf11e0a1b11ae1';
const isXls = (buf) => buf.length > 512 && buf.subarray(0, 8).toString('hex') === SIG;

function cfbStream(buf, want) {
  const ssz = 1 << buf.readUInt16LE(0x1e), msz = 1 << buf.readUInt16LE(0x20);
  const sec = (i) => 512 + i * ssz;
  // bảng FAT: 109 mục trong đầu tệp + chuỗi DIFAT
  const fatSecs = [];
  for (let i = 0; i < 109; i++) { const s = buf.readInt32LE(0x4c + i * 4); if (s >= 0) fatSecs.push(s); }
  let dif = buf.readInt32LE(0x44);
  for (let n = buf.readUInt32LE(0x48); n-- > 0 && dif >= 0;) { const o = sec(dif); for (let i = 0; i < ssz / 4 - 1; i++) { const s = buf.readInt32LE(o + i * 4); if (s >= 0) fatSecs.push(s); } dif = buf.readInt32LE(o + ssz - 4); }
  const fat = []; for (const s of fatSecs) for (let i = 0; i < ssz / 4; i++) fat.push(buf.readInt32LE(sec(s) + i * 4));
  const chain = (start, f, cap = 1e6) => { const out = []; for (let s = start; s >= 0 && out.length < cap; s = f[s]) out.push(s); return out; };
  const read = (start, size) => Buffer.concat(chain(start, fat).map((s) => buf.subarray(sec(s), sec(s) + ssz))).subarray(0, size);
  const dirBuf = read(buf.readInt32LE(0x30), Infinity);
  const ents = [];
  for (let o = 0; o + 128 <= dirBuf.length; o += 128) {
    const nl = dirBuf.readUInt16LE(o + 0x40); if (!nl) continue;
    ents.push({ name: dirBuf.subarray(o, o + nl - 2).toString('utf16le'), type: dirBuf[o + 0x42], start: dirBuf.readInt32LE(o + 0x74), size: dirBuf.readUInt32LE(o + 0x78) });
  }
  const e = ents.find((x) => want.includes(x.name)); if (!e) throw new Error('Không thấy dữ liệu bảng tính trong tệp .xls');
  if (e.size >= buf.readUInt32LE(0x38)) return read(e.start, e.size);
  // luồng nhỏ (< 4096 byte) nằm trong ministream của mục gốc
  const root = ents.find((x) => x.type === 5), mini = read(root.start, root.size);
  const mfat = []; const mf = read(buf.readInt32LE(0x3c), Infinity); for (let i = 0; i + 4 <= mf.length; i += 4) mfat.push(mf.readInt32LE(i));
  return Buffer.concat(chain(e.start, mfat).map((s) => mini.subarray(s * msz, s * msz + msz))).subarray(0, e.size);
}

// đọc chuỗi Unicode của BIFF8 trên một dãy khúc (SST + CONTINUE): sang khúc mới thì byte cờ được ghi lại
function strReader(chunks) {
  let ci = 0, p = 0;
  const need = () => { while (ci < chunks.length && p >= chunks[ci].length) { ci++; p = 0; } };
  const u8 = () => { need(); return chunks[ci][p++]; };
  const u16 = () => u8() | (u8() << 8), u32 = () => (u16() | (u16() << 16)) >>> 0;
  const skip = (n) => { while (n > 0) { need(); if (ci >= chunks.length) return; const k = Math.min(n, chunks[ci].length - p); p += k; n -= k; } };
  const str = () => {
    const cch = u16(); let fl = u8(), wide = fl & 1, runs = fl & 8 ? u16() : 0, ext = fl & 4 ? u32() : 0, s = '';
    for (let i = 0; i < cch;) {
      if (ci < chunks.length && p >= chunks[ci].length) { ci++; p = 0; if (ci >= chunks.length) break; wide = chunks[ci][p++] & 1; continue; }
      s += String.fromCharCode(wide ? u16() : u8()); i++;
    }
    skip(runs * 4 + ext); return s;
  };
  return { str, u32, done: () => { need(); return ci >= chunks.length; } };
}
const rk = (v) => { let n; if (v & 2) n = v >> 2; else { const b = Buffer.alloc(8); b.writeInt32LE(v & 0xfffffffc, 4); n = b.readDoubleLE(0); } return v & 1 ? n / 100 : n; };
const num = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(10)));

function xlsRows(buf) {
  const wb = cfbStream(buf, ['Workbook', 'Book']);
  const sst = [], cells = new Map(); let sheet = -1, i = 0, sstChunks = null, pendStr = null;
  const put = (r, c, v) => { if (v === '' || v == null) return; if (!cells.has(r)) cells.set(r, []); cells.get(r)[c] = String(v); };
  while (i + 4 <= wb.length) {
    const t = wb.readUInt16LE(i), n = wb.readUInt16LE(i + 2), d = wb.subarray(i + 4, i + 4 + n); i += 4 + n;
    if (sstChunks && t !== 0x3c) { const R = strReader(sstChunks); const cnt = (R.u32(), R.u32()); for (let k = 0; k < cnt && !R.done(); k++) sst.push(R.str()); sstChunks = null; }
    if (t === 0x809) { const kind = d.readUInt16LE(2); if (kind === 0x10) { sheet++; if (sheet > 0) break; } continue; }
    if (t === 0xfc) { sstChunks = [d]; continue; }
    if (t === 0x3c && sstChunks) { sstChunks.push(d); continue; }
    if (sheet !== 0) continue;
    const r = d.length >= 4 ? d.readUInt16LE(0) : 0, c = d.length >= 4 ? d.readUInt16LE(2) : 0;
    if (t === 0xfd) put(r, c, sst[d.readUInt32LE(6)]);
    else if (t === 0x203) put(r, c, num(d.readDoubleLE(6)));
    else if (t === 0x27e) put(r, c, num(rk(d.readInt32LE(6))));
    else if (t === 0xbd) { const last = d.readUInt16LE(n - 2); for (let k = c, o = 4; k <= last; k++, o += 6) put(r, k, num(rk(d.readInt32LE(o + 2)))); }
    else if (t === 0x204) { const R = strReader([d.subarray(6)]); put(r, c, R.str()); }
    else if (t === 0x06) { if (d.readUInt16LE(12) === 0xffff) { if (d[6] === 0) pendStr = [r, c]; else if (d[6] === 1) put(r, c, d[8] ? 'TRUE' : 'FALSE'); } else put(r, c, num(d.readDoubleLE(6))); }
    else if (t === 0x207 && pendStr) { put(pendStr[0], pendStr[1], strReader([d]).str()); pendStr = null; }
  }
  return [...cells.keys()].sort((a, b) => a - b).map((k) => Array.from(cells.get(k), (x) => (x || '').trim())).filter((row) => row.some((x) => x));
}

module.exports = { isXls, xlsRows };

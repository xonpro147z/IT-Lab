// Ghi tệp Excel .xlsx không cần thư viện ngoài. sheets: [{ name, cols: [độ rộng], rows: [[ô]], head: hàng tiêu đề (đếm từ 1), freeze, lists: [{ col, from, to, items }] }]
// ô: số, chữ, hoặc { v, s: 'title'|'note'|'pct'|'ok'|'no'|'head'|'req' }. Chữ luôn ghi là chữ (inlineStr), nên nội dung bắt đầu bằng "=" không bao giờ chạy thành công thức.
const zlib = require('zlib');
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const out = [], cen = []; let off = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), raw = Buffer.from(data), z = zlib.deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46), k = crc(raw);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(k, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(off, 42); out.push(h, n, z); cen.push(c, n); off += 30 + n.length + z.length;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16); return Buffer.concat([...out, cd, e]);
}
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const col = (i) => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
const ST = ['', 'head', 'title', 'note', 'pct', 'ok', 'no', 'req']; // thứ tự khớp cellXfs bên dưới
const styles = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="6"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="15"/><color rgb="FF0F3B40"/><name val="Arial"/></font><font><i/><sz val="10"/><color rgb="FF666666"/><name val="Arial"/></font><font><sz val="11"/><color rgb="FF1B7A3D"/><name val="Arial"/></font><font><sz val="11"/><color rgb="FFB3261E"/><name val="Arial"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F6B66"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFB45309"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD9D9D9"/></left><right style="thin"><color rgb="FFD9D9D9"/></right><top style="thin"><color rgb="FFD9D9D9"/></top><bottom style="thin"><color rgb="FFD9D9D9"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">${[[0, 0, 1, 0], [1, 2, 1, 0], [2, 0, 0, 0], [3, 0, 0, 0], [0, 0, 1, 9], [4, 0, 1, 0], [5, 0, 1, 0], [1, 3, 1, 0]].map(([f, l, b, n], i) => `<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="${i === 1 || i === 7 ? 'center' : 'top'}"${b ? ' wrapText="1"' : ''}/></xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
function sheetXml(S) {
  const rows = S.rows.map((r, i) => { const hd = i + 1 === S.head; return `<row r="${i + 1}"${hd ? ' ht="30" customHeight="1"' : ''}>${r.map((c, k) => { const o = c && typeof c === 'object' ? c : { v: c }, v = o.v, s = ST.indexOf(o.s || (hd ? 'head' : '')), ref = `r="${col(k)}${i + 1}" s="${Math.max(0, s)}"`; return v === undefined || v === null || v === '' ? `<c ${ref}/>` : typeof v === 'number' && Number.isFinite(v) ? `<c ${ref}><v>${v}</v></c>` : `<c ${ref} t="inlineStr"><is><t xml:space="preserve">${esc(String(v).slice(0, 32000))}</t></is></c>`; }).join('')}</row>`; }).join('');
  const L = S.lists || [];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${S.freeze ? `<pane ySplit="${S.head}" topLeftCell="A${S.head + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${(S.cols || [12]).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${L.length ? `<dataValidations count="${L.length}">${L.map((v) => `<dataValidation type="list" allowBlank="1" showErrorMessage="${v.strict ? 1 : 0}" sqref="${col(v.col)}${v.from}:${col(v.col)}${v.to}"><formula1>${esc(v.ref || `"${v.items.join(',')}"`)}</formula1></dataValidation>`).join('')}</dataValidations>` : ''}<pageSetup orientation="landscape" fitToHeight="0"/></worksheet>`;
}
function writeXlsx(sheets) {
  const used = new Set(), N = sheets.map((s) => { let n = String(s.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Trang'; while (used.has(n)) n = n.slice(0, 28) + ' 2'; used.add(n); return n; }), R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${N.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${N.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${N.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${N.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', H + styles], ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]);
}
module.exports = { writeXlsx };

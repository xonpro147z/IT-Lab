// Dùng chung trong phòng Lập trình: lưu trữ, định dạng đề bài, giải thích lỗi bằng tiếng Việt.
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function toast(t, ms = 2400) { const d = document.createElement('div'); d.textContent = t; $('#toast').appendChild(d); setTimeout(() => d.remove(), ms); }
export const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
export const prog = () => LS.get('thl.space', { done: {}, tries: {} });
export function markDone(id, score, max) {
  const p = prog(); p.tries[id] = (p.tries[id] || 0) + 1; if (score === max && !p.done[id]) p.done[id] = Date.now(); LS.set('thl.space', p);
  try { window.THLXP && window.THLXP.record('space', id, score, max); } catch {}
}
export const opt = () => ({ day: false, co: 14, ...LS.get('thl.space.opt', {}) }), setOpt = (o) => LS.set('thl.space.opt', { ...opt(), ...o });
export function inline(s) { return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>'); }
export function md(text) {
  const L = text.split('\n'); let out = '', i = 0;
  while (i < L.length) {
    const ln = L[i];
    if (ln.startsWith('```')) { const b = []; i++; while (i < L.length && !L[i].startsWith('```')) b.push(L[i++]); i++; out += `<pre class="code">${esc(b.join('\n'))}</pre>`; continue; }
    if (ln.startsWith('|')) { const r = []; while (i < L.length && L[i].startsWith('|')) r.push(L[i++]); out += `<table>${r.map((x) => `<tr>${x.replace(/^\||\|$/g, '').split('|').map((c) => `<td>${inline(c.trim())}</td>`).join('')}</tr>`).join('')}</table>`; continue; }
    if (ln.startsWith('- ')) { const r = []; while (i < L.length && L[i].startsWith('- ')) r.push(L[i++].slice(2)); out += `<ul>${r.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`; continue; }
    if (!ln.trim()) { i++; continue; }
    const p = []; while (i < L.length && L[i].trim() && !/^(```|\||- )/.test(L[i])) p.push(L[i++]); out += `<p>${p.map(inline).join('<br>')}</p>`;
  }
  return out;
}
export const norm = (s) => String(s ?? '').replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');

// ---------- giải thích lỗi: nói điều chắc chắn trước, nguyên nhân thì ghi "có thể" vì cùng một thông báo có nhiều nguyên nhân ----------
const G = {
  python(e) {
    let r; const m = (re) => e.match(re);
    if (/Robot |Ô này không/.test(e) && (r = m(/LoiRobot: (.*)/))) return r[1];
    if (m(/IndentationError|TabError/)) return 'Dòng này thụt lề chưa đúng. Các lệnh trong cùng một khối (sau if, for, while, def) phải thụt vào bằng nhau, thường là 4 dấu cách.';
    if (m(/was never closed/)) return 'Có dấu ngoặc mở mà chưa đóng.';
    if (m(/expected ':'/)) return 'Thiếu dấu hai chấm ":" ở cuối dòng if, for, while hoặc def.';
    if (m(/unterminated string/)) return 'Chuỗi chữ chưa có dấu nháy đóng.';
    if (m(/Maybe you meant '=='/)) return 'So sánh bằng thì dùng hai dấu "==". Một dấu "=" là gán giá trị.';
    if (m(/SyntaxError/)) return 'Python chưa hiểu cách viết ở dòng này. Có thể thiếu dấu hai chấm, dấu ngoặc hoặc dấu nháy, ở chính dòng này hoặc dòng ngay trên.';
    if ((r = m(/NameError: name '([^']+)' is not defined/))) return `Python chưa biết "${r[1]}" là gì. Có thể em gõ khác tên lúc tạo (chữ hoa và chữ thường là khác nhau), dùng trước khi tạo, hoặc quên dấu nháy nếu đó là chữ.`;
    if (m(/can only concatenate str|unsupported operand type\(s\) for \+: '(int|float)' and 'str'/)) return 'Đang cộng chữ với số. Đổi số sang chữ bằng str(), hoặc chữ sang số bằng int().';
    if (m(/not supported between instances of/)) return 'Đang so sánh chữ với số. input() trả về chữ, em có thể cần int() hoặc float().';
    if ((r = m(/ValueError: invalid literal for int\(\) with base 10: '(.*)'/))) return `int() không đổi được "${r[1]}" thành số nguyên. Có thể đó là số thập phân (dùng float()), là chữ, hoặc nhiều số trên một dòng (dùng split()).`;
    if (m(/could not convert string to float/)) return 'float() không đổi được chuỗi này thành số. Xem lại dữ liệu vào.';
    if (m(/ZeroDivisionError/)) return 'Phép chia cho 0. Kiểm tra số chia trước khi chia.';
    if (m(/EOFError/)) return 'Chương trình gọi input() nhiều lần hơn số dòng ở ô Dữ liệu vào. Em thêm dòng, hoặc xem vòng lặp có điểm dừng chưa.';
    if (m(/IndexError/)) return 'Đang lấy một vị trí không có trong danh sách hoặc chuỗi. Vị trí đầu tiên là 0, vị trí cuối là độ dài trừ 1.';
    if ((r = m(/KeyError: (.*)/))) return `Từ điển không có mục ${r[1]}. Kiểm tra bằng "in" trước khi lấy.`;
    if (m(/AttributeError/)) return 'Giá trị này không có lệnh đó. Có thể gõ sai tên lệnh, hoặc biến đang giữ kiểu dữ liệu khác em nghĩ.';
    if ((r = m(/TypeError: (\w+)\(\) (missing|takes)/))) return `Hàm ${r[1]}() được gọi với số giá trị chưa đúng. So lại với dòng def.`;
    if (m(/RecursionError/)) return 'Hàm gọi lại chính nó quá nhiều lần. Có thể thiếu trường hợp dừng.';
    if (m(/ModuleNotFoundError/)) return 'Thư viện này chưa có trong IT Island. Các thư viện chuẩn như math, random, json và turtle dùng được.';
    return '';
  },
  cpp(e) {
    let r; const m = (re) => e.match(re);
    if (m(/expected ';'/)) return 'Thiếu dấu chấm phẩy ";". Thường là ở cuối câu lệnh ngay trước chỗ có dấu ^.';
    if ((r = m(/use of undeclared identifier '(\w+)'/))) return /^(cout|cin|endl|string|vector|map)$/.test(r[1]) ? `Chưa dùng được "${r[1]}". Có thể thiếu "using namespace std;" hoặc thiếu dòng #include.` : `"${r[1]}" chưa được khai báo. Có thể gõ sai tên, hoặc dùng trước khi khai báo.`;
    if (m(/unknown type name|no template named/)) return 'Kiểu dữ liệu này chưa dùng được. Có thể thiếu #include hoặc gõ sai tên.';
    if (m(/expected '\}'|extraneous closing brace/)) return 'Số dấu ngoặc nhọn mở và đóng không bằng nhau.';
    if (m(/expected '\)'|expected expression/)) return 'Có thể thiếu dấu ngoặc tròn hoặc thiếu một vế trong biểu thức.';
    if (m(/using the result of an assignment as a condition/)) return 'Trong if em đang dùng một dấu "=" (gán). So sánh bằng thì dùng "==".';
    if (m(/no viable conversion|cannot initialize|incompatible/)) return 'Kiểu dữ liệu hai bên không khớp, ví dụ gán chữ cho biến số.';
    if (m(/invalid operands to binary expression/)) return 'Phép tính này không dùng được với kiểu dữ liệu đang có. Với cout, kiểm tra em đã dùng << chưa; với cin là >>.';
    if (m(/no member named|no matching function/)) return 'Không có hàm hoặc thành phần nào khớp. Có thể sai tên, hoặc sai số lượng giá trị đưa vào.';
    if (m(/file not found/)) return 'Không có thư viện #include này. Các thư viện chuẩn như <iostream>, <vector>, <string>, <algorithm>, <cmath> dùng được.';
    if (m(/undefined symbol: main/)) return 'Chương trình chưa có hàm int main().';
    if (m(/ngoài mảng|ngoài phạm vi/)) return 'Kiểm tra chỉ số mảng: mảng có n phần tử thì chỉ số từ 0 tới n - 1.';
    return '';
  },
  js(e) {
    let r; const m = (re) => e.match(re);
    if ((r = m(/ReferenceError: (\S+) is not defined/))) return `"${r[1]}" chưa được tạo. Có thể gõ sai tên, hoặc quên let, const.`;
    if (m(/before initialization/)) return 'Biến được dùng trước dòng khai báo nó.';
    if (m(/Assignment to constant/)) return 'Biến const không đổi được giá trị. Muốn đổi thì khai báo bằng let.';
    if ((r = m(/Cannot (?:read|set) properties of (null|undefined)/))) return `Đang dùng một giá trị ${r[1]}. Có thể thứ em tìm không tồn tại, hoặc tìm sai tên.`;
    if (m(/is not a function/)) return 'Đang gọi một thứ không phải là hàm. Kiểm tra tên hàm và kiểu dữ liệu.';
    if (m(/Unexpected end of input/)) return 'Có thể thiếu dấu ngoặc nhọn hoặc ngoặc tròn đóng ở cuối.';
    if (m(/SyntaxError/)) return 'JavaScript chưa hiểu cách viết. Kiểm tra dấu ngoặc, dấu nháy và dấu phẩy.';
    return '';
  },
  sql(e) {
    let r; const m = (re) => e.match(re);
    if ((r = m(/no such table: (\S+)/))) return `Không có bảng "${r[1]}". Xem tên bảng trong tệp dulieu.sql.`;
    if ((r = m(/no such column: (\S+)/))) return `Không có cột "${r[1]}". Nếu đó là chữ, em đặt trong dấu nháy đơn.`;
    if ((r = m(/near "(.*?)": syntax error/))) return `SQL chưa hiểu chỗ gần "${r[1]}". Thứ tự đúng là SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY.`;
    if (m(/misuse of aggregate/)) return 'COUNT, SUM, AVG không dùng được trong WHERE. Lọc sau khi gom nhóm thì dùng HAVING.';
    if (m(/incomplete input/)) return 'Câu lệnh chưa viết xong.';
    return '';
  },
};
export const goiLoi = (track, err) => { const s = String(err); if (/Quá thời gian/.test(s)) return 'Xem lại điều kiện dừng của vòng lặp: có biến nào thay đổi để vòng lặp kết thúc không?'; return (G[track] || (() => ''))(s); };
export function dongLoi(track, err, r) { const s = String(err); if (track === 'js') return (r && r.line) || 0; if (track === 'cpp') { const k = s.match(/main\.cpp:(\d+):\d+: error/); return k ? +k[1] : 0; } const L = [...s.matchAll(/File "main\.py", line (\d+)/g)]; return L.length ? +L[L.length - 1][1] : 0; }

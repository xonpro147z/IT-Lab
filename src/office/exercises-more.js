// Dự án Office đợt 1.76: tình huống thật, "Bác sĩ tài liệu" (sửa tệp hỏng) và thử thách tốc độ phím tắt.
// Đề viết sẵn bằng tiếng Việt (tài liệu tiếng Việt) – cách chấm giống các dự án cũ.
// speed: { par: giây } = thử thách tốc độ; task.keys = phím tắt cần dùng (tất cả phải được bấm).
const OFX = {
  rgb: (s) => (String(s).match(/\d+(\.\d+)?/g) || [0, 0, 0]).map(Number),
  red: (c) => c && c[0] > 170 && c[1] < 90 && c[2] < 90,
  green: (c) => c && c[1] > 100 && c[0] < 120 && c[2] < 120,
  white: (c) => c && c[0] > 230 && c[1] > 230 && c[2] > 230,
  dark: (c) => c && c[0] < 90 && c[1] < 90 && c[2] < 90,
  yellow: (c) => c && c[0] > 200 && c[1] > 180 && c[2] < 120,
  al: (a, t) => { const b = a.block(t); return b ? getComputedStyle(b).textAlign : ''; },
  lh: (a, t) => { const b = a.block(t); if (!b) return 0; const cs = getComputedStyle(b); return parseFloat(cs.lineHeight) / parseFloat(cs.fontSize); },
};

function WORD_EXERCISES_MORE() {
  const { al, lh, rgb, dark, yellow } = OFX;
  const P = (...l) => l.map((x) => (x.startsWith('<') ? x : `<p>${x}</p>`)).join('');
  // Trộn thư: kiểm tra trên mẫu (trước khi trộn) để bước "Finish & Merge" không làm mất điểm các bước trước
  const tpl = () => { const d = document.createElement('div'); d.innerHTML = (window.MM && window.MM.tpl) || (window.__word ? window.__word.api.body.innerHTML : ''); return d; };
  const hasField = (label, f) => [...tpl().querySelectorAll('p,div,li')].some((p) => p.textContent.trim().startsWith(label) && p.querySelector(`.mfield[data-f="${f}"]`));
  const KT = ['Nguyễn Hoàng Anh', 'Trần Bảo Ngọc', 'Lê Đức Thịnh', 'Phạm Thu Trang', 'Vũ Minh Quân'];
  return [
    {
      id: 'w13', title: 'Đơn xin nghỉ học', intro: 'Tình huống thật: trình bày một lá đơn đúng thể thức hành chính – quốc hiệu, tên đơn, căn lề và phông chữ.',
      skills: ['Đơn hành chính', 'Căn lề', 'Phông chữ'],
      start: P('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'Độc lập – Tự do – Hạnh phúc', '<p><br></p>', 'ĐƠN XIN NGHỈ HỌC', 'Kính gửi: Cô giáo chủ nhiệm lớp 7A1',
        'Em tên là: Nguyễn Minh Khoa, học sinh lớp 7A1.', 'Em xin phép cô cho em được nghỉ học ngày 15/12/2026 vì em bị sốt cao, cần ở nhà theo dõi sức khoẻ theo lời dặn của bác sĩ. Em hứa sẽ chép bài đầy đủ và hoàn thành các bài tập được giao.',
        'Em xin chân thành cảm ơn cô!', 'Hà Nội, ngày 14 tháng 12 năm 2026', 'Người làm đơn', 'Khoa – Nguyễn Minh Khoa'),
      tasks: [
        { text: 'Hai dòng quốc hiệu <b>"CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM"</b> và <b>"Độc lập – Tự do – Hạnh phúc"</b>: in đậm và căn giữa.', hint: 'Bôi đen 2 dòng, bấm Bold (Ctrl+B) và Center (Ctrl+E).',
          check: (a) => ['CỘNG HOÀ XÃ HỘI', 'Độc lập – Tự do'].every((t) => a.all(t, (cs) => a.bold(cs)) && al(a, t) === 'center') },
        { text: 'Gạch chân dòng <b>"Độc lập – Tự do – Hạnh phúc"</b>.', check: (a) => a.all('Độc lập – Tự do – Hạnh phúc', (cs, el) => a.underline(cs, el)) },
        { text: 'Tên đơn <b>"ĐƠN XIN NGHỈ HỌC"</b>: in đậm, cỡ chữ <b>16 pt</b>, căn giữa.', check: (a) => a.all('ĐƠN XIN NGHỈ HỌC', (cs) => a.bold(cs) && a.pt(cs) === 16) && al(a, 'ĐƠN XIN NGHỈ HỌC') === 'center' },
        { text: 'In nghiêng dòng <b>"Kính gửi: Cô giáo chủ nhiệm lớp 7A1"</b>.', check: (a) => a.all('Kính gửi: Cô giáo chủ nhiệm lớp 7A1', (cs) => a.italic(cs)) },
        { text: 'Căn đều hai bên (<b>Justify</b>) cho đoạn bắt đầu bằng <b>"Em xin phép cô"</b>.', check: (a) => al(a, 'Em xin phép cô') === 'justify' },
        { text: 'Căn phải (<b>Align Right</b>) dòng ngày tháng <b>"Hà Nội, ngày 14 tháng 12 năm 2026"</b>.', check: (a) => al(a, 'Hà Nội, ngày 14') === 'right' },
        { text: 'Đổi phông chữ của <b>toàn bộ</b> lá đơn thành <b>Times New Roman</b> (phông chuẩn của văn bản hành chính).', hint: 'Ctrl+A rồi chọn phông chữ ở Home › Font.',
          check: (a) => ['CỘNG HOÀ', 'ĐƠN XIN', 'Kính gửi', 'Em tên là', 'Em xin phép', 'Hà Nội, ngày', 'Người làm đơn'].every((t) => a.all(t, (cs) => /times new roman/i.test(cs.fontFamily))) },
      ],
    },
    {
      id: 'w14', title: 'Báo tường 20/11', intro: 'Tình huống thật: dàn trang một tờ báo tường – kiểu Title/Heading, chia cột, danh sách, tô sáng và chèn ảnh.',
      skills: ['Styles', 'Columns', 'Bullets', 'Highlight', 'Picture'],
      start: P('CHÀO MỪNG NGÀY NHÀ GIÁO VIỆT NAM 20/11', 'Báo tường lớp 8A2 – Năm học 2026–2027', 'Lời tri ân',
        'Mỗi thầy cô là những người lái đò thầm lặng, đưa bao thế hệ học trò sang sông. Nhân ngày 20/11, tập thể lớp 8A2 xin gửi lời cảm ơn sâu sắc tới các thầy cô đã luôn tận tâm dạy dỗ chúng em.',
        'Góc sáng tác', 'Các bạn trong lớp đã cùng viết những dòng nhật kí nhỏ về kỉ niệm với thầy cô: một buổi học ngoại khoá, một lời động viên trước kì thi, một bài giảng khó quên.',
        'Gương sáng', 'Bạn Trần Quốc Bảo – giải Nhất Tin học cấp quận', 'Bạn Lê Thu Hà – giải Ba Olympic Tiếng Anh', 'Bạn Phạm Gia Huy – 3 tháng liền không đi muộn'),
      tasks: [
        { text: 'Áp dụng kiểu <b>Title</b> cho dòng <b>"CHÀO MỪNG NGÀY NHÀ GIÁO VIỆT NAM 20/11"</b>.', hint: 'Home › Styles › Title.', check: (a) => { const b = a.block('CHÀO MỪNG NGÀY NHÀ GIÁO'); return !!b && b.classList.contains('title'); } },
        { text: 'Áp dụng kiểu <b>Heading 1</b> cho 3 mục <b>"Lời tri ân"</b>, <b>"Góc sáng tác"</b>, <b>"Gương sáng"</b>.', check: (a) => ['Lời tri ân', 'Góc sáng tác', 'Gương sáng'].every((t) => { const b = a.block(t); return b && b.tagName === 'H1'; }) },
        { text: 'Biến 3 dòng bắt đầu bằng <b>"Bạn …"</b> thành danh sách dấu đầu dòng (<b>Bullets</b>).', check: (a) => ['Bạn Trần Quốc Bảo', 'Bạn Lê Thu Hà', 'Bạn Phạm Gia Huy'].every((t) => { const b = a.block(t); return b && b.tagName === 'LI' && b.closest('ul'); }) },
        { text: 'Tô sáng màu vàng (<b>Text Highlight Color › Yellow</b>) cụm <b>"những người lái đò thầm lặng"</b>.', check: (a) => { const n = a.nodes('những người lái đò thầm lặng'); return n.length > 0 && n.every((el) => yellow(a.bg(el))); } },
        { text: 'Chia trang báo thành <b>2 cột</b> (Layout › Columns › Two).', check: (a) => a.L.cols === 2 },
        { text: 'Chèn <b>một hình ảnh</b> bất kì để trang trí (Insert › Pictures).', check: (a) => !!a.body.querySelector('img') },
      ],
    },
    {
      id: 'w15', title: 'Giấy khen – Trộn thư (Mail Merge)', intro: 'Tình huống thật: làm 5 giấy khen chỉ trong vài phút bằng Mailings › Mail Merge thay vì gõ lại từng tờ.',
      skills: ['Mailings', 'Merge Fields', 'Preview', 'Finish & Merge'],
      start: P('TRƯỜNG THCS NGUYỄN DU', 'GIẤY KHEN', 'Hiệu trưởng Trường THCS Nguyễn Du trao tặng', 'Em: ', 'Lớp: ', 'Đã đạt danh hiệu: ', 'Trong học kì I, năm học 2026–2027.'),
      tasks: [
        { text: 'Thẻ <b>Mailings</b> › <b>Select Recipients</b> › <b>Use an Existing List…</b> › chọn danh sách <b>"KhenThuong_7A1"</b>.', check: () => !!(window.MM && window.MM.list && window.MM.list.name === 'KhenThuong_7A1') },
        { text: 'Đặt con trỏ sau chữ <b>"Em:"</b> rồi <b>Insert Merge Field › HoTen</b>.', hint: 'Bấm vào cuối dòng "Em: " trước, rồi mới chọn trường.', check: () => hasField('Em:', 'HoTen') },
        { text: 'Chèn trường <b>Lop</b> sau <b>"Lớp:"</b> và trường <b>DanhHieu</b> sau <b>"Đã đạt danh hiệu:"</b>.', check: () => hasField('Lớp:', 'Lop') && hasField('Đã đạt danh hiệu:', 'DanhHieu') },
        { text: 'Chữ <b>"GIẤY KHEN"</b>: in đậm, cỡ <b>28 pt</b>, màu đỏ (Red), căn giữa.', check: (a) => a.all('GIẤY KHEN', (cs) => a.bold(cs) && a.pt(cs) === 28 && OFX.red(rgb(cs.color))) && al(a, 'GIẤY KHEN') === 'center' },
        { text: 'Bấm <b>Preview Results</b> để xem thử giấy khen của từng bạn (dùng ◀ ▶ để chuyển bạn).', check: () => !!(window.MM && window.MM.previewed) },
        { text: '<b>Finish &amp; Merge › Edit Individual Documents…</b> để tạo giấy khen cho cả 5 bạn.', check: (a) => !!(window.MM && window.MM.merged) && KT.every((n) => a.text().includes(n)) },
      ],
    },
    {
      id: 'w16', title: '🩺 Bác sĩ tài liệu: Biên bản lộn xộn', intro: 'Tệp "bị bệnh": phông chữ lẫn lộn, màu chữ loè loẹt, gõ sai chính tả, tiêu đề không đúng kiểu. Hãy chữa cho tài liệu khoẻ lại!',
      skills: ['Sửa định dạng', 'Replace', 'Styles', 'Giãn dòng'],
      start: '<p><span style="font-family:\'Comic Sans MS\';color:#c00000;font-size:20px">biên bản họp lớp 7a1</span></p>'
        + '<p><b><span style="font-size:13px">I. THÀNH PHẦN</span></b></p>'
        + '<p><span style="font-family:Arial;color:#00b050">Thời gian: 16 giờ, thứ Sáu ngày 12/12/2026.</span> <span style="font-family:\'Courier New\'">Có mặt 38/40 hoc sinh, vắng 2 bạn có phép.</span></p>'
        + '<p><i><span style="font-size:18px">II. NỘI DUNG</span></i></p>'
        + '<p><span style="font-family:Georgia;color:#7030a0">Cô chủ nhiệm nhận xét: trong tháng 11, lớp có nhiều hoc sinh tiến bộ, phong trào văn nghệ sôi nổi. Một số hoc sinh còn đi học muộn và quên làm bài tập về nhà.</span></p>'
        + '<p><u>III. KẾT LUẬN</u></p>'
        + '<p><span style="color:#ff0000;font-family:Impact">Cả lớp thống nhất thi đua giành nhiều điểm tốt chào mừng năm mới.</span></p>',
      tasks: [
        { text: 'Tiêu đề đang viết thường: sửa thành <b>"BIÊN BẢN HỌP LỚP 7A1"</b> (chữ in hoa), in đậm, căn giữa.', hint: 'Gõ lại hoặc dùng Home › Change Case › UPPERCASE.',
          check: (a) => a.text().includes('BIÊN BẢN HỌP LỚP 7A1') && a.all('BIÊN BẢN HỌP LỚP 7A1', (cs) => a.bold(cs)) && al(a, 'BIÊN BẢN HỌP LỚP 7A1') === 'center' },
        { text: 'Ba mục <b>"I. THÀNH PHẦN"</b>, <b>"II. NỘI DUNG"</b>, <b>"III. KẾT LUẬN"</b> đang định dạng mỗi kiểu một nơi: áp dụng kiểu <b>Heading 1</b> cho cả ba.',
          check: (a) => ['I. THÀNH PHẦN', 'II. NỘI DUNG', 'III. KẾT LUẬN'].every((t) => { const b = a.block(t); return b && b.tagName === 'H1'; }) },
        { text: 'Dùng <b>Replace</b> (Ctrl+H) sửa mọi chữ gõ sai <b>"hoc sinh"</b> thành <b>"học sinh"</b>.', check: (a) => { const t = a.text(); return !/hoc sinh/i.test(t) && (t.match(/học sinh/g) || []).length >= 3; } },
        { text: 'Bỏ màu chữ loè loẹt: đưa màu chữ của các đoạn nội dung về <b>Automatic</b> (màu đen).', hint: 'Bôi đen › Font Color › Automatic, hoặc Clear All Formatting.',
          check: (a) => ['Thời gian: 16 giờ', 'Cô chủ nhiệm nhận xét', 'Cả lớp thống nhất', 'BIÊN BẢN HỌP'].every((t) => a.all(t, (cs) => dark(rgb(cs.color)))) },
        { text: 'Đưa các đoạn nội dung và tiêu đề về cùng một phông chữ <b>Arial</b>.', check: (a) => ['BIÊN BẢN HỌP', 'Thời gian: 16 giờ', 'Có mặt 38/40', 'Cô chủ nhiệm nhận xét', 'Cả lớp thống nhất'].every((t) => a.all(t, (cs) => /^"?arial"?($|,)/i.test(cs.fontFamily.trim()))) },
        { text: 'Đoạn <b>"Cô chủ nhiệm nhận xét…"</b>: căn đều hai bên và giãn dòng <b>1.5</b>.', check: (a) => al(a, 'Cô chủ nhiệm nhận xét') === 'justify' && Math.abs(lh(a, 'Cô chủ nhiệm nhận xét') - 1.5) < 0.05 },
      ],
    },
    {
      id: 'w17', title: '⚡ Tốc độ: Định dạng bằng phím tắt', intro: 'Thử thách tốc độ: làm thật nhanh và CHỈ dùng phím tắt. Dưới 75 giây và dùng đủ phím tắt = 3 sao ⭐⭐⭐.',
      skills: ['Ctrl+B/I/U', 'Ctrl+E/R/J', 'Ctrl+]'], speed: { par: 75 },
      start: P('THÔNG BÁO', 'KHẨN: Lịch kiểm tra học kì đã thay đổi.', 'Các lớp khối 7 kiểm tra môn Tin học vào sáng Thứ Hai tuần sau. Học sinh có mặt tại phòng máy trước 7 giờ 15 phút, mang theo thẻ học sinh và bút.',
        'Lưu ý: không mang điện thoại vào phòng thi.', 'Ban Giám hiệu'),
      tasks: [
        { text: '"THÔNG BÁO": <b>Ctrl+B</b> (in đậm) rồi <b>Ctrl+E</b> (căn giữa).', keys: ['ctrl+b', 'ctrl+e'], check: (a) => a.all('THÔNG BÁO', (cs) => a.bold(cs)) && al(a, 'THÔNG BÁO') === 'center' },
        { text: 'In nghiêng cả dòng <b>"Lưu ý: …"</b> bằng <b>Ctrl+I</b>.', keys: ['ctrl+i'], check: (a) => a.all('Lưu ý: không mang điện thoại', (cs) => a.italic(cs)) },
        { text: 'Gạch chân <b>"Thứ Hai"</b> bằng <b>Ctrl+U</b>.', keys: ['ctrl+u'], check: (a) => a.all('Thứ Hai', (cs, el) => a.underline(cs, el)) },
        { text: 'Căn đều hai bên đoạn <b>"Các lớp khối 7…"</b> bằng <b>Ctrl+J</b>.', keys: ['ctrl+j'], check: (a) => al(a, 'Các lớp khối 7') === 'justify' },
        { text: 'Căn phải <b>"Ban Giám hiệu"</b> bằng <b>Ctrl+R</b>.', keys: ['ctrl+r'], check: (a) => al(a, 'Ban Giám hiệu') === 'right' },
        { text: 'Phóng to chữ <b>"KHẨN:"</b> bằng <b>Ctrl+]</b> (bấm vài lần).', keys: ['ctrl+]'], check: (a) => { const b = a.block('Ban Giám hiệu'); return !!b && a.all('KHẨN:', (cs) => a.pt(cs) > a.pt(getComputedStyle(b))); } },
      ],
    },
  ];
}

function EXCEL_EXERCISES_MORE() {
  const rows = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const head = { b: 1, al: 'center', fill: '#d9e1f2' };
  const money = (a, x) => ['currency', 'accounting'].includes(a.style(x).fmt);
  const noErr = (v) => !(typeof v === 'string' && v.startsWith('#'));

  const fund = [['02/09', 'Thu quỹ đầu năm', 'Thu', 1200000], ['05/09', 'Mua chổi, khăn lau', 'Chi', 150000], ['20/09', 'Ủng hộ bạn ốm', 'Chi', 300000], ['01/10', 'Bán giấy vụn', 'Thu', 450000],
    ['15/10', 'Mua hoa 20/10', 'Chi', 200000], ['02/11', 'Thu quỹ tháng 11', 'Thu', 800000], ['18/11', 'Hoa tặng thầy cô 20/11', 'Chi', 650000], ['25/11', 'Thưởng giải văn nghệ', 'Thu', 500000],
    ['05/12', 'In ảnh kỉ niệm', 'Chi', 180000], ['12/12', 'Thu quỹ tháng 12', 'Thu', 600000]];
  const sumOf = (k) => fund.filter((f) => f[2] === k).reduce((s, f) => s + f[3], 0);
  const c9 = { A1: 'QUỸ LỚP 7A1 – HỌC KÌ I', A3: 'Ngày', B3: 'Nội dung', C3: 'Loại', D3: 'Số tiền', F3: 'Tổng thu', F4: 'Tổng chi', F5: 'Tồn quỹ', F7: 'Số lần chi' };
  fund.forEach((f, i) => { const r = i + 4; c9['A' + r] = f[0]; c9['B' + r] = f[1]; c9['C' + r] = f[2]; c9['D' + r] = String(f[3]); });

  const st = [['Nguyễn Hải An', 8, 7.5, 9], ['Trần Thanh Bình', 6, 5.5, 7], ['Lê Bảo Chi', 9.5, 9, 8.5], ['Phạm Tiến Dũng', 4.5, 5, 4], ['Đỗ Hà Giang', 7, 8, 7.5], ['Vũ Minh Hải', 5, 6, 5.5], ['Hoàng Gia Khánh', 8.5, 8, 9], ['Bùi Diệu Linh', 3.5, 4.5, 5]];
  const avgOf = (n) => { const s = st.find((x) => x[0] === n); return s ? (s[1] + s[2] + s[3]) / 3 : NaN; };
  const loai = (x) => (x >= 8 ? 'giỏi' : x >= 6.5 ? 'khá' : x >= 5 ? 'trung bình' : 'yếu');
  const c10 = { A1: 'BẢNG ĐIỂM HỌC KÌ I – LỚP 8B', A3: 'STT', B3: 'Họ tên', C3: 'Toán', D3: 'Ngữ văn', E3: 'Tiếng Anh', F3: 'Điểm TB', G3: 'Xếp loại', H3: 'Hạng', J3: 'Số HS Giỏi' };
  st.forEach((s, i) => { const r = i + 4; c10['A' + r] = String(i + 1); c10['B' + r] = s[0]; c10['C' + r] = String(s[1]); c10['D' + r] = String(s[2]); c10['E' + r] = String(s[3]); });

  const menu = { BM: ['Bánh mì', 15000], XX: ['Xôi xéo', 12000], NC: ['Nước cam', 10000], TS: ['Trà sữa', 20000] };
  const ord = [['BM', 25], ['XX', 30], ['NC', 40], ['BM', 15], ['TS', 20], ['KM', 10], ['NC', 35]];
  const c11 = { A1: 'BÁN HÀNG CĂNG TIN – TUẦN 2', A3: 'Mã', B3: 'Tên món', C3: 'Số lượng', D3: 'Đơn giá', E3: 'Thành tiền', A11: 'Tổng cộng', G3: 'Mã', H3: 'Tên món', I3: 'Đơn giá' };
  ord.forEach((o, i) => { c11['A' + (i + 4)] = o[0]; c11['C' + (i + 4)] = String(o[1]); });
  Object.entries(menu).forEach(([k, v], i) => { c11['G' + (i + 4)] = k; c11['H' + (i + 4)] = v[0]; c11['I' + (i + 4)] = String(v[1]); });
  const look = (a, code) => { for (const r of rows(4, 12)) if (String(a.val('G' + r)).trim().toUpperCase() === code) return [a.val('H' + r), a.val('I' + r)]; return null; };

  const cls = [['6A', 45, 9], ['6B', 38, 0], ['6C', 52, 10], ['6D', 30, 6], ['6E', 0, 0], ['6F', 41, 8]];
  const c12 = { A1: 'BÁO CÁO THI ĐUA KHỐI 6', A3: 'Lớp', B3: 'Điểm cộng', C3: 'Số buổi', D3: 'TB mỗi buổi', E3: 'Tỉ lệ đạt', A11: 'Tổng', B11: '=SUM(B4:B7)',
    G3: 'Tra cứu lớp', H3: 'Điểm cộng', G4: '6C', H4: '=VLOOKUP(G4,A4:B9,2,FALSE)', G5: '6B ', H5: '=VLOOKUP(G5,A4:B9,2,FALSE)', G6: '6F', H6: '=VLOOKUP(G6,A4:B8,2,FALSE)' };
  cls.forEach((c, i) => { const r = i + 4; c12['A' + r] = c[0]; c12['B' + r] = String(c[1]); c12['C' + r] = String(c[2]); c12['D' + r] = `=B${r}/C${r}`; c12['E' + r] = `=B${r}/50`; });

  const c13 = { A1: 'LỊCH TRỰC NHẬT THÁNG 12', A3: 'Tuần', B3: 'Tổ', C3: 'Hoàn thành', E3: 'Bản sao' };
  [['Tuần 1', 'Tổ 1', 0.9], ['Tuần 2', 'Tổ 2', 0.75], ['Tuần 3', 'Tổ 3', 1], ['Tuần 4', 'Tổ 4', 0.85], ['Tuần 5', 'Tổ 1', 0.95], ['Tuần 6', 'Tổ 2', 0.8]].forEach((x, i) => { const r = i + 4; c13['A' + r] = x[0]; c13['B' + r] = x[1]; c13['C' + r] = String(x[2]); });

  return [
    {
      id: 'x9', title: 'Quỹ lớp 7A1', intro: 'Tình huống thật: thủ quỹ lớp tính tổng thu, tổng chi và tồn quỹ bằng SUMIF, COUNTIF; tô màu khoản chi lớn và vẽ biểu đồ.',
      skills: ['SUMIF', 'COUNTIF', 'Định dạng tiền', 'Conditional Formatting', 'Chart'],
      start: { cells: c9, styles: { 'A3:D3': head, 'F3:F7': { b: 1 } }, colW: { B: 170, F: 90 } },
      tasks: [
        { text: 'Ô <b>G3</b> (Tổng thu): dùng <b>SUMIF</b> cộng các khoản có Loại là <b>"Thu"</b>.', hint: '=SUMIF(C4:C13,"Thu",D4:D13)', check: (a) => a.formula('G3').includes('SUMIF') && a.val('G3') === sumOf('Thu') },
        { text: 'Ô <b>G4</b> (Tổng chi): dùng <b>SUMIF</b> cộng các khoản <b>"Chi"</b>.', check: (a) => a.formula('G4').includes('SUMIF') && a.val('G4') === sumOf('Chi') },
        { text: 'Ô <b>G5</b> (Tồn quỹ) = Tổng thu − Tổng chi (dùng công thức).', check: (a) => a.isF('G5') && a.val('G5') === sumOf('Thu') - sumOf('Chi') },
        { text: 'Ô <b>G7</b>: dùng <b>COUNTIF</b> đếm số lần chi tiền.', check: (a) => a.formula('G7').includes('COUNTIF') && a.val('G7') === fund.filter((f) => f[2] === 'Chi').length },
        { text: 'Định dạng tiền (<b>Accounting</b> hoặc <b>Currency</b>) cho D4:D13 và G3:G5.', check: (a) => [...a.range('D4:D13'), ...a.range('G3:G5')].every((x) => money(a, x)) },
        { text: 'Tô màu các khoản <b>lớn hơn 500000</b> ở cột Số tiền (D4:D13): <b>Conditional Formatting › Greater Than</b>.', check: (a) => a.S.cond.some((k) => k.op === 'gt' && Number(k.v1) === 500000 && k.c1 <= 3 && k.c2 >= 3 && k.r1 <= 3 && k.r2 >= 12) },
        { text: 'Chọn F3:G4 và chèn một <b>biểu đồ</b> so sánh Tổng thu – Tổng chi.', check: (a) => a.S.charts.length > 0 },
      ],
    },
    {
      id: 'x10', title: 'Bảng điểm & xếp hạng', intro: 'Tình huống thật: giáo viên chủ nhiệm tính điểm trung bình, xếp loại bằng IF lồng nhau, xếp hạng bằng RANK, sắp xếp và vẽ biểu đồ.',
      skills: ['AVERAGE', 'IF lồng', 'RANK', 'COUNTIF', 'Sort', 'Chart'],
      start: { cells: c10, styles: { 'A3:H3': head, J3: { b: 1 } }, colW: { B: 150, J: 90 } },
      tasks: [
        { text: 'Cột <b>Điểm TB</b> (F4:F11): dùng <b>AVERAGE</b> cho 3 môn, hiển thị <b>1 chữ số thập phân</b>.', check: (a) => rows(4, 11).every((r) => a.formula('F' + r).includes('AVERAGE') && a.near(a.val('F' + r), avgOf(a.val('B' + r)), 1e-6) && a.style('F' + r).dec === 1) },
        { text: 'Cột <b>Xếp loại</b> (G4:G11) dùng <b>IF</b> lồng nhau: TB ≥ 8 "Giỏi"; ≥ 6.5 "Khá"; ≥ 5 "Trung bình"; còn lại "Yếu".', hint: '=IF(F4>=8,"Giỏi",IF(F4>=6.5,"Khá",IF(F4>=5,"Trung bình","Yếu")))',
          check: (a) => rows(4, 11).every((r) => a.formula('G' + r).includes('IF') && String(a.val('G' + r)).trim().toLowerCase() === loai(avgOf(a.val('B' + r)))) },
        { text: 'Cột <b>Hạng</b> (H4:H11): dùng <b>RANK</b> xếp hạng theo Điểm TB (cao nhất hạng 1).', hint: '=RANK(F4,$F$4:$F$11)',
          check: (a) => rows(4, 11).every((r) => { const m = avgOf(a.val('B' + r)); return a.formula('H' + r).includes('RANK') && a.val('H' + r) === 1 + st.filter((s) => (s[1] + s[2] + s[3]) / 3 > m + 1e-9).length; }) },
        { text: 'Ô <b>K3</b>: dùng <b>COUNTIF</b> đếm số học sinh xếp loại "Giỏi".', check: (a) => a.formula('K3').includes('COUNTIF') && a.val('K3') === st.filter((s) => loai((s[1] + s[2] + s[3]) / 3) === 'giỏi').length },
        { text: '<b>Sắp xếp</b> bảng (A3:H11) theo Điểm TB <b>giảm dần</b>.', hint: 'Bấm một ô trong cột F › Data › Sort Largest to Smallest.',
          check: (a) => { const v = rows(4, 11).map((r) => avgOf(a.val('B' + r))); return v.every((x) => !isNaN(x)) && v.every((x, i) => !i || x <= v[i - 1] + 1e-9); } },
        { text: 'Chèn <b>biểu đồ cột</b> (Column) thể hiện Điểm TB của từng bạn.', check: (a) => a.S.charts.some((c) => c.type === 'column') },
      ],
    },
    {
      id: 'x11', title: 'Căng tin: tra cứu bằng XLOOKUP', intro: 'Tình huống thật: tra tên món và đơn giá từ bảng giá bằng XLOOKUP (có giá trị "không tìm thấy"), tính thành tiền và cập nhật bảng giá.',
      skills: ['XLOOKUP', 'Tham chiếu tuyệt đối', 'SUM', 'Định dạng tiền'],
      start: { cells: c11, styles: { 'A3:E3': head, 'G3:I3': head, A11: { b: 1 } }, colW: { B: 110, H: 110 } },
      tasks: [
        { text: 'Cột <b>Tên món</b> (B4:B10): dùng <b>XLOOKUP</b> tra mã ở cột A trong bảng giá; mã không có thì hiện <b>"Không có"</b>.', hint: '=XLOOKUP(A4,$G$4:$G$8,$H$4:$H$8,"Không có")',
          check: (a) => rows(4, 10).every((r) => { const l = look(a, ord[r - 4][0]); return a.formula('B' + r).includes('XLOOKUP') && String(a.val('B' + r)) === (l ? String(l[0]) : 'Không có'); }) },
        { text: 'Cột <b>Đơn giá</b> (D4:D10): tra đơn giá bằng <b>XLOOKUP</b>; mã không có thì đơn giá là <b>0</b>.', check: (a) => rows(4, 10).every((r) => { const l = look(a, ord[r - 4][0]); return a.formula('D' + r).includes('LOOKUP') && a.val('D' + r) === (l ? Number(l[1]) : 0); }) },
        { text: 'Cột <b>Thành tiền</b> (E4:E10) = Số lượng × Đơn giá.', check: (a) => rows(4, 10).every((r) => a.isF('E' + r) && a.val('E' + r) === a.val('C' + r) * a.val('D' + r)) },
        { text: 'Ô <b>E11</b>: tổng doanh thu bằng <b>SUM</b>.', check: (a) => a.formula('E11').includes('SUM') && a.val('E11') === rows(4, 10).reduce((s, r) => s + (Number(a.val('E' + r)) || 0), 0) && a.val('E11') > 0 },
        { text: 'Căng tin bán thêm món mới: ghi vào hàng 8 của bảng giá: <b>G8 = KM</b>, <b>H8 = Kem que</b>, <b>I8 = 8000</b>. Món "KM" phải tự hiện tên và giá.', check: (a) => String(a.val('G8')).trim().toUpperCase() === 'KM' && a.val('B9') === 'Kem que' && a.val('D9') === 8000 },
        { text: 'Định dạng tiền (<b>Accounting/Currency</b>) cho D4:E11 và I4:I8.', check: (a) => [...a.range('D4:E10'), 'E11', ...a.range('I4:I8')].every((x) => money(a, x)) },
      ],
    },
    {
      id: 'x12', title: '🩺 Bác sĩ tài liệu: Bảng tính lỗi', intro: 'Tệp "bị bệnh": đầy #DIV/0!, #N/A, tổng tính thiếu, tiêu đề gộp sai. Hãy tìm nguyên nhân và chữa từng lỗi!',
      skills: ['IFERROR', '#DIV/0!', '#N/A', 'VLOOKUP', 'Percent'],
      start: { cells: c12, styles: { 'A3:E3': head, 'G3:H3': head, A11: { b: 1 } }, merges: ['A1:B1'], colW: { A: 70, D: 100, G: 90 } },
      tasks: [
        { text: 'Cột <b>D</b> báo <b>#DIV/0!</b> vì có lớp 0 buổi. Sửa D4:D9 thành <b>=IFERROR(B4/C4,0)</b> để lỗi hiện thành 0.', check: (a) => rows(4, 9).every((r) => a.formula('D' + r).includes('IFERROR') && a.near(a.val('D' + r), cls[r - 4][2] ? cls[r - 4][1] / cls[r - 4][2] : 0, 1e-6)) },
        { text: 'Ô <b>B11</b> tính tổng còn thiếu 2 lớp cuối: sửa để cộng đủ <b>B4:B9</b>.', check: (a) => a.formula('B11').includes('SUM') && a.val('B11') === cls.reduce((s, c) => s + c[1], 0) },
        { text: 'Ô <b>H5</b> báo <b>#N/A</b> vì ô G5 gõ thừa dấu cách ("6B "). Sửa G5 thành <b>6B</b>.', check: (a) => a.val('H5') === 38 },
        { text: 'Ô <b>H6</b> báo <b>#N/A</b> vì vùng tra cứu thiếu hàng: sửa công thức để vùng là <b>A4:B9</b>.', check: (a) => a.formula('H6').includes('B9') && a.val('H6') === 41 },
        { text: 'Cột <b>Tỉ lệ đạt</b> (E4:E9) đang hiện số thập phân: định dạng <b>Percent</b>.', check: (a) => a.range('E4:E9').every((x) => a.style(x).fmt === 'percent') },
        { text: 'Tiêu đề đang gộp sai A1:B1: gộp lại cho đúng <b>A1:E1</b> (Merge &amp; Center).', hint: 'Bỏ gộp cũ (Unmerge) rồi chọn A1:E1 › Merge & Center.', check: (a) => a.merged('A1:E1') && rows(4, 9).every((r) => noErr(a.val('D' + r))) },
      ],
    },
    {
      id: 'x13', title: '⚡ Tốc độ: Excel bằng phím tắt', intro: 'Thử thách tốc độ: dùng phím tắt thay chuột. Dưới 60 giây và dùng đủ phím tắt = 3 sao ⭐⭐⭐.',
      skills: ['Ctrl+B/I', 'Ctrl+C/V', 'Ctrl+Shift+%'], speed: { par: 60 },
      start: { cells: c13, colW: { A: 80 } },
      tasks: [
        { text: 'Chọn A3:C3, in đậm bằng <b>Ctrl+B</b>.', keys: ['ctrl+b'], check: (a) => a.range('A3:C3').every((x) => a.style(x).b) },
        { text: 'In nghiêng tiêu đề A1 bằng <b>Ctrl+I</b>.', keys: ['ctrl+i'], check: (a) => !!a.style('A1').i },
        { text: 'Chép A4:A9 sang E4:E9 bằng <b>Ctrl+C</b> rồi <b>Ctrl+V</b>.', keys: ['ctrl+c', 'ctrl+v'], check: (a) => [4, 5, 6, 7, 8, 9].every((r) => a.val('E' + r) === a.val('A' + r) && a.val('E' + r) !== '') },
        { text: 'Chọn C4:C9, định dạng phần trăm bằng <b>Ctrl+Shift+%</b>.', keys: ['ctrl+shift+%'], check: (a) => a.range('C4:C9').every((x) => a.style(x).fmt === 'percent') },
      ],
    },
  ];
}

function PPT_EXERCISES_MORE(makeSlide) {
  const { rgb, green, white } = OFX;
  const pres = (slides, theme = 'office') => ({ theme, slides });
  const S = (layout, t) => makeSlide(layout, t);
  const titles = (a) => a.P.slides.map((_, i) => a.title(i));
  return [
    {
      id: 'p9', title: 'Thuyết trình 5 slide – Slide Master', intro: 'Tình huống thật: nhóm em thuyết trình "Bảo vệ môi trường". Dùng Slide Master để đổi một lần cho mọi slide, thêm chân trang, chủ đề và hiệu ứng.',
      skills: ['Slide Master', 'Footer', 'Theme', 'Transitions', 'Notes'],
      start: () => pres([S('title', { title: 'Bảo vệ môi trường', subtitle: 'Nhóm 3 – Lớp 7A1' }), S('titleContent', { title: 'Vì sao phải bảo vệ môi trường?', body: 'Môi trường cho ta không khí, nước, thức ăn\nÔ nhiễm gây bệnh cho con người\nĐộng vật mất nơi sống' }),
        S('titleContent', { title: 'Ô nhiễm không khí', body: 'Khói xe, khói nhà máy\nĐốt rác, đốt rơm rạ\nGây bệnh hô hấp' }), S('titleContent', { title: 'Ô nhiễm nguồn nước', body: 'Rác thải nhựa xuống sông, hồ\nNước thải chưa xử lý\nCá chết, nước bốc mùi' }),
        S('titleContent', { title: 'Chúng em làm gì?', body: 'Phân loại rác tại nguồn\nTrồng thêm cây xanh\nĐi xe đạp, đi bộ khi có thể' })]),
      tasks: [
        { text: '<b>View › Slide Master</b>: đổi màu chữ tiêu đề thành <b>xanh lá</b> (Green) – áp dụng cho mọi slide.', check: (a) => !!a.P.master && a.P.slides.every((s, i) => a.els(i, (e) => e.ph === 'title').every((e) => green(a.rgb(e.st.color)))) },
        { text: 'Trong Slide Master, đổi phông chữ tiêu đề thành <b>Cambria</b>.', check: (a) => !!a.P.master && a.P.slides.every((s, i) => a.els(i, (e) => e.ph === 'title').every((e) => e.st.font === 'Cambria')) },
        { text: 'Trong Slide Master, thêm chân trang <b>"Nhóm 3 – Lớp 7A1"</b> hiện trên <b>mọi</b> slide.', check: (a) => a.P.slides.every((s, i) => a.els(i, (e) => e.mf && /nhóm 3/i.test(a.text(e))).length > 0) },
        { text: 'Áp dụng một <b>Theme</b> (chủ đề) bất kì khác Office.', check: (a) => a.P.theme !== 'office' },
        { text: 'Áp dụng hiệu ứng chuyển slide (<b>Transition</b>) cho <b>tất cả</b> slide.', check: (a) => a.P.slides.every((s) => s.transition && s.transition !== 'none') },
        { text: 'Thêm ghi chú người nói (<b>Notes</b>) cho slide cuối: <b>"Cảm ơn cô và các bạn đã lắng nghe"</b>.', check: (a) => /cảm ơn/i.test(a.P.slides[a.P.slides.length - 1].notes || '') },
      ],
    },
    {
      id: 'p10', title: '🩺 Bác sĩ tài liệu: Slide quá tải', intro: 'Tệp "bị bệnh": slide nhồi 10 dòng, chữ bé xíu, thiếu tiêu đề, chữ đỏ trên nền đỏ, slide bị trùng. Hãy chữa để bài thuyết trình dễ xem!',
      skills: ['Bố cục slide', 'Cỡ chữ', 'Màu tương phản', 'Xoá/Nhân bản slide'],
      start: () => {
        const s = [S('title', { title: 'BẢO VỆ MÔI TRƯỜNG', subtitle: 'Bài thuyết trình nhóm 2' }),
          S('titleContent', { title: 'Các loại rác thải', body: 'Rác hữu cơ: vỏ trái cây, rau thừa\nRác giấy: báo cũ, vở cũ\nRác nhựa: chai, túi nilon\nRác kim loại: lon nước\nRác thuỷ tinh: chai lọ vỡ\nRác điện tử: pin, điện thoại hỏng\nRác vải: quần áo cũ\nRác cao su: lốp xe\nRác y tế: khẩu trang đã dùng\nRác xây dựng: gạch vỡ' }),
          S('titleContent', { title: 'Tác hại của rác thải', body: 'Gây mùi hôi, ruồi muỗi\nLàm tắc cống, ngập úng\nNhựa trôi ra biển hại sinh vật\nPin rò rỉ chất độc vào đất' }),
          S('titleContent', { title: '', body: 'Phân loại rác tại nguồn\nTái chế giấy, nhựa, lon\nHạn chế dùng túi nilon' }),
          S('title', { title: 'Lời kêu gọi', subtitle: 'Mỗi bạn một hành động nhỏ!' }),
          S('title', { title: 'BẢO VỆ MÔI TRƯỜNG', subtitle: 'Bài thuyết trình nhóm 2' })];
        s[2].els.filter((e) => e.ph === 'body').forEach((e) => (e.st.fontSize = 12));
        s[4].bg = '#d32f2f'; s[4].els.forEach((e) => (e.st.color = '#ff1a1a'));
        return pres(s);
      },
      tasks: [
        { text: 'Slide <b>"Các loại rác thải"</b> nhồi 10 dòng: tách thành <b>2 slide</b> cùng tiêu đề, mỗi slide <b>tối đa 5 dòng</b>, không bỏ mất ý nào.', hint: 'Chuột phải hình thu nhỏ › Duplicate Slide, rồi xoá bớt dòng ở mỗi slide.',
          check: (a) => { const ix = titles(a).map((t, i) => (/^các loại rác thải/i.test(t) ? i : -1)).filter((i) => i >= 0); if (ix.length < 2) return false; const L = ix.map((i) => a.els(i, (e) => e.ph === 'body').flatMap((e) => a.lines(e))); return L.every((l) => l.length <= 5 && l.length > 0) && new Set(L.flat()).size >= 10; } },
        { text: 'Slide <b>"Tác hại của rác thải"</b>: chữ nội dung 12 pt quá nhỏ – tăng lên <b>ít nhất 24 pt</b>.', hint: 'Bấm vào viền khung nội dung (chọn cả khung) rồi đổi cỡ chữ.',
          check: (a) => { const i = a.findSlide(/tác hại/i); return i >= 0 && a.els(i, (e) => e.ph === 'body').every((e) => e.st.fontSize >= 24); } },
        { text: 'Có một slide <b>thiếu tiêu đề</b> (nội dung về phân loại, tái chế): đặt tiêu đề <b>"Giải pháp"</b>.', check: (a) => { const i = a.findSlide(/giải pháp/i); return i >= 0 && a.els(i, (e) => e.ph === 'body').some((e) => /phân loại/i.test(a.text(e))); } },
        { text: 'Slide <b>"Lời kêu gọi"</b> có chữ đỏ trên nền đỏ, không đọc được: đổi màu tiêu đề thành <b>trắng</b> (White).', check: (a) => { const i = a.findSlide(/lời kêu gọi/i); return i >= 0 && a.els(i, (e) => e.ph === 'title').every((e) => white(a.rgb(e.st.color))); } },
        { text: 'Slide cuối bị <b>trùng</b> với slide tiêu đề: xoá slide trùng (chỉ giữ 1 slide "BẢO VỆ MÔI TRƯỜNG").', check: (a) => titles(a).filter((t) => /^bảo vệ môi trường$/i.test(t.trim())).length === 1 },
      ],
    },
    {
      id: 'p11', title: '⚡ Tốc độ: PowerPoint bằng phím tắt', intro: 'Thử thách tốc độ: dùng phím tắt thay chuột. Dưới 45 giây và dùng đủ phím tắt = 3 sao ⭐⭐⭐.',
      skills: ['Ctrl+M', 'Ctrl+B/I', 'F5'], speed: { par: 45 },
      start: () => pres([S('title', { title: 'Câu lạc bộ Tin học', subtitle: 'Buổi sinh hoạt tháng 12' }), S('titleContent', { title: 'Nội dung', body: 'Giới thiệu thành viên\nTrò chơi gõ phím' })]),
      tasks: [
        { text: 'Thêm <b>2 slide mới</b> bằng <b>Ctrl+M</b>.', keys: ['ctrl+m'], check: (a) => a.P.slides.length >= 4 },
        { text: 'Bấm đúp vào tiêu đề slide 1, chọn hết chữ (Ctrl+A) và in đậm bằng <b>Ctrl+B</b>.', keys: ['ctrl+b'], check: (a) => a.els(0, (e) => e.ph === 'title').some((e) => e.st.bold || /<(b|strong)[\s>]|font-weight:\s*(bold|[6-9]00)/i.test(e.html || '')) },
        { text: 'In nghiêng phụ đề slide 1 bằng <b>Ctrl+I</b>.', keys: ['ctrl+i'], check: (a) => a.els(0, (e) => e.ph === 'subtitle').some((e) => e.st.italic || /<(i|em)[\s>]|font-style:\s*italic/i.test(e.html || '')) },
        { text: 'Trình chiếu từ đầu bằng <b>F5</b> (Esc để thoát).', keys: ['f5'], check: (a) => a.played },
      ],
    },
  ];
}

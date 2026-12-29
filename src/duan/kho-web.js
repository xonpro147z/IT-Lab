// 12 dự án trang web (HTML, CSS, JavaScript). web: mã từng tệp, đánh số bước như kho-py.js. js: bài kiểm tra chạy ngay trong trang của em.
const co = (s, n = 1) => `return document.querySelectorAll(${JSON.stringify(s)}).length >= ${n} || 'Chưa thấy đủ ${n} thẻ ${s.replace(/'/g, '')}.'`;
const V = (id, lv, t, mo, kn, chuyen, b, web) => ({ id, app: 'web', lv, t, mo, kn, chuyen, b, web });
const khung = (t, than, js = true) => `1|<!DOCTYPE html>
1|<html lang="vi">
1|<head>
1|  <meta charset="utf-8">
1|  <title>${t}</title>
1|  <link rel="stylesheet" href="style.css">
1|</head>
1|<body>
${than}
${js ? '1|  <script src="script.js"></script>\n' : ''}1|</body>
1|</html>`;
export const WEB = [
  V('web-gioi-thieu', 1, 'Trang giới thiệu bản thân', 'Trang web đầu tiên của em: tên, ảnh, sở thích.', ['h1', 'img', 'ul', 'CSS'], 'Mỗi lập trình viên đều bắt đầu từ một trang giới thiệu. Trang này có tên em, vài sở thích và màu em thích.', [
    { t: 'Tên và lời chào', g: 'Trong `index.html`, viết tên em trong thẻ `<h1>` và một câu giới thiệu trong thẻ `<p>`.', h: ['Thẻ mở `<h1>` phải có thẻ đóng `</h1>`.'], js: [['Có tiêu đề h1', `const e=document.querySelector('h1');return !!e&&e.textContent.trim().length>=2||'Thẻ h1 chưa có tên em.'`], ['Có đoạn văn p', `const e=document.querySelector('p');return !!e&&e.textContent.trim().length>=10||'Viết thêm vài chữ trong thẻ p nhé.'`]] },
    { t: 'Danh sách sở thích', g: 'Thêm tiêu đề `<h2>` và danh sách `<ul>` có ít nhất ba sở thích, mỗi sở thích trong một thẻ `<li>`.', h: ['`<ul>` là khung, `<li>` là từng dòng bên trong.'], js: [['Có h2', co('h2')], ['Có ít nhất 3 mục li trong ul', co('ul li', 3)]] },
    { t: 'Trang trí bằng CSS', g: 'Trong `style.css`, đổi màu nền trang, màu chữ của `h1` và căn giữa `h1`.', h: ['`body { background: … }` và `h1 { color: …; text-align: center; }`'], js: [['Nền trang có màu', `const c=getComputedStyle(document.body).backgroundColor;return !/rgba\\(0, 0, 0, 0\\)|rgb\\(255, 255, 255\\)/.test(c)||'Nền trang vẫn đang trắng.'`], ['h1 đổi màu chữ', `return getComputedStyle(document.querySelector('h1')).color!=='rgb(0, 0, 0)'||'Chữ h1 vẫn màu đen.'`], ['h1 căn giữa', `return getComputedStyle(document.querySelector('h1')).textAlign==='center'||'h1 chưa căn giữa.'`]] },
    { t: 'Khung thẻ đẹp', g: 'Bọc nội dung trong `<div class="the">`. Cho khung nền trắng, bo góc và khoảng đệm bên trong.', h: ['`.the { background: white; border-radius: 16px; padding: 24px; }`'], js: [['Có khung .the', co('.the')], ['Bo góc và có khoảng đệm', `const s=getComputedStyle(document.querySelector('.the'));return parseFloat(s.borderTopLeftRadius)>=4&&parseFloat(s.paddingTop)>=8||'Thêm border-radius và padding cho .the.'`]] },
  ], { 'index.html': khung('Giới thiệu', `4|  <div class="the">
1|  <h1>Nguyễn Minh An</h1>
1|  <p>Em học lớp 6, thích máy tính và những con mèo.</p>
2|  <h2>Em thích</h2>
2|  <ul>
2|    <li>Lập trình Scratch</li>
2|    <li>Đọc truyện tranh</li>
2|    <li>Đá bóng</li>
2|  </ul>
4|  </div>`, false), 'style.css': `3|body { background: #d8f1ec; font-family: sans-serif; }
3|h1 { color: #0b7f76; text-align: center; }
4|.the { background: white; max-width: 460px; margin: 40px auto; padding: 24px; border-radius: 16px; }` }),
  V('web-truong-hoc', 1, 'Website trường học', 'Trang có menu, ảnh bìa và ba khối tin tức.', ['nav', 'flex', 'section'], 'Trường em cần một trang giới thiệu cho phụ huynh. Em dựng khung trang có menu, lời chào và tin tức.', [
    { t: 'Menu trên cùng', g: 'Tạo thẻ `<nav>` có ít nhất ba liên kết `<a>`: Trang chủ, Tin tức, Liên hệ.', h: ['Mỗi liên kết: `<a href="#tin">Tin tức</a>`.'], js: [['Có nav với 3 liên kết', co('nav a', 3)]] },
    { t: 'Lời chào', g: 'Thêm `<header>` có tên trường trong `<h1>` và một câu giới thiệu.', h: ['Đặt header ngay dưới nav.'], js: [['Có header và h1', co('header h1')], ['Có câu giới thiệu', co('header p')]] },
    { t: 'Ba khối tin', g: 'Thêm `<section id="tin">` có ba thẻ `<article>`, mỗi thẻ gồm `<h3>` và `<p>`.', h: ['Làm xong một article rồi sao chép hai lần, đổi nội dung.'], js: [['Có 3 article', co('#tin article', 3)], ['Mỗi tin có h3 và p', `return [...document.querySelectorAll('#tin article')].every(a=>a.querySelector('h3')&&a.querySelector('p'))||'Có tin còn thiếu h3 hoặc p.'`]] },
    { t: 'Xếp tin nằm ngang', g: 'Dùng `display: flex` cho `#tin` để ba khối nằm cạnh nhau, có khoảng cách `gap`.', h: ['`#tin { display: flex; gap: 16px; }` và `article { flex: 1; }`'], js: [['Ba tin nằm cùng hàng', `const a=[...document.querySelectorAll('#tin article')].map(e=>e.getBoundingClientRect().top);return Math.max(...a)-Math.min(...a)<4||'Các tin vẫn xếp dọc.'`], ['Có khoảng cách', `return parseFloat(getComputedStyle(document.querySelector('#tin')).columnGap)>0||'Thêm gap cho #tin.'`]] },
  ], { 'index.html': khung('Trường THCS Hoa Sen', `1|  <nav>
1|    <a href="#">Trang chủ</a>
1|    <a href="#tin">Tin tức</a>
1|    <a href="#lien-he">Liên hệ</a>
1|  </nav>
2|  <header>
2|    <h1>Trường THCS Hoa Sen</h1>
2|    <p>Nơi mỗi ngày đến trường là một ngày khám phá.</p>
2|  </header>
3|  <section id="tin">
3|    <article><h3>Hội thao</h3><p>Lớp 6A giành giải nhất kéo co.</p></article>
3|    <article><h3>Câu lạc bộ Tin học</h3><p>Sinh hoạt chiều thứ Tư hằng tuần.</p></article>
3|    <article><h3>Thư viện mới</h3><p>Thêm 300 đầu sách khoa học.</p></article>
3|  </section>`, false), 'style.css': `1|body { margin: 0; font-family: sans-serif; }
1|nav { background: #0d3f45; padding: 12px; }
1|nav a { color: white; margin-right: 16px; }
2|header { background: #ffe3a3; padding: 40px; text-align: center; }
4|#tin { display: flex; gap: 16px; padding: 24px; }
4|article { flex: 1; background: #eef6f5; padding: 16px; border-radius: 12px; }` }),
  V('web-tra-sua', 2, 'Website bán trà sữa', 'Thực đơn có nút Thêm và tổng tiền tự cộng.', ['button', 'addEventListener', 'số'], 'Quán trà sữa của anh chị lớp 9 cần một trang đặt món. Khách bấm Thêm, tổng tiền tự tăng.', [
    { t: 'Thực đơn', g: 'Tạo ba khối `<div class="mon">`, mỗi khối có tên món `<h3>`, giá trong `<span class="gia">` và một `<button>`.', h: ['Giá chỉ ghi số, ví dụ `25000`, để tính toán dễ hơn.'], js: [['Có 3 món', co('.mon', 3)], ['Mỗi món có giá là số và nút bấm', `return [...document.querySelectorAll('.mon')].every(m=>m.querySelector('button')&&Number(m.querySelector('.gia')?.textContent)>0)||'Có món thiếu nút hoặc giá chưa phải là số.'`]] },
    { t: 'Ô tổng tiền', g: 'Thêm `<p>Tổng: <b id="tong">0</b> đồng</p>` ở dưới thực đơn.', h: ['`id` giúp JavaScript tìm đúng thẻ.'], js: [['Có #tong bắt đầu bằng 0', `const e=document.getElementById('tong');return !!e&&e.textContent.trim()==='0'||'Chưa có thẻ id="tong" ghi số 0.'`]] },
    { t: 'Bấm nút thì cộng tiền', g: 'Trong `script.js`, khi bấm nút của món nào thì cộng giá món đó vào tổng.', h: ['`document.querySelectorAll(".mon").forEach((mon) => { … })`', 'Đọc giá: `Number(mon.querySelector(".gia").textContent)`.'], js: [['Bấm món 1 rồi món 2, tổng đúng', `const m=[...document.querySelectorAll('.mon')],g=x=>Number(x.querySelector('.gia').textContent),t=()=>Number(document.getElementById('tong').textContent.replace(/\\D/g,''));const a=t();m[0].querySelector('button').click();m[1].querySelector('button').click();return t()-a===g(m[0])+g(m[1])||'Tổng sau khi bấm là '+t()+', cần '+(a+g(m[0])+g(m[1]))+'.'`]] },
    { t: 'Nút Xoá hết', g: 'Thêm `<button id="xoa">Xoá hết</button>`. Bấm vào thì tổng trở về 0.', h: ['Nhớ đưa biến tổng về 0, không chỉ đổi chữ.'], js: [['Bấm Xoá thì về 0 và cộng lại từ đầu', `const m=document.querySelector('.mon'),t=()=>Number(document.getElementById('tong').textContent.replace(/\\D/g,'')),x=document.getElementById('xoa');if(!x)return 'Chưa có nút id="xoa".';m.querySelector('button').click();x.click();if(t()!==0)return 'Tổng chưa về 0.';m.querySelector('button').click();return t()===Number(m.querySelector('.gia').textContent)||'Sau khi xoá, tổng cộng tiếp từ số cũ.'`]] },
  ], { 'index.html': khung('Trà sữa Mây', `1|  <h1>Trà sữa Mây</h1>
1|  <div class="mon"><h3>Trà sữa truyền thống</h3><span class="gia">25000</span> đồng <button>Thêm</button></div>
1|  <div class="mon"><h3>Trà đào</h3><span class="gia">30000</span> đồng <button>Thêm</button></div>
1|  <div class="mon"><h3>Matcha latte</h3><span class="gia">35000</span> đồng <button>Thêm</button></div>
2|  <p>Tổng: <b id="tong">0</b> đồng</p>
4|  <button id="xoa">Xoá hết</button>`), 'style.css': `1|body { font-family: sans-serif; background: #fff4e3; padding: 24px; }
1|.mon { background: white; padding: 12px 18px; margin: 10px 0; border-radius: 14px; }
1|button { background: #c9772b; color: white; border: 0; border-radius: 10px; padding: 8px 14px; }`, 'script.js': `3|let tong = 0;
3|const o = document.getElementById("tong");
3|document.querySelectorAll(".mon").forEach((mon) => {
3|  mon.querySelector("button").addEventListener("click", () => {
3|    tong = tong + Number(mon.querySelector(".gia").textContent);
3|    o.textContent = tong;
3|  });
3|});
4|document.getElementById("xoa").addEventListener("click", () => {
4|  tong = 0;
4|  o.textContent = tong;
4|});` }),
  V('web-may-tinh', 2, 'Website bán máy tính', 'Danh sách máy và bộ lọc theo loại.', ['data-*', 'filter', 'class'], 'Cửa hàng có cả máy để bàn lẫn laptop. Khách muốn lọc nhanh thứ mình cần.', [
    { t: 'Danh sách máy', g: 'Tạo bốn `<div class="may">`, mỗi khối có `data-loai="laptop"` hoặc `data-loai="de-ban"`, tên trong `<h3>`. Có đủ cả hai loại.', h: ['`data-loai` là nhãn em tự đặt để JavaScript đọc.'], js: [['Có 4 máy, đủ hai loại', `const L=[...document.querySelectorAll('.may')].map(e=>e.dataset.loai);return L.length>=4&&L.includes('laptop')&&L.includes('de-ban')||'Cần 4 khối .may, có cả laptop và de-ban.'`]] },
    { t: 'Lưới sản phẩm', g: 'Bọc bốn máy trong `<div class="luoi">` và dùng `display: grid` chia hai cột.', h: ['`grid-template-columns: 1fr 1fr;`'], js: [['Hai cột', `const s=getComputedStyle(document.querySelector('.luoi')||document.body);return s.display==='grid'&&s.gridTemplateColumns.split(' ').length===2||'.luoi chưa chia hai cột.'`]] },
    { t: 'Ba nút lọc', g: 'Thêm ba nút có `data-loc` là `tat-ca`, `laptop`, `de-ban`.', h: ['Đặt các nút phía trên lưới.'], js: [['Đủ ba nút', `return ['tat-ca','laptop','de-ban'].every(k=>document.querySelector('button[data-loc="'+k+'"]'))||'Thiếu nút lọc.'`]] },
    { t: 'Lọc khi bấm', g: 'Bấm nút nào thì chỉ hiện máy thuộc loại đó. Nút tất cả hiện lại hết.', h: ['Duyệt từng máy, đặt `may.hidden = true` hoặc `false`.', 'Hiện khi `loc === "tat-ca" || may.dataset.loai === loc`.'], js: [['Lọc laptop rồi hiện lại tất cả', `const b=k=>document.querySelector('button[data-loc="'+k+'"]'),v=()=>[...document.querySelectorAll('.may')].filter(e=>e.offsetParent!==null);b('laptop').click();if(!v().length||!v().every(e=>e.dataset.loai==='laptop'))return 'Bấm laptop nhưng vẫn hiện máy khác.';b('tat-ca').click();return v().length===document.querySelectorAll('.may').length||'Nút tất cả chưa hiện lại hết.'`]] },
  ], { 'index.html': khung('Máy tính Sao Biển', `1|  <h1>Máy tính Sao Biển</h1>
3|  <button data-loc="tat-ca">Tất cả</button>
3|  <button data-loc="laptop">Laptop</button>
3|  <button data-loc="de-ban">Để bàn</button>
2|  <div class="luoi">
1|  <div class="may" data-loai="laptop"><h3>Laptop học tập</h3><p>RAM 8 GB, SSD 256 GB</p></div>
1|  <div class="may" data-loai="de-ban"><h3>Máy phòng Tin</h3><p>RAM 8 GB, SSD 512 GB</p></div>
1|  <div class="may" data-loai="laptop"><h3>Laptop đồ hoạ</h3><p>RAM 16 GB, SSD 1 TB</p></div>
1|  <div class="may" data-loai="de-ban"><h3>Máy chơi game</h3><p>RAM 32 GB, SSD 1 TB</p></div>
2|  </div>`), 'style.css': `1|body { font-family: sans-serif; background: #eef3fb; padding: 24px; }
1|.may { background: white; padding: 16px; border-radius: 12px; }
2|.luoi { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 14px; }`, 'script.js': `4|document.querySelectorAll("button[data-loc]").forEach((nut) => {
4|  nut.addEventListener("click", () => {
4|    const loc = nut.dataset.loc;
4|    document.querySelectorAll(".may").forEach((may) => {
4|      may.hidden = !(loc === "tat-ca" || may.dataset.loai === loc);
4|    });
4|  });
4|});` }),
  V('web-portfolio', 2, 'Portfolio cá nhân', 'Trang khoe sản phẩm, có chế độ sáng và tối.', ['biến CSS', 'classList', 'grid'], 'Portfolio là nơi em trưng bày sản phẩm mình đã làm. Trang của em sẽ có nút chuyển sáng, tối.', [
    { t: 'Phần giới thiệu', g: 'Có `<h1>` ghi tên và `<p class="nghe">` ghi điều em đang học.', h: ['`class` có thể đặt cho nhiều thẻ, `id` chỉ dùng một lần.'], js: [['Có h1 và p.nghe', `return !!document.querySelector('h1')&&!!document.querySelector('p.nghe')||'Thiếu h1 hoặc p.nghe.'`]] },
    { t: 'Ba sản phẩm', g: 'Tạo ít nhất ba thẻ `<figure>`, mỗi thẻ có một khối màu `<div class="anh">` và `<figcaption>` ghi tên sản phẩm. Khối màu cao ít nhất 80px.', h: ['Khối `div` trống không tự có chiều cao, phải đặt `height`.'], js: [['3 sản phẩm có chú thích', co('figure figcaption', 3)], ['Khối màu đủ cao', `return [...document.querySelectorAll('figure .anh')].every(e=>e.offsetHeight>=80)&&document.querySelectorAll('figure .anh').length>=3||'Khối .anh cần cao ít nhất 80px.'`]] },
    { t: 'Biến màu', g: 'Khai báo `--nen` và `--chu` trong `:root`, rồi dùng cho nền và chữ của `body`.', h: ['Dùng biến: `background: var(--nen);`'], js: [['Có biến màu và được dùng', `const r=getComputedStyle(document.documentElement);const a=r.getPropertyValue('--nen').trim(),b=r.getPropertyValue('--chu').trim();if(!a||!b)return 'Chưa có --nen hoặc --chu.';const c=getComputedStyle(document.body).backgroundColor;document.documentElement.style.setProperty('--nen','rgb(1, 2, 3)');const d=getComputedStyle(document.body).backgroundColor;document.documentElement.style.removeProperty('--nen');return d==='rgb(1, 2, 3)'||'body chưa dùng var(--nen).'`]] },
    { t: 'Nút sáng, tối', g: 'Thêm `<button id="doi">`. Bấm thì thêm hoặc bỏ lớp `toi` ở `body`, và lớp đó đổi hai biến màu.', h: ['`document.body.classList.toggle("toi")`', '`body.toi { --nen: #14213d; --chu: white; }`'], js: [['Bấm một lần đổi màu, bấm lần nữa trở lại', `const n=document.getElementById('doi');if(!n)return 'Chưa có nút id="doi".';const c=()=>getComputedStyle(document.body).backgroundColor,a=c();n.click();const b=c();n.click();return a!==b&&c()===a||'Màu nền chưa đổi qua lại.'`]] },
  ], { 'index.html': khung('Portfolio', `4|  <button id="doi">Đổi sáng tối</button>
1|  <h1>Trần Bảo Ngọc</h1>
1|  <p class="nghe">Em đang học làm trang web.</p>
2|  <div class="luoi">
2|    <figure><div class="anh"></div><figcaption>Trò chơi Scratch</figcaption></figure>
2|    <figure><div class="anh"></div><figcaption>Báo tường lớp 7B</figcaption></figure>
2|    <figure><div class="anh"></div><figcaption>Máy tính bỏ túi</figcaption></figure>
2|  </div>`), 'style.css': `3|:root { --nen: #fffaf0; --chu: #14213d; }
3|body { background: var(--nen); color: var(--chu); font-family: sans-serif; padding: 24px; }
4|body.toi { --nen: #14213d; --chu: #fffaf0; }
2|.luoi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
2|figure { margin: 0; }
2|.anh { height: 110px; border-radius: 12px; background: #13b3a4; }`, 'script.js': `4|document.getElementById("doi").addEventListener("click", () => {
4|  document.body.classList.toggle("toi");
4|});` }),
  V('web-dang-nhap', 2, 'Trang đăng nhập mô phỏng', 'Biểu mẫu biết kiểm tra ô trống và mật khẩu ngắn.', ['form', 'input', 'kiểm tra'], 'Vì sao trang web biết em quên nhập mật khẩu? Em tự làm một biểu mẫu mô phỏng. Trang này không gửi dữ liệu đi đâu, và em đừng gõ mật khẩu thật của mình.', [
    { t: 'Biểu mẫu', g: 'Tạo `<form>` có ô `id="ten"`, ô `id="mk"` kiểu `password` và một nút gửi.', h: ['`<input id="mk" type="password">` che chữ đang gõ.'], js: [['Đủ ô và nút', `const m=document.getElementById('mk');return !!document.querySelector('form #ten')&&!!m&&m.type==='password'&&!!document.querySelector('form button')||'Thiếu ô hoặc ô mật khẩu chưa đúng kiểu.'`]] },
    { t: 'Nhãn cho từng ô', g: 'Mỗi ô có một `<label for="…">`. Bấm vào nhãn thì con trỏ nhảy vào ô.', h: ['`for` của nhãn phải trùng `id` của ô.'], js: [['Nhãn gắn đúng ô', `return ['ten','mk'].every(i=>document.querySelector('label[for="'+i+'"]'))||'Thiếu label for="ten" hoặc for="mk".'`]] },
    { t: 'Báo khi để trống', g: 'Thêm `<p id="bao"></p>`. Bấm gửi khi còn ô trống thì hiện `Em chưa nhập đủ`. Trang không được tải lại.', h: ['`form.addEventListener("submit", (e) => { e.preventDefault(); … })`'], js: [['Để trống thì báo', `const f=document.querySelector('form');document.getElementById('ten').value='';document.getElementById('mk').value='';f.requestSubmit();return /chưa nhập đủ/i.test(document.getElementById('bao')?.textContent||'')||'Chưa thấy câu báo.'`]] },
    { t: 'Mật khẩu đủ dài', g: 'Mật khẩu dưới 8 kí tự thì hiện `Mật khẩu cần ít nhất 8 kí tự`. Đủ thì hiện `Xin chào ` và tên.', h: ['Độ dài chuỗi là `mk.value.length`.'], js: [['Mật khẩu ngắn', `const g=(a,b)=>{document.getElementById('ten').value=a;document.getElementById('mk').value=b;document.querySelector('form').requestSubmit();return document.getElementById('bao').textContent};return /ít nhất 8/.test(g('Lan','123'))||'Mật khẩu 3 kí tự mà chưa báo.'`], ['Hợp lệ thì chào', `document.getElementById('ten').value='Lan';document.getElementById('mk').value='matkhauthu';document.querySelector('form').requestSubmit();return /Xin chào\\s+Lan/i.test(document.getElementById('bao').textContent)||'Chưa chào đúng tên.'`]] },
  ], { 'index.html': khung('Đăng nhập', `1|  <form novalidate>
2|    <label for="ten">Tên đăng nhập</label>
1|    <input id="ten">
2|    <label for="mk">Mật khẩu</label>
1|    <input id="mk" type="password">
1|    <button>Vào lớp</button>
3|    <p id="bao"></p>
1|  </form>`), 'style.css': `1|body { font-family: sans-serif; background: #e7ecff; }
1|form { width: 300px; margin: 40px auto; background: white; padding: 24px; border-radius: 16px; }
1|input, button { display: block; width: 100%; box-sizing: border-box; padding: 10px; margin: 8px 0 14px; }`, 'script.js': `3|const form = document.querySelector("form");
3|const bao = document.getElementById("bao");
3|form.addEventListener("submit", (e) => {
3|  e.preventDefault();
3|  const ten = document.getElementById("ten").value;
3|  const mk = document.getElementById("mk").value;
3|  if (ten === "" || mk === "") {
3|    bao.textContent = "Em chưa nhập đủ";
4|  } else if (mk.length < 8) {
4|    bao.textContent = "Mật khẩu cần ít nhất 8 kí tự";
4|  } else {
4|    bao.textContent = "Xin chào " + ten;
3|  }
3|});` }),
  V('web-thoi-tiet', 2, 'Dự báo thời tiết', 'Chọn thành phố, hiện nhiệt độ từ dữ liệu mẫu.', ['object', 'select', 'change'], 'Ứng dụng thời tiết lấy số liệu rồi hiện cho em xem. Ở đây em dùng dữ liệu mẫu tự đặt, không phải thời tiết thật.', [
    { t: 'Chọn thành phố', g: 'Tạo `<select id="tp">` có ba lựa chọn với `value` là `hanoi`, `danang`, `hcm`.', h: ['`<option value="hanoi">Hà Nội</option>`'], js: [['Đủ ba thành phố', `const o=[...document.querySelectorAll('#tp option')].map(x=>x.value);return ['hanoi','danang','hcm'].every(k=>o.includes(k))||'Thiếu lựa chọn.'`]] },
    { t: 'Dữ liệu mẫu', g: 'Trong `script.js`, tạo `const duLieu = { … }`, mỗi thành phố có `do` và `troi`. In `duLieu.hanoi.do` ra console. Đặt Hà Nội 22 độ, Đà Nẵng 27, TP.HCM 33.', h: ['`hanoi: { do: 22, troi: "Nhiều mây" },`'], js: [['Có dữ liệu đúng', `return typeof duLieu==='object'&&duLieu.hanoi.do===22&&duLieu.danang.do===27&&duLieu.hcm.do===33||'Kiểm tra lại số độ.'`]] },
    { t: 'Hiện khi đổi thành phố', g: 'Thêm `<p id="kq"></p>`. Đổi thành phố thì hiện dạng `33 độ, Nắng`.', h: ['Nghe sự kiện `change` của ô chọn.', 'Lấy đúng mục: `duLieu[tp.value]`.'], js: [['Đổi sang TP.HCM và Đà Nẵng', `const s=document.getElementById('tp'),k=v=>{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));return document.getElementById('kq').textContent};return /33/.test(k('hcm'))&&/27/.test(k('danang'))||'Số độ chưa đổi theo thành phố.'`]] },
    { t: 'Lời khuyên và màu nền', g: 'Từ 30 độ trở lên thì hiện thêm `Nhớ uống nước` và `body` có lớp `nong`. Dưới 30 thì bỏ lớp đó.', h: ['`document.body.classList.toggle("nong", d.do >= 30)`'], js: [['Nóng thì nhắc, mát thì thôi', `const s=document.getElementById('tp'),k=v=>{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));return document.getElementById('kq').textContent};const a=/uống nước/i.test(k('hcm'))&&document.body.classList.contains('nong');const b=!/uống nước/i.test(k('hanoi'))&&!document.body.classList.contains('nong');return a&&b||'Kiểm tra điều kiện 30 độ.'`]] },
  ], { 'index.html': khung('Thời tiết', `1|  <h1>Hôm nay trời thế nào?</h1>
1|  <select id="tp">
1|    <option value="hanoi">Hà Nội</option>
1|    <option value="danang">Đà Nẵng</option>
1|    <option value="hcm">TP. Hồ Chí Minh</option>
1|  </select>
3|  <p id="kq"></p>`), 'style.css': `1|body { font-family: sans-serif; background: #d9ecff; padding: 30px; text-align: center; }
3|#kq { font-size: 28px; }
4|body.nong { background: #ffd9a8; }`, 'script.js': `2|const duLieu = {
2|  hanoi: { do: 22, troi: "Nhiều mây" },
2|  danang: { do: 27, troi: "Có gió" },
2|  hcm: { do: 33, troi: "Nắng" },
2|};
2|console.log(duLieu.hanoi.do);
3|const tp = document.getElementById("tp");
3|const kq = document.getElementById("kq");
3|function hien() {
3|  const d = duLieu[tp.value];
3|  kq.textContent = d.do + " độ, " + d.troi;
4|  document.body.classList.toggle("nong", d.do >= 30);
4|  if (d.do >= 30) kq.textContent += ". Nhớ uống nước!";
3|}
3|tp.addEventListener("change", hien);
3|hien();` }),
  V('web-cong-viec', 3, 'Quản lý công việc', 'Thêm việc, đánh dấu xong, đếm việc còn lại.', ['createElement', 'mảng', 'sự kiện'], 'Bài tập, trực nhật, tập văn nghệ... Hãy làm một danh sách việc cần làm biết đếm số việc còn lại.', [
    { t: 'Ô nhập và nút', g: 'Tạo ô `id="viec"`, nút `id="them"` và danh sách trống `<ul id="ds">`.', h: ['Danh sách để trống, JavaScript sẽ thêm vào sau.'], js: [['Đủ ba phần', `return ['viec','them','ds'].every(i=>document.getElementById(i))||'Thiếu viec, them hoặc ds.'`]] },
    { t: 'Thêm việc', g: 'Bấm nút thì thêm một `<li>` có chữ vừa gõ, rồi xoá trắng ô nhập. Ô trống thì không thêm.', h: ['`const li = document.createElement("li"); li.textContent = …; ds.append(li);`'], js: [['Thêm một việc, bỏ qua ô trống', `const v=document.getElementById('viec'),t=document.getElementById('them'),n=()=>document.querySelectorAll('#ds li').length,a=n();v.value='Học bài';t.click();const b=n();v.value='';t.click();return b===a+1&&n()===b&&v.value===''&&/Học bài/.test(document.getElementById('ds').textContent)||'Thêm chưa đúng, hoặc ô trống vẫn thêm.'`]] },
    { t: 'Đánh dấu đã xong', g: 'Bấm vào một việc thì thêm hoặc bỏ lớp `xong`. Lớp này gạch ngang chữ.', h: ['`li.addEventListener("click", () => li.classList.toggle("xong"))`', '`.xong { text-decoration: line-through; }`'], js: [['Bấm thì gạch, bấm lại thì bỏ', `const v=document.getElementById('viec');v.value='Trực nhật';document.getElementById('them').click();const l=[...document.querySelectorAll('#ds li')].pop();l.click();const a=getComputedStyle(l).textDecorationLine.includes('line-through');l.click();return a&&!l.classList.contains('xong')||'Chưa gạch ngang hoặc chưa bỏ được.'`]] },
    { t: 'Đếm việc còn lại', g: 'Thêm `<p>Còn <b id="con">0</b> việc</p>`. Số này luôn đúng khi thêm hoặc đánh dấu.', h: ['Viết hàm `dem()` rồi gọi sau mỗi lần thay đổi.', 'Đếm bằng `document.querySelectorAll("#ds li:not(.xong)").length`.'], js: [['Đếm đúng sau khi thêm và đánh dấu', `const c=()=>Number(document.getElementById('con').textContent),v=document.getElementById('viec'),t=document.getElementById('them'),a=c();v.value='A';t.click();v.value='B';t.click();if(c()!==a+2)return 'Thêm hai việc mà số không tăng hai.';[...document.querySelectorAll('#ds li')].pop().click();return c()===a+1||'Đánh dấu xong mà số không giảm.'`]] },
  ], { 'index.html': khung('Việc cần làm', `1|  <h1>Việc cần làm</h1>
1|  <input id="viec" placeholder="Em cần làm gì?">
1|  <button id="them">Thêm</button>
4|  <p>Còn <b id="con">0</b> việc</p>
1|  <ul id="ds"></ul>`), 'style.css': `1|body { font-family: sans-serif; background: #f3f0ff; padding: 24px; }
2|li { background: white; margin: 6px 0; padding: 10px; border-radius: 8px; cursor: pointer; }
3|.xong { text-decoration: line-through; opacity: .6; }`, 'script.js': `2|const viec = document.getElementById("viec");
2|const ds = document.getElementById("ds");
4|function dem() {
4|  document.getElementById("con").textContent = document.querySelectorAll("#ds li:not(.xong)").length;
4|}
2|document.getElementById("them").addEventListener("click", () => {
2|  if (viec.value.trim() === "") return;
2|  const li = document.createElement("li");
2|  li.textContent = viec.value;
3|  li.addEventListener("click", () => {
3|    li.classList.toggle("xong");
4|    dem();
3|  });
2|  ds.append(li);
2|  viec.value = "";
4|  dem();
2|});` }),
  V('web-trac-nghiem', 3, 'Trang trắc nghiệm', 'Câu hỏi lấy từ mảng, chấm điểm ngay.', ['mảng object', 'hàm', 'innerHTML'], 'Em soạn bộ câu hỏi về Tin học để đố cả lớp. Câu hỏi nằm trong mảng nên thêm câu rất dễ.', [
    { t: 'Bộ câu hỏi', g: 'Tạo mảng `const cau = […]` có ít nhất ba câu. Mỗi câu gồm `hoi`, `dap` (mảng ba đáp án) và `dung` (vị trí đáp án đúng).', h: ['`{ hoi: "RAM là gì?", dap: ["Bộ nhớ tạm", "Màn hình", "Loa"], dung: 0 }`'], js: [['Mảng đúng dạng', `return Array.isArray(cau)&&cau.length>=3&&cau.every(c=>c.hoi&&c.dap.length===3&&c.dung>=0&&c.dung<3)||'Có câu thiếu hoi, dap hoặc dung.'`]] },
    { t: 'Hiện một câu', g: 'Có `<h2 id="hoi">` và `<div id="dap">`. Viết hàm `hien()` hiện câu hiện tại và ba nút đáp án.', h: ['Biến `let i = 0;` nhớ đang ở câu nào.', 'Xoá nút cũ bằng `dap.innerHTML = "";` rồi thêm nút mới.'], js: [['Câu đầu và ba nút', `return document.getElementById('hoi')?.textContent.trim()===cau[0].hoi&&document.querySelectorAll('#dap button').length===3||'Chưa hiện câu đầu với ba nút.'`]] },
    { t: 'Chọn đáp án', g: 'Bấm một nút thì sang câu tiếp. Trả lời đúng thì cộng điểm.', h: ['Trong vòng lặp tạo nút, so vị trí nút với `cau[i].dung`.'], js: [['Bấm thì sang câu 2', `document.querySelectorAll('#dap button')[cau[0].dung].click();return document.getElementById('hoi').textContent.trim()===cau[1].hoi||'Chưa sang câu 2.'`]] },
    { t: 'Báo kết quả', g: 'Hết câu thì `#hoi` hiện dạng `Em đúng 2/3 câu` và không còn nút nào.', h: ['Đầu hàm hien: nếu `i === cau.length` thì hiện kết quả rồi `return`.'], js: [['Đúng hết trừ câu cuối', `for(let k=0;k<cau.length;k++){const b=document.querySelectorAll('#dap button');b[k===cau.length-1?(cau[k].dung+1)%3:cau[k].dung].click()}return document.getElementById('hoi').textContent.includes((cau.length-1)+'/'+cau.length)&&!document.querySelector('#dap button')||'Kết quả đang hiện: '+document.getElementById('hoi').textContent`]] },
  ], { 'index.html': khung('Đố vui Tin học', `2|  <h2 id="hoi"></h2>
2|  <div id="dap"></div>`), 'style.css': `2|body { font-family: sans-serif; background: #e9f7ef; padding: 30px; }
2|#dap button { display: block; width: 100%; margin: 8px 0; padding: 14px; border: 0; border-radius: 12px; background: white; font-size: 16px; }`, 'script.js': `1|const cau = [
1|  { hoi: "RAM là gì?", dap: ["Bộ nhớ tạm", "Màn hình", "Loa"], dung: 0 },
1|  { hoi: "Thiết bị nào để gõ chữ?", dap: ["Chuột", "Bàn phím", "Máy in"], dung: 1 },
1|  { hoi: "Đâu là trình duyệt web?", dap: ["Paint", "Word", "Firefox"], dung: 2 },
1|];
2|let i = 0;
3|let diem = 0;
2|const hoi = document.getElementById("hoi");
2|const dap = document.getElementById("dap");
2|function hien() {
2|  dap.innerHTML = "";
3-3|  if (i === cau.length) return;
4|  if (i === cau.length) {
4|    hoi.textContent = "Em đúng " + diem + "/" + cau.length + " câu";
4|    return;
4|  }
2|  hoi.textContent = cau[i].hoi;
2|  cau[i].dap.forEach((chu, k) => {
2|    const nut = document.createElement("button");
2|    nut.textContent = chu;
3|    nut.addEventListener("click", () => {
3|      if (k === cau[i].dung) diem = diem + 1;
3|      i = i + 1;
3|      hien();
3|    });
2|    dap.append(nut);
2|  });
2|}
2|hien();` }),
  V('web-giai-do', 3, 'Game giải đố lật thẻ', 'Lật hai thẻ giống nhau để ghép đôi.', ['grid', 'mảng', 'trạng thái'], 'Trò lật thẻ luyện trí nhớ. Bí quyết nằm ở việc nhớ thẻ vừa lật trước đó.', [
    { t: 'Tám thẻ úp', g: 'JavaScript tạo tám `<button class="the">` trong `<div id="ban">`, chữ trên thẻ là `?`. Mỗi thẻ có `dataset.chu`, bốn cặp chữ giống nhau.', h: ['`const chu = ["A","B","C","D","A","B","C","D"];`', '`the.dataset.chu = c; the.textContent = "?";`'], js: [['8 thẻ, 4 cặp, đều úp', `const t=[...document.querySelectorAll('#ban .the')],d={};t.forEach(x=>d[x.dataset.chu]=(d[x.dataset.chu]||0)+1);return t.length===8&&Object.values(d).every(n=>n===2)&&t.every(x=>x.textContent.trim()==='?')||'Cần 8 thẻ gồm 4 cặp, chữ hiện là ?.'`]] },
    { t: 'Lưới bốn cột', g: 'Xếp thẻ thành bốn cột bằng `grid`.', h: ['`grid-template-columns: repeat(4, 80px);`'], js: [['Bốn cột', `return getComputedStyle(document.getElementById('ban')).gridTemplateColumns.split(' ').length===4||'Chưa đủ bốn cột.'`]] },
    { t: 'Lật thẻ', g: 'Bấm một thẻ thì hiện chữ của nó.', h: ['`the.textContent = the.dataset.chu;`'], js: [['Bấm thì hiện chữ', `const t=document.querySelector('#ban .the');t.click();return t.textContent.trim()===t.dataset.chu||'Bấm mà chưa hiện chữ.'`]] },
    { t: 'Ghép đôi', g: 'Lật hai thẻ giống nhau thì cả hai có lớp `xong` và không bấm được nữa. Khác nhau thì úp lại sau nửa giây.', h: ['Biến `let truoc = null;` nhớ thẻ đang mở.', 'Úp lại bằng `setTimeout(() => { … }, 500)`.'], js: [['Hai thẻ giống nhau', `const t=[...document.querySelectorAll('#ban .the')],a=t[0],b=t.find(x=>x!==a&&x.dataset.chu===a.dataset.chu);a.click();b.click();return a.classList.contains('xong')&&b.classList.contains('xong')||'Cặp giống nhau chưa có lớp xong.'`], ['Hai thẻ khác nhau thì úp lại', `const t=[...document.querySelectorAll('#ban .the:not(.xong)')],a=t[0],b=t.find(x=>x.dataset.chu!==a.dataset.chu);a.click();b.click();await new Promise(r=>setTimeout(r,900));return a.textContent.trim()==='?'&&b.textContent.trim()==='?'||'Hai thẻ khác nhau chưa úp lại.'`]] },
  ], { 'index.html': khung('Lật thẻ', `1|  <h1>Lật thẻ</h1>
1|  <div id="ban"></div>`), 'style.css': `1|body { font-family: sans-serif; background: #fff0f4; padding: 24px; }
2|#ban { display: grid; grid-template-columns: repeat(4, 80px); gap: 10px; }
2|.the { height: 80px; font-size: 28px; border: 0; border-radius: 12px; background: white; }
4|.xong { background: #b9ecd2; }`, 'script.js': `1|const chu = ["A", "B", "C", "D", "A", "B", "C", "D"];
1|chu.sort(() => Math.random() - 0.5);
1|const ban = document.getElementById("ban");
4|let truoc = null;
1|chu.forEach((c) => {
1|  const the = document.createElement("button");
1|  the.className = "the";
1|  the.dataset.chu = c;
1|  the.textContent = "?";
3|  the.addEventListener("click", () => {
4|    if (the === truoc || the.classList.contains("xong")) return;
3|    the.textContent = the.dataset.chu;
4|    if (truoc === null) {
4|      truoc = the;
4|      return;
4|    }
4|    const kia = truoc;
4|    truoc = null;
4|    if (kia.dataset.chu === the.dataset.chu) {
4|      kia.classList.add("xong");
4|      the.classList.add("xong");
4|    } else {
4|      setTimeout(() => {
4|        kia.textContent = "?";
4|        the.textContent = "?";
4|      }, 500);
4|    }
3|  });
1|  ban.append(the);
1|});` }),
  V('web-chi-tieu', 3, 'Quản lý chi tiêu', 'Bảng thu chi, tổng và biểu đồ cột tự vẽ.', ['table', 'reduce', 'biểu đồ'], 'Một bảng chi tiêu có biểu đồ giúp em thấy ngay mình tiêu nhiều nhất vào việc gì.', [
    { t: 'Bảng chi tiêu', g: 'Tạo mảng `khoan` có ít nhất ba khoản gồm `ten` và `tien`. JavaScript in từng khoản thành một hàng trong `<tbody id="bang">`.', h: ['Mỗi hàng: `<tr><td>Ăn sáng</td><td>20000</td></tr>`.'], js: [['Số hàng bằng số khoản', `return khoan.length>=3&&document.querySelectorAll('#bang tr').length===khoan.length||'Bảng chưa đủ hàng.'`]] },
    { t: 'Tổng tiền', g: 'Hiện tổng tiền trong `<b id="tong">`.', h: ['Cộng dồn bằng vòng lặp hoặc `reduce`.'], js: [['Tổng đúng', `return Number(document.getElementById('tong')?.textContent.replace(/\\D/g,''))===khoan.reduce((a,k)=>a+k.tien,0)||'Tổng chưa đúng.'`]] },
    { t: 'Thêm khoản mới', g: 'Có ô `id="ten"`, ô `id="tien"` và nút `id="them"`. Bấm thì thêm khoản mới, bảng và tổng cập nhật.', h: ['Gom phần vẽ bảng vào hàm `ve()`, xoá bảng cũ rồi vẽ lại.', 'Đổi chữ sang số bằng `Number(…)`.'], js: [['Thêm khoản 15000', `const t=()=>Number(document.getElementById('tong').textContent.replace(/\\D/g,'')),a=t(),n=document.querySelectorAll('#bang tr').length;document.getElementById('ten').value='Bút';document.getElementById('tien').value='15000';document.getElementById('them').click();return t()===a+15000&&document.querySelectorAll('#bang tr').length===n+1||'Bảng hoặc tổng chưa cập nhật.'`]] },
    { t: 'Biểu đồ cột', g: 'Trong `<div id="bieu-do">`, mỗi khoản là một `<div class="cot">` có chiều cao theo số tiền. Khoản lớn nhất cao nhất.', h: ['Tìm số lớn nhất trước, rồi chiều cao = tiền / lớn nhất × 120.', '`cot.style.height = k.tien / lon * 120 + "px";`'], js: [['Cột cao đúng thứ tự', `const c=[...document.querySelectorAll('#bieu-do .cot')].map(e=>e.offsetHeight);if(c.length!==khoan.length)return 'Số cột chưa bằng số khoản.';const m=Math.max(...khoan.map(k=>k.tien));return khoan.every((k,i)=>Math.abs(c[i]/Math.max(...c)-k.tien/m)<0.05)||'Chiều cao cột chưa đúng tỉ lệ.'`]] },
  ], { 'index.html': khung('Chi tiêu', `1|  <h1>Chi tiêu tuần này</h1>
3|  <input id="ten" placeholder="Mua gì?"> <input id="tien" type="number" placeholder="Bao nhiêu?"> <button id="them">Thêm</button>
1|  <table><tbody id="bang"></tbody></table>
2|  <p>Tổng: <b id="tong"></b> đồng</p>
4|  <div id="bieu-do"></div>`), 'style.css': `1|body { font-family: sans-serif; padding: 24px; background: #f4fbf9; }
1|td { border-bottom: 1px solid #ccc; padding: 6px 18px; }
4|#bieu-do { display: flex; align-items: flex-end; gap: 10px; height: 130px; }
4|.cot { width: 40px; background: #13b3a4; border-radius: 6px 6px 0 0; }`, 'script.js': `1|const khoan = [
1|  { ten: "Ăn sáng", tien: 60000 },
1|  { ten: "Truyện", tien: 35000 },
1|  { ten: "Gửi xe", tien: 10000 },
1|];
1|function ve() {
1|  document.getElementById("bang").innerHTML = "";
1|  khoan.forEach((k) => {
1|    const tr = document.createElement("tr");
1|    const a = document.createElement("td"), b = document.createElement("td");
1|    a.textContent = k.ten;
1|    b.textContent = k.tien;
1|    tr.append(a, b);
1|    document.getElementById("bang").append(tr);
1|  });
2|  document.getElementById("tong").textContent = khoan.reduce((t, k) => t + k.tien, 0);
4|  const lon = Math.max(...khoan.map((k) => k.tien));
4|  document.getElementById("bieu-do").innerHTML = "";
4|  khoan.forEach((k) => {
4|    const cot = document.createElement("div");
4|    cot.className = "cot";
4|    cot.style.height = (k.tien / lon) * 120 + "px";
4|    document.getElementById("bieu-do").append(cot);
4|  });
1|}
1|ve();
3|document.getElementById("them").addEventListener("click", () => {
3|  khoan.push({ ten: document.getElementById("ten").value, tien: Number(document.getElementById("tien").value) });
3|  ve();
3|});` }),
  V('web-cua-hang', 4, 'Cửa hàng trực tuyến mô phỏng', 'Tìm hàng, giỏ hàng, tính tiền và mã giảm giá.', ['trạng thái', 'filter', 'nhiều hàm'], 'Đây là dự án lớn nhất của phần web: một cửa hàng mô phỏng có tìm kiếm và giỏ hàng. Không có thanh toán thật.', [
    { t: 'Kệ hàng', g: 'Mảng `hang` có ít nhất bốn món gồm `ten`, `gia`. Hàm `veHang(ds)` in mỗi món thành `<div class="sp">` có tên, giá và nút trong `<div id="ke">`.', h: ['Hàm nhận danh sách để sau này dùng lại khi tìm kiếm.'], js: [['Đủ món trên kệ', `return hang.length>=4&&document.querySelectorAll('#ke .sp button').length===hang.length||'Kệ chưa đủ món hoặc thiếu nút.'`]] },
    { t: 'Tìm hàng', g: 'Ô `id="tim"`: gõ tới đâu, kệ chỉ còn món có tên chứa chữ đó, không phân biệt hoa thường.', h: ['Nghe sự kiện `input`.', '`hang.filter((h) => h.ten.toLowerCase().includes(chu))`'], js: [['Gõ tên món đầu', `const t=document.getElementById('tim'),w=hang[0].ten;t.value=w.toUpperCase();t.dispatchEvent(new Event('input',{bubbles:true}));const n=document.querySelectorAll('#ke .sp').length,dung=hang.filter(h=>h.ten.toLowerCase().includes(w.toLowerCase())).length;t.value='';t.dispatchEvent(new Event('input',{bubbles:true}));return n===dung&&document.querySelectorAll('#ke .sp').length===hang.length||'Kết quả tìm chưa đúng.'`]] },
    { t: 'Giỏ hàng', g: 'Bấm nút của món thì thêm vào giỏ. `<ul id="gio">` hiện từng món dạng `Bút × 2`, `<b id="tong">` hiện tổng.', h: ['Giỏ là object đếm số lượng: `gio[ten] = (gio[ten] || 0) + 1`.'], js: [['Mua món 1 hai lần, món 2 một lần', `const b=()=>document.querySelectorAll('#ke .sp button');b()[0].click();b()[0].click();b()[1].click();const g=document.getElementById('gio').textContent;return g.includes(hang[0].ten+' × 2')&&Number(document.getElementById('tong').textContent.replace(/\\D/g,''))===hang[0].gia*2+hang[1].gia||'Giỏ đang là: '+g`]] },
    { t: 'Mã giảm giá', g: 'Ô `id="ma"` và nút `id="ap"`. Mã `HOCSINH` giảm 10% tổng tiền. Mã khác thì `<p id="bao">` hiện `Mã không đúng`.', h: ['Giữ một biến `giam` bằng 0 hoặc 0.1, tính lại tổng mỗi khi vẽ giỏ.'], js: [['Mã sai rồi mã đúng', `const t=()=>Number(document.getElementById('tong').textContent.replace(/\\D/g,'')),m=document.getElementById('ma'),a=document.getElementById('ap');document.querySelector('#ke .sp button').click();const x=t();m.value='SAI';a.click();if(!/không đúng/i.test(document.getElementById('bao').textContent)||t()!==x)return 'Mã sai mà chưa báo, hoặc tổng bị đổi.';m.value='HOCSINH';a.click();return Math.abs(t()-x*0.9)<1||'Tổng sau giảm là '+t()+'.'`]] },
  ], { 'index.html': khung('Cửa hàng mô phỏng', `1|  <h1>Cửa hàng Bút Mực</h1>
2|  <input id="tim" placeholder="Tìm món hàng">
1|  <div id="ke"></div>
3|  <h2>Giỏ hàng</h2>
3|  <ul id="gio"></ul>
4|  <input id="ma" placeholder="Mã giảm giá"> <button id="ap">Áp dụng</button>
4|  <p id="bao"></p>
3|  <p>Tổng: <b id="tong">0</b> đồng</p>`), 'style.css': `1|body { font-family: sans-serif; background: #f6f7fb; padding: 24px; }
1|#ke { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin: 14px 0; }
1|.sp { background: white; padding: 14px; border-radius: 12px; }`, 'script.js': `1|const hang = [
1|  { ten: "Bút chì", gia: 5000 },
1|  { ten: "Vở ô li", gia: 12000 },
1|  { ten: "Thước kẻ", gia: 8000 },
1|  { ten: "Hộp màu", gia: 45000 },
1|];
3|const gio = {};
4|let giam = 0;
1|function veHang(ds) {
1|  const ke = document.getElementById("ke");
1|  ke.innerHTML = "";
1|  ds.forEach((h) => {
1|    const sp = document.createElement("div");
1|    sp.className = "sp";
1|    sp.innerHTML = "<b>" + h.ten + "</b> " + h.gia + " đồng <button>Mua</button>";
3|    sp.querySelector("button").addEventListener("click", () => {
3|      gio[h.ten] = (gio[h.ten] || 0) + 1;
3|      veGio();
3|    });
1|    ke.append(sp);
1|  });
1|}
3|function veGio() {
3|  let tong = 0;
3|  const o = document.getElementById("gio");
3|  o.innerHTML = "";
3|  hang.forEach((h) => {
3|    if (!gio[h.ten]) return;
3|    tong = tong + h.gia * gio[h.ten];
3|    const li = document.createElement("li");
3|    li.textContent = h.ten + " × " + gio[h.ten];
3|    o.append(li);
3|  });
3-3|  document.getElementById("tong").textContent = tong;
4|  document.getElementById("tong").textContent = Math.round(tong * (1 - giam));
3|}
1|veHang(hang);
2|document.getElementById("tim").addEventListener("input", (e) => {
2|  const chu = e.target.value.toLowerCase();
2|  veHang(hang.filter((h) => h.ten.toLowerCase().includes(chu)));
2|});
4|document.getElementById("ap").addEventListener("click", () => {
4|  const dung = document.getElementById("ma").value === "HOCSINH";
4|  giam = dung ? 0.1 : 0;
4|  document.getElementById("bao").textContent = dung ? "Đã giảm 10%" : "Mã không đúng";
4|  veGio();
4|});` }),
];

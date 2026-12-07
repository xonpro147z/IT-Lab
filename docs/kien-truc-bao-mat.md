# IT Island – Rà soát bảo mật & thiết kế dữ liệu nhiều trường (Giai đoạn 0)

Ngày: 07/12/2026 · Phạm vi: `teachers.js`, `accounts.js`, `cloud.js`, `google.js`, `lan.js`, `peer.js`, `ic3main.js`, `preload.js` (bản 1.49.3)
Trạng thái: **chỉ phân tích & thiết kế – chưa sửa code, chưa đổi luật Firebase.**

---

## 1. Luồng dữ liệu hiện tại

| Dữ liệu | Lưu ở máy | LAN (máy GV, HTTP cổng riêng) | Firebase RTDB |
|---|---|---|---|
| Tài khoản GV | `teacher.json` (cache mã băm) | – | `tch/{u}` (tên, vai trò, email), `tpw/{u}` (mã băm mật khẩu, không ai đọc), `tses/{uid}` (phiên) |
| Tài khoản HS | `accounts.json` (có **mật khẩu thô** `pw`) | `POST /api/login` | `acc/{u}` = `{h: sha256(u:pw), n, c, s, o}` |
| Tiến độ HS | localStorage | – | `prof/{u}` (ghi khi biết `h`), `gprof/{uid}` (HS Google cũ) |
| Đề / bài giảng | `sets.json` (đề **kèm đáp án**) | `GET /api/sets` | `sets/{id}` = chuỗi JSON cả đề + đáp án, `smedia/{f}` |
| Kết quả | `results.json` (máy GV) | `POST /api/result` | **không có** – HS ở nhà làm bài thì máy GV không nhận được |
| Đấu trường | – | `/api/arena/*` | `arena/{code}` |
| Đảo nhiều người | – | `/api/world` | `world/{room}` |

Đăng nhập Firebase của mọi máy đều là **tài khoản ẩn danh** (`accounts:signUp`). Từ 1.49.0 khoá Firebase được kèm sẵn trong bộ cài
→ **bất kỳ ai tải app (hoặc đọc mã nguồn công khai) đều có `auth != null`.** Mọi luật dạng `'.read': 'auth != null'` nghĩa thực tế là **công khai**.

## 2. Lỗ hổng đã xác nhận (đọc trực tiếp từ mã)

| # | Mức | Vấn đề | Cách khai thác thực tế | Nguyên nhân gốc |
|---|---|---|---|---|
| A1 | **Nghiêm trọng** | `acc/{u}` đọc được bởi mọi người, chứa `h = sha256('thl-acc:'+u+':'+pw)` | Biết tên đăng nhập → lấy `h` → dò mật khẩu 6 số (1 triệu khả năng) trong < 1 giây. Hoặc dùng thẳng `h` để đăng nhập vì app so `h` ở **phía máy khách** | Xác thực HS làm ở client, mã băm công khai, không muối, không giãn khoá |
| A2 | **Nghiêm trọng** | `prof/{u}` cho ghi khi `k === acc/{u}/h` – mà `h` công khai | Ai cũng ghi đè / xoá tiến độ, đồ, điểm XP của bất kỳ HS nào | Bí mật dùng để ghi lại là dữ liệu đọc được |
| A3 | Cao | `acc/{u}` ghi được nếu nút chưa tồn tại | Tạo tài khoản HS giả tên bất kỳ; chiếm trước tên đăng nhập | Không ràng buộc người tạo là GV |
| A4 | Cao | `acc/{u}/o` = uid ẩn danh của máy GV | GV cài lại máy / đổi máy → **không sửa được tài khoản HS của chính mình** | Quyền gắn với máy, không gắn với danh tính GV |
| A5 | Cao | `sets` đọc công khai, chứa **đáp án** | Lấy toàn bộ đề kiểm tra + đáp án của mọi GV, mọi trường | Không tách đề công khai / đề được giao / đáp án |
| A6 | Cao | `sets/{id}` ghi được bởi **mọi GV** | GV A sửa / xoá đề của GV B | Không kiểm tra chủ sở hữu (`by`) trong luật |
| A7 | Cao | `cloudSets()` tải **toàn bộ** `sets` rồi lọc ở máy HS | Lộ dữ liệu (A5) + tốn băng thông Spark (10 GB/tháng) khi trường đông | Không có chỉ mục theo lớp |
| A8 | Cao | LAN: `POST /api/result` không xác thực | Bất kỳ máy trong mạng gửi điểm giả mang tên HS khác | Tin client hoàn toàn |
| A9 | TB | LAN: `GET /api/sets` trả đề kèm đáp án | HS mở trình duyệt xem đáp án trước khi làm | Cùng A5 |
| A10 | TB | `tch` đọc công khai (tên, **email** GV, vai trò) | Thu thập email GV | Node cha mở đọc |
| A11 | TB | Phân quyền GV theo **tên lớp** (`cls: ['7A']`), không có trường | 2 trường cùng có "7A" → GV trường này thấy HS trường kia; đổi tên lớp là mất quyền | Không có `schoolId`/`classId` |
| A12 | TB | Mật khẩu mặc định = `123456` hoặc ngày sinh | Dễ đoán (ngày sinh lớp học ai cũng biết) | Chính sách mật khẩu |
| A13 | TB | `accounts.json` lưu **mật khẩu thô** trên máy GV | Ai mở máy GV xem được mật khẩu cả trường | Để GV in phiếu mật khẩu |
| A14 | TB | `BOOT`: khi `tch` trống, **ai cũng tự thành admin** | Nếu dữ liệu `tch` bị xoá → người lạ chiếm quyền admin | Cơ chế khởi tạo không khoá |
| A15 | Thấp | Đăng nhập GV: thử mật khẩu không giới hạn qua ghi `tses` | Dò mật khẩu GV yếu | Không chống dò (Spark không có Functions) |
| A16 | Thấp | Cache máy HS (`sets-cache`, `cloud-sets.json`, `media-cache`, `accounts`-cache) dùng chung cho mọi tài khoản trên máy | Đổi tài khoản vẫn thấy đề / cache của người trước | Không phân vùng theo UID |
| A17 | Thấp | `world`, `arena/down` đọc công khai | Xem ai đang online, tên + lớp HS | Chấp nhận được với game, nhưng nên giới hạn theo trường |

**Hợp nhất đề (`ic3:sets`)**: LAN → Firebase → đọc thẳng `sets.json` của bản GV trên cùng máy → đề của chính máy. Trùng `id` thì bản đến trước thắng ⇒ **bản Firebase cũ có thể che bản LAN mới hơn** (không so `updated`). Cần so phiên bản.

## 3. Ràng buộc quyết định thiết kế

1. **Firebase Spark không có Cloud Functions** → không có máy chủ chấm điểm, không tạo được tài khoản Firebase thật cho HS bằng quyền admin, không đổi mật khẩu người khác. Mọi kiểm soát phải nằm trong **Security Rules**.
2. Hệ quả cho yêu cầu "không tin điểm từ client": **chỉ luật Firebase thì không thể chấm lại điểm.** Phương án 0 đồng: một **Cloudflare Worker** (miễn phí 100.000 lượt/ngày) giữ đáp án và chấm bài kiểm tra chính thức (giai đoạn 4). Trước đó, điểm được đánh dấu `verified: false`.
3. Danh tính HS: không có email → dùng **mô hình phiên giống GV hiện tại** (`tses`): HS đăng nhập ẩn danh, ghi `sses/{uid} = {sid, u, k}`; luật chỉ chấp nhận khi `k` khớp `spw/{sid}/{u}` (nút **không ai đọc được**). Từ đó `auth.uid` ↔ HS được luật xác minh, không cần Admin SDK.
4. Không đổi giao diện / game. Bản cũ ngoài lớp vẫn phải chạy trong thời gian chuyển đổi.

## 4. Lược đồ mới (RTDB, mọi thứ nằm dưới trường)

```
schools/{sid}            { name, createdAt }                      sid = mã ngẫu nhiên 10 ký tự
  members/{sid}/{uid}   (KHÔNG dùng – danh tính qua tses/sses)
tch/{sid}/{u}           { n, r: admin|teacher, g?, at }           hồ sơ GV
tpw/{sid}/{u}           sha256 khoá đăng nhập GV                   không ai đọc
tses/{uid}              { sid, u, k, t }                          phiên GV (luật xác minh)
sacc/{sid}/{u}          { n, dob?, at, by }                       hồ sơ HS (không có mã băm)
spw/{sid}/{u}           sha256 khoá đăng nhập HS                   không ai đọc
sses/{uid}              { sid, u, k, t }                          phiên HS (luật xác minh)
classes/{sid}/{cid}     { name, grade, year, at }                 cid ngẫu nhiên – đổi tên lớp không mất quyền
classTeachers/{sid}/{cid}/{u}  true                               nhiều GV / lớp
classMembers/{sid}/{cid}/{u}   true                               HS ở nhiều lớp
teacherClasses/{sid}/{u}/{cid} true                               chỉ mục ngược (luật đọc nhanh)
studentClasses/{sid}/{u}/{cid} true
banks/{sid}/{bid}       { owner:u, title, subject, vis: private|school|public, ver, at }
bankBody/{sid}/{bid}/{ver}     chuỗi JSON câu hỏi KHÔNG có đáp án
bankKey/{sid}/{bid}/{ver}      chuỗi JSON đáp án                  chỉ chủ đề + GV được chia sẻ
pubBanks/{bid}          { sid, title, subject, ver }              kho công khai (chỉ mục, không đáp án)
assign/{sid}/{aid}      { bid, ver, cid, by:u, mode: practice|exam, open, close, at }
assignByClass/{sid}/{cid}/{aid} true                              HS chỉ đọc nhánh lớp mình
sub/{sid}/{aid}/{u}/{sub}  { ans, score, total, dur, at, client, verified:false }   mỗi HS chỉ ghi của mình, không sửa / xoá
prog/{sid}/{u}          tiến độ đảo (thay prof)
smedia/{sid}/{f}        ảnh của đề
arena/{code}, world/{room}  giữ nguyên, thêm sid để lọc
```

## 5. Ma trận quyền (R = đọc, W = ghi, — = không)

| Nút | Admin trường | GV (lớp mình) | GV khác cùng trường | HS (lớp mình) | HS khác / người ngoài |
|---|---|---|---|---|---|
| `tch/{sid}` | R W | R (chỉ tên) | R (chỉ tên) | — | — |
| `tpw`, `spw` | W | W (`spw` của HS lớp mình) | — | — | — |
| `sacc/{sid}/{u}` | R W | R W (HS lớp mình) | — | R (chính mình) | — |
| `classes`, `classTeachers`, `classMembers` | R W | R; W `classMembers` lớp mình | R tên lớp | R lớp mình | — |
| `banks` + `bankBody` | R W | R W bộ đề của mình; R `school`/`public` | R nếu `vis ≠ private` | — (chỉ qua bài giao) | — |
| `bankKey` | R | R W của mình | — | — | — |
| `assign/{sid}/{aid}` | R W | R W bài do mình giao, lớp mình | — | R nếu thuộc lớp `cid` | — |
| `bankBody` qua bài giao | – | – | – | R phiên bản `ver` của bài giao lớp mình (kiểm tra bằng chỉ mục `assignByClass`) | — |
| `sub/{sid}/{aid}/{u}` | R W (xoá) | R W (xoá, sửa nhận xét) – bài của lớp mình | — | **tạo mới** của chính mình, R của mình, không sửa/xoá | — |
| `prog/{sid}/{u}` | R | R (HS lớp mình) | — | R W chính mình | — |

Mặc định **từ chối** ở gốc; không mở `.read` ở nút cha có con riêng tư.
Trên RTDB luật không lọc được danh sách ⇒ HS đọc `assignByClass/{sid}/{cid}` của từng lớp mình (biết `cid` từ `studentClasses/{sid}/{u}`), không bao giờ đọc cả `assign/{sid}`.

## 6. Kết quả, outbox, chống trùng

- Máy HS ghi bài nộp vào **outbox theo UID** (`userData/ic3/outbox/{sid}_{u}.json`), gửi lần lượt: LAN (nếu GV trong mạng) **và** Firebase `sub/...`.
- Khoá `{sub}` = mã ngẫu nhiên tạo lúc nộp ⇒ gửi lại nhiều lần vẫn là một bản ghi (luật `!data.exists()`); GV hợp nhất LAN + mạng theo khoá này.
- `verified:false` cho tới khi có Worker chấm (GĐ4). Báo cáo của GV tách cột "Điểm máy HS" và "Điểm đã xác minh".
- LAN `/api/result`: yêu cầu kèm phiên HS (`u` + mã khoá phiên do máy GV cấp lúc `/api/login`), từ chối bản không có.

## 7. Danh sách file cần sửa

| File | Thay đổi |
|---|---|
| `cloud.js` | `RULES` mới (deny-by-default), giữ `world/arena`; `Fb` thêm `query` theo khoá |
| `teachers.js` | `tch/tpw/tses` có `sid`; bỏ `BOOT` mở (khởi tạo bằng **mã khởi tạo một lần** nằm trong mã kết nối của trường); `publish` → `banks/assign` |
| `accounts.js` | Bỏ `acc/prof`; `sacc/spw/sses`; mật khẩu ngẫu nhiên 6 ký tự chữ+số; không lưu mật khẩu thô (chỉ hiện một lần + in phiếu) |
| `ic3main.js` | `scope()` theo `classId`; `ic3:sets` đọc qua `assignByClass`; outbox; dọn cache khi đổi tài khoản |
| `lan.js` | `/api/login` cấp khoá phiên; `/api/result` kiểm tra phiên; `/api/sets` không trả đáp án cho bài kiểm tra |
| `src/ic3/teacher*.js` | Màn hình Lớp (tạo lớp, gán GV, thêm HS vào lớp) dùng `classId`; nút "Giao bài" |
| `src/ic3/ic3.js` | Đọc bài được giao; nộp qua outbox |
| `tools/migrate/` (mới) | Xuất sao lưu, chuyển dữ liệu, khôi phục |
| `test/rules/` (mới) | Bộ test Firebase Emulator |

## 8. Chuyển đổi có sao lưu & rollback

1. **Sao lưu**: nút "Sao lưu Firebase" (admin) tải toàn bộ cây hiện tại về `backup-YYYYMMDD.json` trên máy admin (dùng luật cũ, trước khi đổi). Firebase Console cũng có *Export JSON* – làm cả hai.
2. **Ghi song song** (bản 1.50): app mới ghi cả nhánh mới lẫn nhánh cũ; luật mới **thêm** nhánh mới, nhánh cũ vẫn mở như cũ ⇒ app cũ chạy bình thường.
3. **Chuyển dữ liệu** (admin bấm một lần): `acc → sacc + spw` (mật khẩu không khôi phục được từ mã băm ⇒ dùng mã băm cũ làm khoá tạm, HS đổi mật khẩu ở lần đăng nhập đầu), `prof → prog`, lớp theo tên → `classes` có `cid`, `sets` đã xuất bản → `banks` + `assign` cho lớp tương ứng.
4. **Khoá nhánh cũ** (bản 1.51, khi máy HS đã tự cập nhật): luật cũ `acc/prof/sets` chuyển sang chỉ-đọc rồi xoá.
5. **Rollback**: mỗi bước có tệp luật trước đó (`rules/v1.49.json`) – dán lại luật cũ + nhập lại `backup-*.json` qua Firebase Console (*Import JSON*). Bước 2–3 không xoá dữ liệu cũ nên rollback chỉ cần dán luật cũ.

## 9. Chia giai đoạn (mỗi gạch = 1 commit nhỏ)

**GĐ1 – Bảo mật tài khoản & lớp** (ưu tiên, sửa A1–A4, A10–A14, A16)
- Luật `schools/tch/tpw/tses` theo `sid` + mã khởi tạo; test emulator.
- `sacc/spw/sses` + đăng nhập HS mới; test.
- `classes/classTeachers/classMembers` + `scope()` theo `cid`; test.
- Phân vùng cache/outbox theo UID, dọn khi đăng xuất; test.
- Công cụ sao lưu + chuyển `acc/prof/tch`.

**GĐ2 – Ngân hàng câu hỏi & giao bài** (A5–A7, A9): `banks/bankBody/bankKey/assign/assignByClass`, kho công khai không đáp án, sao chép đề.

**GĐ3 – Kết quả online + outbox** (A8): `sub/...`, outbox, chống trùng, LAN có phiên.

**GĐ4 – Chấm điểm xác minh** (tuỳ chọn, 0 đồng): Cloudflare Worker giữ `bankKey`, chấm bài `exam`, ghi `verified:true` bằng khoá dịch vụ **nằm trên Worker, không nằm trong app**.

**GĐ5 – Đánh giá Supabase / Cloudflare D1** – chỉ báo cáo so sánh, không chuyển.

## 10. Kiểm thử

Bộ test `@firebase/rules-unit-testing` + Database Emulator: 2 trường × 2 GV × 2 lớp × 3 HS + 1 người lạ; mỗi nút thử đọc / ghi / sửa / xoá / truy cập trực tiếp theo ID / đổi phiên. Chạy bằng `npm run test:rules`.

> Môi trường làm việc của Claude **không tải được** Firebase Emulator (máy chủ `storage.googleapis.com` bị chặn), nên bộ test phải chạy trên máy Mac của thầy (cần Java 11+) hoặc GitHub Actions (miễn phí, có sẵn Java). Đề xuất: **GitHub Actions** – mỗi lần đẩy code tự chạy test, kết quả hiện ở tab Actions.

## 11. Cần thầy quyết định trước khi làm GĐ1

1. Chạy test ở đâu: GitHub Actions (đề xuất) hay máy Mac?
2. Mật khẩu HS: chuyển sang **mật khẩu ngẫu nhiên 6 ký tự** in phiếu cho từng em (đề xuất) – HS hiện tại phải đổi ở lần đăng nhập đầu.
3. Đồng ý lịch: 1.50 ghi song song (app cũ vẫn chạy) → 1.51 khoá nhánh cũ sau khi các máy đã cập nhật.

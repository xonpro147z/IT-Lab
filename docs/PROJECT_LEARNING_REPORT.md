# Học bằng dự án (2.25.0)
## Cách làm việc
- `src/duan/phien.js`: tiến độ `thl.duan`, bản nháp IndexedDB `thl-nhap` (bản mới nhất và bản ngay trước), khung Byte, hộp thoại. Dùng chung cho mọi môn.
- Lập trình: `src/duan/kho-{py,cpp,web}.js`, mã ghi dạng `từ-đến|dòng mã`, chấm bằng chạy chương trình của em với dữ liệu vào.
- Office: `src/office/exercises-duan.js`. Mỗi luật vừa chấm vừa dựng được sản phẩm mẫu, nên mẫu và cách chấm không lệch nhau.
- Scratch: `src/scratch/du-an.js` viết bằng chữ gọn, `khoi.js` dựng thành dự án thật và vẽ hình khối gợi ý. Chấm hai lớp: khối mới của bước phải có, rồi chạy thật trong Scratch và quan sát nhân vật, biến, lời nói. Bản mẫu và ảnh gợi ý cùng một nguồn.
- Hình nhân vật Scratch, robot, sáu đảo mới: Blender, `tools/blender-isle/scratch_sprites.py` và `home_scene.py`.

## Kiểm thử đã chạy thật (Linux, Chrome)
| Phần | Cách chạy | Kết quả |
|---|---|---|
| Python | `node --test test/unit/du-an.test.js` (Pyodide) | 48/48 bước |
| C++ | `node tools/duan/thu_cpp.mjs` (g++) | 40/40 |
| Web | `python3 tools/duan/thu_web.py` | 48/48 |
| Office | `python3 tools/duan/thu_office.py` | 158/158 |
| Scratch | `python3 tools/duan/thu_scratch.py http://127.0.0.1:8123` | 139/139 |
| Robot | `node --test test/unit/vet.test.js` | 20/20 màn, đủ 3 sao |

"Đạt" nghĩa là mã mẫu của bước được chấm đúng và mã của bước trước bị chấm chưa đạt.

## NOT TESTED
Windows, macOS, máy trường 2 GB RAM, iPad, 48 máy cùng lúc, số khung hình (máy thử không có GPU), học sinh thật.

## Giới hạn
- Scratch: em ghép cách khác hẳn mẫu mà thiếu khối đang luyện thì bước đó chưa được tính, dù trò chơi chạy đúng.
- C++ không giới hạn bộ nhớ riêng ngoài mức của WebAssembly.
- Trợ lý ảo trong dự án là kịch bản có sẵn, không gọi AI nào.

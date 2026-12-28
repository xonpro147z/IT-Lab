# Kiểm thử 2.23.0 (28/12/2026)
1. **Kiểm thử mã:** 404 đạt, 0 lỗi. Đủ 371 bài cũ, thêm 33.
2. **Mô phỏng 48 máy:** xin nội dung và nộp nhật ký đạt; lớp học trực tiếp với 6 lần tắt nóng không mất bài. Đấu trường: chạy lại 3 trong 14 chế độ (duel1v1, summit, safe), đều 0 mất, 0 lệch. 11 chế độ còn lại **không chạy lại**; mã đấu trường không đổi từ 2.22.
3. **Ứng dụng thật:** một máy thầy cô và một máy học sinh (Electron, Linux) nối qua LAN, chạy trọn luồng ở 1024×768, 1366×768, 1920×1080: duyệt 12 câu, nhập JSON tốt và hỏng, hoàn tác, giải mã đề, chọn sai rồi chọn lại, câu phủ định, câu chọn hai, bài kiểm tra không có trợ giúp, nhận bài học, làm đủ sáu bước, bảy môi trường, báo cáo, Excel, PDF.
4. **Phòng máy thật, học sinh thật: NOT TESTED.** Windows, macOS, máy có giọng tiếng Việt cũng chưa thử.

Kiểm bằng mã, chưa bấm trong ứng dụng thật: câu ghép nối, sắp xếp, bấm hình với nội dung hỗ trợ; dùng nội dung đã lưu khi mất máy thầy cô; gọi thẳng Gemini.

---
# Bản trước
# Kiểm thử 2.22.0 (28/12/2026)
Bốn loại, không lẫn nhau.
1. **Kiểm thử mã:** 371 đạt, 0 lỗi. 347 bài cũ giữ nguyên, thêm 24.
2. **Mô phỏng 48 máy:** 14 chế độ thi đều 0 mất, 0 lệch. Lớp học trực tiếp: 32 lần tắt nóng, 0 bài mất. Có đổi máy, nối lại, chuyển hoạt động liên tục.
3. **Ứng dụng thật:** một máy thầy cô và một máy học sinh (Electron, Linux) nối nhau qua cổng LAN: khen, giao bài, thêm giờ, nhìn lên bảng, xin giúp, tắt ngang rồi làm tiếp, nộp, giải lao, gọi về từ đảo. Đạt hết. Máy thầy cô với 44 máy giả lập: mọi trang mới, Excel, PDF. Cỡ cửa sổ 1366×820 và 1024×700.
4. **Phòng máy thật: NOT TESTED.** Windows, macOS, máy chiếu, 1280×720 và 1920×1080 cũng chưa thử.

---
# Bản trước
# Kiểm thử nhiều người (2.21.1-beta.1, 28/12/2026)
Bốn loại, không lẫn nhau. **Phòng máy thật: NOT TESTED.**

## 1. Kiểm thử mã
`node --test test/unit/*.test.js`: 337 đạt, 0 lỗi (307 bài cũ và 30 bài mới). Một bài cũ (`bell.test.js`) đổi cách nạp bản lưu vì tệp lưu nay do `quiz/keep.js` quản lý, các kỳ vọng giữ nguyên. Không bài nào bị xoá.

## 2. Mô phỏng 48 em trong mạng LAN
Mỗi em một kết nối riêng tới đúng mã máy chủ, tất cả trên một máy, không vẽ hình. Mỗi trận **giết máy thầy cô giữa chừng** rồi mở lại. Lệnh: `npm run quiz:load:self`.

| Chế độ | Hỏi trạng thái P95 | Gửi thao tác P95 | Mỗi lần trả lời P95 | CPU một nhân | RAM | Trả lời đã báo nhận mà mất | Lệch đúng lần đầu | Lỗi |
|---|---|---|---|---|---|---|---|---|
| Thông thường | 1.2 ms | 1.9 ms | 7.4 KB | 14.2% | 68 MB | 0 | 0 | 0 |
| Đỉnh cao tinh thông | 1.6 ms | 2.1 ms | 7.8 KB | 17.6% | 71 MB | 0 | 0 | 0 |
| Kiểm tra | 1.2 ms | 1.8 ms | 5.5 KB | 15% | 68 MB | 0 | 0 | 0 |
| Nhóm, trung bình | 1.4 ms | 1.9 ms | 8.8 KB | 13.9% | 70 MB | 0 | 0 | 0 |
| Nhóm, cộng điểm | 1.6 ms | 2.4 ms | 8.8 KB | 16.6% | 71 MB | 0 | 0 | 0 |
| Nhóm, tiếp sức | 1.2 ms | 2.8 ms | 8.2 KB | 13% | 68 MB | 0 | 0 | 0 |
| Nhóm, thảo luận | 2.2 ms | 3.3 ms | 8.7 KB | 15.2% | 73 MB | 0 | 0 | 0 |
| Nhóm, đối đầu | 1.9 ms | 2.4 ms | 8.8 KB | 16.8% | 70 MB | 0 | 0 | 0 |
| Nhóm, hợp tác | 1.7 ms | 2.2 ms | 8.6 KB | 17.6% | 70 MB | 0 | 0 | 0 |
| Bảng ô tri thức | 0.9 ms | 1.7 ms | 7.0 KB | 11.8% | 67 MB | 0 | 0 | 0 |
| Kéo co 1vs1, 24 cặp | 0.8 ms | 1.8 ms | 2.5 KB | 10.9% | 66 MB | 0 | 0 | 0 |
| Đường đua đỉnh núi | 1 ms | 2 ms | 10.2 KB | 11.4% | 66 MB | 0 | 0 | 0 |
| Bí mật két sắt | 2 ms | 3.4 ms | 8.4 KB | 17.3% | 77 MB | 0 | 0 | 0 |
| Đấu trường năng lượng | 1.5 ms | 2 ms | 8.8 KB | 19.6% | 70 MB | 0 | 0 | 0 |
| Kéo co 1vs1, 24 cặp, lớp 47 em | 0.8 ms | 1.5 ms | 2.5 KB | 9.1% | 66 MB | 0 | 0 | 0 |

Ở bản 2.21.0, phép thử này mất từ 8 đến 60 lượt trả lời ở mỗi chế độ. Nay là 0.

**Đã gặp và giải thích:** lần chạy đầu, chế độ Thảo luận báo mất 27 lượt. Đó là ý kiến đang chờ đội chốt, bài thử đếm nhầm thành câu trả lời. Đã sửa bài thử để kiểm tra riêng rằng các ý kiến đó còn nguyên sau khi mở lại, chạy lại hai lần đều đạt.

Bài cũ chạy lại: `quiz:load`, `quiz:load:race`, `rt:load` 48 máy, `eco:stress`, `pets:stress` đều đạt.

## 3. App thật trên một máy
Một app thầy cô, hai app học sinh, 10 đến 20 học sinh ảo, máy Linux không card đồ hoạ.

| Phép thử | Kết quả |
|---|---|
| Chơi trọn năm trò từ sảnh tới báo cáo | Đạt, ảnh ở `screenshots-2.21.1` |
| Tắt hẳn app thầy cô giữa trận, mở lại, bấm Tiếp tục | Đạt ở cả năm trò: số câu, số đúng, điểm còn nguyên, em tự nối lại |
| Đổi liên tục chín trò và chế độ, hai vòng | Đạt, không lỗi, không tăng số khung vẽ |
| Bảng ô chỉ dùng màn chiếu, không em nào trong phòng | Đạt |
| Thầy cô chỉ định cặp Kéo co | Đạt |
| Đi bằng phím, bằng chuột, mở và đóng câu hỏi, kỹ năng trừ đúng năng lượng | Đạt |
| Tạm dừng, vào muộn | Đạt |
| Đổi 1366×768 và 1920×1080 giữa trận | Đạt |

Lỗi tìm ra nhờ chạy app thật và đã sửa: danh sách chỗ ngồi tới từ lúc ở sảnh bị bỏ qua nên núi trống người; khung câu hỏi che nhân vật khi câu dài; ghép cặp trận sau đôi khi cho hai em gặp lại nhau.

## 4. Phòng máy thật
NOT TESTED: Wi-Fi 48 máy, Windows, macOS, máy 2 GB.

---
# Bản trước
# Kiểm thử nhiều người (2.21.0-beta.1, 27/12/2026)
Ba loại, không lẫn nhau: **kiểm thử mã**, **app thật trên một máy**, **mô phỏng**. Chưa có số đo nào từ phòng máy thật.

## 1. Kiểm thử mã
`node --test test/unit/*.test.js`: 307 đạt, 0 lỗi (291 bài cũ và 16 bài mới), trên Linux. Không bài nào bị xoá hay sửa kỳ vọng.

## 2. App thật
Một app thầy cô, hai app học sinh, cùng máy Linux, không card đồ hoạ, thêm 40 học sinh ảo. Bảng từng chế độ ở `GAME_MODE_REPORT.md`. Tắt hẳn app thầy cô giữa bài kiểm tra rồi mở lại: ba câu đã lưu còn nguyên, câu làm trong lúc chờ được gửi lên sau khi bấm Tiếp tục.

## 3. Mô phỏng 48 học sinh
`npm run quiz:load:self`, 10 câu, mỗi em một kết nối riêng chạy đúng mã máy chủ, tất cả trên một máy, không vẽ hình. Mỗi trận có một lần **tắt nóng máy thầy cô** rồi mở lại.

| Chế độ | Hỏi trạng thái P95 | Gửi đáp án P95 | Mỗi lần trả lời P95 | CPU một nhân | RAM | Lượt trả lời chưa kịp ghi khi tắt nóng | Lỗi |
|---|---|---|---|---|---|---|---|
| Thông thường | 1.2 ms | 1.5 ms | 7.4 KB | 13.4% | 65 MB | 55 | 0 |
| Leo núi | 1.3 ms | 1.3 ms | 7.8 KB | 14.7% | 65 MB | 40 | 0 |
| Kiểm tra | 1.1 ms | 1.5 ms | 5.5 KB | 12.5% | 65 MB | 26 | 0 |
| Nhóm, trung bình | 1.2 ms | 1.5 ms | 8.8 KB | 13.7% | 68 MB | 60 | 0 |
| Nhóm, cộng điểm | 1.3 ms | 1.8 ms | 8.8 KB | 13.2% | 69 MB | 60 | 0 |
| Nhóm, tiếp sức | 1.5 ms | 2.5 ms | 8.3 KB | 12.7% | 66 MB | 8 | 0 |
| Nhóm, thảo luận | 1.4 ms | 1.6 ms | 8.7 KB | 14.2% | 69 MB | 58 | 0 |
| Nhóm, đối đầu | 1.2 ms | 1.6 ms | 8.8 KB | 14% | 67 MB | 59 | 0 |
| Nhóm, hợp tác | 1.6 ms | 1.7 ms | 8.6 KB | 15% | 67 MB | 55 | 0 |

Cột "chưa kịp ghi" là tổng của 48 em. Học sinh mô phỏng trả lời chừng mỗi nửa giây, nhanh hơn người thật nhiều, nên lớp thật sẽ mất ít hơn. Kiểm tra tự gửi lại các lượt này.

Tự kiểm: điểm học tập trong báo cáo khớp số câu đúng em tự đếm, trừ các lượt mất khi tắt nóng; không lộ đáp án câu đang hỏi; mỗi em một kết quả; mở lại máy không cộng thêm Coin.

Chạy lại bài cũ, 6 câu: `quiz:load` Rung chuông vàng và Đua xe đều 0 lỗi. `rt:load` 48 máy, `eco:stress`, `pets:stress`: đạt.

## NOT TESTED
Xem `KNOWN_ISSUES.md`.

---
# Bản trước
# Kiểm thử nhiều người (2.20.0-beta.1, 27/12/2026)
Ba loại, không lẫn nhau: **kiểm thử mã**, **app thật trên một máy**, **mô phỏng**. Chưa có số đo nào từ phòng máy thật.

## 1. Kiểm thử mã
`node --test test/unit/*.test.js`: 291 đạt, 0 lỗi (286 bài cũ và 5 bài mới), trên Linux. Không bài nào bị xoá hay sửa kỳ vọng.

## 2. App thật (một app thầy cô, hai app học sinh, cùng máy Linux, không card đồ hoạ, thêm 40 học sinh ảo)
| Tình huống | Kết quả |
|---|---|
| Rung chuông vàng trọn trận 6 câu: mời, vào sân, đúng, sai, cứu trợ, 13 em rung chuông | Đạt |
| Đua xe cá nhân trọn trận 6 câu, chọn màu xe | Đạt |
| Đua xe 3 đội trọn trận | Đạt, đội về nhất khớp trung bình quãng đường |
| Kéo co tới khi thầy cô dừng trận | Đạt, máy em và màn chiếu cùng một đội thắng |
| Vào muộn giữa Đua xe | Đạt, 0 m và có dòng báo |
| Cổ điển, Đấu đội, Hacker, Quán cà phê, Leo núi: vào trận, dừng, xem kết quả | Đạt, chưa chơi trọn trận |
| Đổi trò liên tục 8 lần | Đạt sau khi sửa lỗi mất hình |
| Trình chiếu, Bớt hiệu ứng | Đạt |
| Kích thước 1366×768 và 1920×1080 | Đạt, xem ảnh |

Không có lỗi JavaScript nào ở ba app trong các lượt trên.

## 3. Mô phỏng 48 học sinh
`npm run quiz:load` (Rung chuông vàng, 12 câu) và `npm run quiz:load:race` (Đua xe 4 đội, 10 câu). Mỗi em là một bộ kết nối riêng chạy với đúng mã máy chủ. Tất cả trên một máy, không vẽ hình.

| Số đo | Rung chuông vàng | Đua xe |
|---|---|---|
| Hỏi trạng thái | 12467 lượt, P95 0.7 ms | 10172 lượt, P95 0.7 ms |
| Gửi đáp án | 579 lượt, P95 1 ms | 480 lượt, P95 1 ms |
| Mỗi lần trả lời | 1.59 KB, lớn nhất 9.6 KB | 1.5 KB, lớn nhất 10.1 KB |
| CPU máy chủ | 7.5% một nhân, cao nhất 10.9% | 8.5% một nhân, cao nhất 14.1% |
| RAM máy chủ | 78 MB | 71 MB |
| Nối lại sau tắt nóng | 48/48 em, lâu nhất 3501 ms (gồm 3 giây tắt máy) | 48/48 em, lâu nhất 3504 ms (gồm 3 giây tắt máy) |
| Lỗi | 0 | 0 |

Tự kiểm ở mỗi câu: quãng đường và danh sách trên sàn được tính độc lập rồi so, mọi máy thấy giống nhau, không lộ đáp án. **Tắt nóng máy thầy cô giữa câu 4** rồi mở lại: đủ 48 em nối lại, trận tiếp tục. Mở lại sau khi kết thúc: vẫn đúng 48 kết quả, Coin không đổi, nên không thưởng trùng.

Chạy lại các bài cũ: `rt:load` 48 máy đạt, `eco:stress` đạt, `pets:stress` đạt.

## NOT TESTED
48 máy thật, Wi-Fi, Windows, macOS, FPS, máy 2 GB, chơi qua Internet, âm thanh qua loa thật. Đua xe chưa thử rút dây mạng một máy trong app thật; phần nối lại mới thử bằng mô phỏng.

---
# Bản trước
# Kiểm thử nhiều người (2.19.0-beta.1, 27/12/2026)

Ba loại, không lẫn nhau: **kiểm thử mã**, **app thật trên một máy**, **mô phỏng**. Chưa có số đo nào từ phòng máy thật.

## 1. Kiểm thử mã
`node --test test/unit/*.test.js`: 286 đạt, 0 lỗi, trên Linux, Node của máy phát triển.
Một kỳ vọng cũ được đổi có chủ ý: `eco.test.js` dòng 75. Trước đây kết quả ghi tên em khác vẫn được tính cho em đang đăng nhập; đó là lỗi nên bài thử nay đòi điều ngược lại.

## 2. App thật (một app thầy cô, hai app học sinh, cùng một máy Linux, không có card đồ hoạ)
| Tình huống | Kết quả |
|---|---|
| Mời lớp, vào sân, trả lời, rời sàn, cứu trợ, về đích | Đạt |
| Tạm dừng: đồng hồ đứng, câu hỏi bị che | Đạt |
| Tắt nóng app thầy cô giữa câu, mở lại, bấm Tiếp tục | Đạt, còn đủ điểm, chỗ và giờ |
| Tắt nóng app học sinh, đăng nhập lại | Đạt, lời mời hiện lại, giữ chỗ và điểm |
| Tải lại trang ở màn kết quả | XP và bằng khen không cộng thêm |
| Chuyển máy: XP, thú cưng, tên thú, màu nhà, trang phục | Đạt, sang máy 2 rồi quay lại máy 1 |
| Em khác đăng nhập trên cùng máy | Không lấy nhầm hồ sơ |
| Cổ điển, Kéo co, Hacker, Quán cà phê, Leo núi | Vào trận, không báo lỗi. Chưa chơi hết trận. Đấu đội chỉ thử bằng kiểm thử mã |

## 3. Mô phỏng 48 học sinh
`npm run quiz:load`. Mỗi em là một bộ kết nối riêng chạy với đúng mã máy chủ, gồm vị trí trên đảo, WebSocket và phòng thi. Tất cả nằm trên một máy, không qua Wi-Fi, không vẽ hình.

| Số đo | Giá trị |
|---|---|
| Hỏi trạng thái | 10064 lượt, P50 0.5 ms, P95 3.6 ms, P99 7.5 ms |
| Gửi đáp án | 483 lượt, P95 4 ms |
| Mỗi lần trả lời của máy chủ | trung bình 1.64 KB, lớn nhất 9.6 KB |
| CPU máy chủ | trung bình 6.7% một nhân, cao nhất 9.1% |
| RAM máy chủ | 70 MB |
| Tắt nóng máy chủ giữa câu 4 | 48/48 em nối lại, lâu nhất 3513 ms (gồm 3 giây máy chủ tắt) |
| Đáp án mất do tắt nóng | 3 đáp án, máy em tự gửi lại đủ |

Tự kiểm: danh sách trên sàn từng câu tính độc lập và khớp, không lộ đáp án, mọi máy thấy giống nhau, 48 kết quả ghi đúng một lần, Coin không đổi sau khi mở lại.

Lượt chạy trước đó **không đạt**: 5 em trả lời đúng nhưng bị loại vì máy chủ tắt trước khi ghi đĩa. Đã sửa bằng cách máy em gửi lại, lượt trên là sau khi sửa. Phần gửi lại trong app chưa được bắt đúng thời điểm trên app thật, mới chứng minh bằng mô phỏng.

Thử tải cũ chạy lại: `rt:load` 48 máy đạt, `eco:stress` đạt, `pets:stress` đạt.

## NOT TESTED
- 48 máy tính thật, Wi-Fi, switch phòng máy.
- Windows, macOS.
- FPS: môi trường không có card đồ hoạ nên không đo và không báo số.
- Máy 2 GB RAM của trường.
- Thi qua Internet (Firebase) với Rung chuông vàng.
- Nghe âm thanh bằng loa thật.

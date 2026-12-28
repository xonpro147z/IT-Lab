# IT Island 2.9.0-beta.1 – Báo cáo môi trường mới

Bản thử. Môi trường mới mặc định tắt, môi trường cũ còn nguyên. Chưa phát hành, chưa push.

## Bật và hoàn tác
- **Bật:** vào đảo → Cài đặt → "Môi trường mới (thử nghiệm)". Đảo tự mở lại.
- **Tắt:** gạt lại nút đó. Không dữ liệu nào của học sinh bị đổi.
- **Quay hẳn về 2.8.0:** nếu chưa commit, chạy `git status` xem lại rồi khôi phục các tệp đã đổi, hoặc giải nén lại p2800.zip và xoá `src/ic3/world/envkit.js`, `env2.js`, `env-studio.*`, `models/environment/`, `tools/blender-environment/`, `test/unit/env2.test.js`, `docs/ENVIRONMENT_REPORT.md`.
- **Phòng xem môi trường** (cho người phát triển, học sinh không có lối vào): chạy `python3 -m http.server 8765` trong thư mục dự án rồi mở `http://localhost:8765/src/ic3/world/env-studio.html`.

## Hạn chế mỹ thuật của bản cũ
1. `toy.js`: tán cây là vài quả cầu ít mặt, thân là một hình trụ thẳng; không nhánh, không lá.
2. `toy.js`: cả đảo chỉ có ba dáng cây và một dáng dừa, khác nhau chủ yếu ở màu nhuộm.
3. `scenery.js`: chọn loài cây theo độ cao, không theo khu, nên các khu trông giống nhau.
4. `isle.js groundMat`: mặt đất một màu cỏ, không vân; mép đường, cát và cỏ chuyển cứng.
5. `scenery.js`: cỏ thưa, dừng cách công trình nên bãi cỏ gần quảng trường trống trơn.
6. `map.js`: đèn và ghế là khối đơn giản; không có bồn hoa, biển chỉ dẫn, thùng rác.
7. Không có bóng tiếp xúc dưới gốc cây, đồ vật như đặt nổi trên cỏ.

## Đã triển khai
- **Cây:** 11 loài, 26 biến thể, bốn mức chi tiết cộng một khối đổ bóng riêng. Thân cong, rễ nổi, nhánh chính và phụ, cụm lá có lá thật, bóng khe nướng bằng Cycles.
- **Hoa và chi tiết nhỏ:** cúc, tulip, oải hương, dâm bụt; nấm, sỏi, cành khô, gốc cây, dương xỉ; vỏ sò, ốc, sao biển trên bãi cát; lau sậy ven suối.
- **Đạo cụ và đá:** 26 mô hình. Đặt trên đảo: đèn, ghế đá, ghế gỗ, bồn hoa, chậu cây, thùng rác, biển chỉ dẫn, bảng thông báo, giá xe đạp, ô cây xén, thùng công nghệ, cọc chặn, đá, vách. Có mô hình nhưng chưa đặt trên đảo: hàng rào, rễ cây rời.
- **Mặt đất:** cỏ, đất, cát, đá, gạch lát, đá viền, lá và cánh hoa rụng; vân có độ gồ; màu biến thiên lớn; bóng tiếp xúc.
- **Khu vực:** quảng trường, đường sang trường, trường, nông trại, khu vui chơi, thư viện, đồi, bãi biển, đảo nhà riêng có bộ cây riêng.
- **Chuyển động:** gió, cánh hoa bay, bướm, chim xa, đom đóm, bụi sáng. Toàn bộ trong shader.
- **Phòng xem môi trường:** từng mô hình, cũ/mới, mức chi tiết, ngày/đêm, mùa, bóng, gió, mật độ cỏ, FPS, thời gian khung, lượt vẽ, tam giác, bộ nhớ ảnh ước tính.

## Kỹ thuật
- Mọi cây và đạo cụ nằm trong một `BatchedMesh`: một lượt vẽ, tự bỏ vật ngoài khung hình. Bóng đổ dùng khối riêng khoảng 330 tam giác một cây.
- Lúc vào đảo, chụp cảnh từ trên xuống một lần để biết ô nào trống; cỏ và hoa chỉ mọc ở ô trống.
- Tên mô hình, hệ tìm đường và địa hình cũ giữ nguyên; độ cao mặt đất không đổi.
- Vị trí tính từ hạt giống cố định. Không gửi thêm gì qua mạng, không đổi Firebase.

## Số đo
Máy đo không có card đồ hoạ, nên **không có số FPS nào dùng được**. Dưới đây là số lượt vẽ và tam giác của một khung hình gồm cả bóng, cùng camera, cùng mức đồ hoạ, nhân vật mới bật ở cả hai bản.

| Cảnh | Người | Lượt vẽ cũ → mới | Tam giác cũ → mới |
|---|---|---|---|
| Quảng trường | 1 | 472 → 246 | 743.316 → 927.977 |
| Trên cao | 1 | 463 → 304 | 830.526 → 903.509 |
| Đường sang trường | 1 | 643 → 342 | 886.895 → 1.000.795 |
| Quảng trường | 15 | 473 → 292 | 842.053 → 1.055.612 |
| Trên cao | 15 | 509 → 357 | 896.255 → 980.140 |
| Đường sang trường | 15 | 632 → 367 | 911.643 → 1.033.211 |
| Quảng trường | 48 | 411 → 298 | 859.650 → 1.131.037 |
| Trên cao | 48 | 501 → 380 | 906.382 → 1.025.671 |
| Đường sang trường | 48 | 527 → 390 | 844.501 → 1.062.797 |
| Quảng trường, mức Nhẹ | 1 | 408 → 276 | 627.582 → 677.757 |
| Trên cao, mức Nhẹ | 1 | 459 → 330 | 736.154 → 678.038 |
| Đường sang trường, mức Nhẹ | 1 | 614 → 393 | 783.891 → 724.941 |

- 15 và 48 người là người chơi giả lập trên một máy, đứng yên quanh quảng trường. Trò chơi vốn chỉ vẽ tối đa 24 bạn gần nhất, nên cột 48 không phải 48 nhân vật cùng hiện.
- Cảnh nạp dần theo thời gian, nên hai lần đo cùng góc có thể lệch nhau; coi các số này là gần đúng.
- Tệp mới: trees.glb 7,2 MB, props.glb 2,0 MB, hai ảnh vân đất 0,3 MB.

## Đã kiểm thử (trình duyệt, vẽ bằng phần mềm)
- 33/33 tệp test đơn vị qua, gồm test mới `env2.test.js`; kiểm tra import qua.
- 614 điểm tương tác: 554 tới được, 60 không. Bản cũ: 522 tới được, 60 không, gần như cùng danh sách (chủ yếu ghế trong lớp và chỗ câu cá). Hai điểm nằm sát vật cản là vỏ sò và bạn máy, hai thứ này đổi chỗ mỗi lần vào.
- Chạy được: mức Đẹp và Nhẹ, ban ngày, ban đêm, mùa tuyết, góc nhìn trên cao và thứ nhất, bản đồ 3D, Đường đua Bo Mạch, Đảo Phao Lăn (mở và chạy vài giây), tủ đồ, nút bật môi trường mới trong Cài đặt.

## Chưa kiểm thử (NOT TESTED)
- FPS, thời gian khung và độ mượt trên máy thật; máy 4 GB; máy có card Intel cũ.
- Bản Electron và bản cài đặt.
- LAN thật với nhiều máy; 48 học sinh thật.
- Cưỡi xe, thú cưng, sân khấu, sự kiện Rồng, nhiệm vụ, chức năng giáo viên khi bật môi trường mới.
- Mưa, sương mù, giông với môi trường mới.

## Chưa hoàn thành
- **Antigravity chưa review bằng hình ảnh**, chưa vẽ concept và chưa làm bản phối màu: hết hạn mức giữa chừng, báo khoảng 165 giờ nữa mới dùng lại được.
- Cảnh trong mini game đua xe và phao lăn vẫn là đồ hoạ cũ. Đường nhựa và vạch qua đường chưa có.
- Đảo nhà riêng: có cây và mặt đất mới, chưa có cỏ mọc.
- Công trình (thư viện, đấu trường, trường học) giữ nguyên hình, chỉ đổi tán lá trên mái.
- Địa hình giữ đồi cũ, chưa thêm đồi mới. Chưa có triplanar đầy đủ, chỉ chiếu hai hướng cho vách đá.
- Mức chi tiết tự hạ theo tốc độ khung hình nhờ bộ điều chỉnh có sẵn; chưa đo riêng khả năng card.
- Cây cao có thể che nhân vật ở góc nhìn thấp.

## Antigravity đã làm gì
| Việc | Kết quả |
|---|---|
| Thiết kế 11 loài cây, 26 biến thể (mã Python) | Dùng toàn bộ. Claude chép lại gọn, giữ số liệu; có gộp vài hằng số gần nhau và phóng to quả cho dễ thấy |
| 26 đạo cụ và đá (1.000 dòng mã nặn khối) | Dùng nguyên văn trong `antigravity.py` |
| Bản phối màu, concept, nhận xét mã | Chưa trả: hết hạn mức |
| Review ảnh thực tế | Chưa làm: hết hạn mức |

Antigravity viết mã, không tự xuất GLB. Claude viết bộ dựng (`kit.py`, `build.py`, `props.py`), hoa, vân mặt đất, phần tích hợp, và chạy tất cả trong Blender 5.3.1 trên máy của Claude vì Blender trên Mac chưa mở.

## Nguồn và giấy phép
Mọi mô hình và ảnh vân mới đều tự dựng bằng mã cho IT-Lab, không tải tài nguyên ngoài, không lấy gì từ procv.site. Ghi trong `src/ic3/world/models/CREDITS.txt`.

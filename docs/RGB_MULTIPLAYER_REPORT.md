# Thi pha màu cả lớp (2.16.3)
- Cá nhân, 2 đội hoặc 4 đội; một phòng tối đa 60 em. Thầy cô chọn số câu 1 đến 20, thời gian 10 đến 120 giây, độ khó, chia đội ngẫu nhiên hoặc tự xếp, bắt đầu, tạm dừng, kết thúc.
- Độ khó: Dễ (màu cơ bản), Vừa (nấc 85), Khó (nấc 17). Mọi màu mẫu đều nằm đúng nấc của thanh trượt nên luôn pha được chính xác.
- Cả lớp nhận cùng một màu cùng lúc. Máy chủ chấm bằng `matchColor` như cũ.

**Điểm một câu** = phần trăm giống × 10, cộng tối đa 50 điểm nếu nộp sớm (chỉ khi đạt từ 70%). Lệch một nấc đã mất khoảng 80 điểm, nên đúng màu luôn hơn nhanh tay.
**Điểm đội** = trung bình mỗi câu của các bạn có mặt, đội đông hay vắng đều công bằng.
**Mất mạng:** câu đó ghi là "mất kết nối", không tính là sai, không kéo điểm đội xuống, và được nói rõ ở bảng kết quả. Hết giờ thì máy tự nộp màu đang pha.

**Màu:** ô màu mẫu và ô màu em pha là nền CSS thuần. Đo trên Electron: mẫu `rgb(170, 255, 255)`, pha `rgb(170, 255, 255)`, mã `#AAFFFF`. Lighting V2 không chạm tới hai ô này.

**Giới hạn:** kết quả cuộc thi hiện ở trang của thầy cô khi phòng còn mở, chưa ghi vào sổ điểm.

# Báo cáo 2.13.0-beta.1

## Đã làm

| Phần | Kết quả |
|---|---|
| HUD | Hồ sơ, một nhiệm vụ theo dõi có nút dẫn đường, giờ, thời tiết, mạng, chuông, âm thanh, cài đặt, bản đồ nhỏ, thanh nút. Có kiểu Đầy đủ, Gọn và Ẩn hết |
| Biểu tượng | 69 hình nổi khối, một ảnh 215 KB, không tải mạng, không tạo thêm bộ dựng 3D |
| Tủ đồ | Tìm không dấu, lọc đã mở và chưa mở, điều kiện mở, mặc thử, xoay, phóng, so bộ cũ. Món chưa mở không bao giờ được lưu |
| Túi đồ | Ba thẻ: vật phẩm, đồ đang mang, sổ cá |
| Nhiệm vụ | Thầy cô giao, Hôm nay, Tuần này, Thành tích, Đã nhận. Chặn nhận thưởng hai lần. XP và cách tính giữ nguyên |
| Hồ sơ | Trang mới, chỉ em đó xem được |
| Bản đồ | 3D và 2D, tìm, lọc năm loại, xoay, phóng, kéo, vẽ đường đi, gộp bạn đứng gần, nhãn tự nhường chỗ. Nhãn ngoài cảnh cũng vậy |
| Điện thoại | Màn hình chính, chuyển trang, số báo |
| Cài đặt | Bảy nhóm, năm mức đồ hoạ và Tự động, công tắc riêng nằm ở Nâng cao, nút bỏ thay đổi, tự trả thiết lập cũ khi máy không vào nổi |
| Màn chờ | Tiến độ theo bước và dung lượng thật, có mẹo và nút Thử lại |
| Đăng nhập | Tình trạng mạng tự cập nhật, báo lớp và trường sau khi vào. Cách kiểm tài khoản không đổi |
| Giáo viên | Trang Đang online viết lại; hộp xác nhận dùng được bằng bàn phím; hỏi lại trước khi đổi cho cả lớp |
| Khu Ôn luyện | Bỏ dải tím xanh, theo màu đảo |
| UI Studio | `tools/ui-studio/`: 26 màn, 8 cỡ màn hình, 11 trạng thái, tự chụp ảnh. Không nằm trong bộ cài |

## Chưa làm
- Không có ô số dư và nút Mua, vì dự án không có tiền trong game.
- Các hộp thoại Nông trại, chuồng, Nhà và màn chơi trong Đấu trường chỉ nhận màu, nút và phông mới; bố cục giữ nguyên.
- Còn emoji ở bảng chọn chủ đề, ba trò luyện một mình và khu Ôn luyện.
- Trang chủ giữ nguyên vì đã cùng phong cách. Các trang giáo viên khác không đổi bố cục.
- Khi con trỏ đang ở trong khung Ôn luyện, Esc không thoát; bấm "Về IT Island". Giữ vậy để em không lỡ tay thoát giữa bài.
- Tải lại đảo bằng tay trong khoảng 6 giây đầu sau khi đổi mức đồ hoạ thì máy hiểu là lỗi và trả mức cũ.

## Ai làm gì

| Bên | Việc |
|---|---|
| Claude | Toàn bộ thiết kế, mã, biểu tượng, kiểm thử, báo cáo |
| Codex | Rà soát hai lượt, chỉ góp ý. Lượt 1 dẫn tới sửa vị trí bàn phím, bộ gõ và ghi DOM thừa. Lượt 2 nêu bảy điểm: một điểm đã sửa (đi lại khi bộ gõ đang ghép chữ), ba điểm đã có sẵn cách xử lý trong mã, hai điểm ghi ở mục Chưa làm, một điểm về Esc trong trò nhỏ giữ như bản cũ |
| Antigravity | **Không tham gia**, hết hạn mức. Phần biểu tượng và rà ảnh do Claude làm |
| Skill đã dùng | frontend-design, ponytail |
| Figma | Không dùng cho sản phẩm |

Hai AI không nhận dữ liệu học sinh, mật khẩu hay khoá. Các trang tham khảo chỉ dùng để học nguyên tắc, không sao chép hình.

## Quay về bản cũ
- Có git: `git checkout -- .` rồi xoá các tệp mới, hoặc quay về commit 2.12.0-beta.1.
- Không có git: giải nén lại `p21200.zip`. Các tệp mới còn nằm lại nhưng không được gọi tới.
- Không đổi cấu trúc dữ liệu học sinh. Vài lựa chọn giao diện mới nằm trong `thl.ic3.prefs`, bản cũ bỏ qua.
- Hình ảnh 3D vẫn về bản cũ được: Cài đặt, Đồ hoạ, Máy cấu hình thấp; hoặc tắt từng phần ở Nâng cao.
